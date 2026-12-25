require 'rails_helper'

RSpec.describe Llm::SpeechToTextService, type: :service do
  let(:account) { create(:account, audio_transcriptions: true) }
  let(:conversation) { create(:conversation, account: account) }
  let(:message) { create(:message, account: account, conversation: conversation) }
  let(:attachment) { message.attachments.create!(account: account, file_type: :audio) }
  let(:service) { described_class.new(blob: attachment.file.blob, account: account) }

  before do
    InstallationConfig.find_or_create_by!(name: 'CAPTAIN_OPEN_AI_API_KEY') { |config| config.value = 'test-api-key' }
    InstallationConfig.find_or_create_by!(name: 'CAPTAIN_OPEN_AI_MODEL') { |config| config.value = 'gpt-6-luna' }

    attachment.file.attach(
      io: File.open(Rails.public_path.join('audio/widget/ding.mp3')),
      filename: 'speech',
      content_type: 'audio/mpeg'
    )
  end

  # ramon: só depende da opção da conta (o whisper é nosso), nunca do Captain nem de crédito
  describe '.available_for?' do
    it 'segue a opção de transcrição da conta', :aggregate_failures do
      expect(described_class.available_for?(account)).to be(true)
      account.update!(audio_transcriptions: false)
      expect(described_class.available_for?(account)).to be(false)
    end
  end

  describe '.too_large?' do
    it 'is false when the blob is missing' do
      expect(described_class.too_large?(nil)).to be(false)
    end

    it 'is true beyond the byte limit' do
      allow(attachment.file.blob).to receive(:byte_size).and_return(described_class::BYTE_LIMIT + 1)

      expect(described_class.too_large?(attachment.file.blob)).to be(true)
    end
  end

  describe '#fetch_audio_file' do
    it 'normalizes .oga uploads without changing the audio bytes or stored filename' do
      audio_path = Rails.root.join('spec/assets/sample.ogg')
      attachment.file.attach(io: File.open(audio_path), filename: 'voice.oga', content_type: 'audio/ogg')

      temp_file_path = service.send(:fetch_audio_file)

      expect(File.extname(temp_file_path)).to eq('.ogg')
      expect(File.binread(temp_file_path)).to eq(File.binread(audio_path))
      expect(attachment.file.blob.filename.to_s).to eq('voice.oga')
    ensure
      FileUtils.rm_f(temp_file_path) if temp_file_path.present?
    end

    it 'adds extension from content type when filename has no extension' do
      temp_file_path = service.send(:fetch_audio_file)

      expect(File.extname(temp_file_path)).to eq('.mpeg')
    ensure
      FileUtils.rm_f(temp_file_path) if temp_file_path.present?
    end
  end

  describe '#perform' do
    let(:audio_api) { double('audio_api') } # rubocop:disable RSpec/VerifiedDoubles
    let(:audio_file_path) { Rails.root.join('tmp/speech_to_text_service_spec.mp3').to_s }

    before do
      File.binwrite(audio_file_path, 'audio')
      allow(service).to receive(:fetch_audio_file).and_return(audio_file_path)
      allow(account).to receive(:increment_response_usage)
      allow(service.client).to receive(:audio).and_return(audio_api)
    end

    after do
      FileUtils.rm_f(audio_file_path)
    end

    # ramon: whisper da VPS, de graça: nem o modelo do chat nem crédito da IA
    it 'fala com o whisper da VPS e não gasta crédito', :aggregate_failures do
      expect(audio_api).to receive(:transcribe).with(
        parameters: hash_including(model: 'Systran/faster-whisper-medium', temperature: 0.0)
      ).and_return({ 'text' => 'Audio transcript' })

      expect(service.perform).to eq('Audio transcript')
      expect(service.send(:uri_base)).to eq('http://whisper:8000/')
      expect(account).not_to have_received(:increment_response_usage)
    end

    it 'aceita outro endereço e modelo pelas variáveis do servidor', :aggregate_failures do
      with_modified_env RAMON_WHISPER_ENDPOINT: 'http://whisper-gpu:8000/', RAMON_WHISPER_MODEL: 'Systran/faster-whisper-large-v3' do
        outro = described_class.new(blob: attachment.file.blob, account: account)

        expect(outro.transcription_model).to eq('Systran/faster-whisper-large-v3')
        expect(outro.send(:uri_base)).to eq('http://whisper-gpu:8000/')
      end
    end
  end
end
