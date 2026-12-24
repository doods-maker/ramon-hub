require 'rails_helper'

RSpec.describe Messages::AudioTranscriptionService, type: :service do
  let(:account) { create(:account, audio_transcriptions: true) }
  let(:conversation) { create(:conversation, account: account) }
  let(:message) { create(:message, account: account, conversation: conversation) }
  let(:attachment) { message.attachments.create!(account: account, file_type: :audio) }

  before do
    # O base service exige a chave; endpoint e modelo são próprios do whisper (ver serviço)
    InstallationConfig.find_or_create_by!(name: 'CAPTAIN_OPEN_AI_API_KEY') { |config| config.value = 'test-api-key' }
  end

  describe '#perform' do
    let(:service) { described_class.new(attachment) }

    context 'when the message is a call recording on an inbox with transcription turned off' do
      let(:channel) do
        create(:channel_whatsapp, account: account, provider: 'whatsapp_cloud', validate_provider_config: false, sync_templates: false)
      end
      let(:conversation) { create(:conversation, account: account, inbox: channel.inbox) }
      let(:message) { create(:message, account: account, conversation: conversation, inbox: channel.inbox, content_type: 'voice_call') }

      before do
        channel.update!(provider_config: channel.provider_config.merge('transcription_enabled' => false))
        # FORK(ramon): o Whisper é nosso e está sempre disponível; aqui só importa o motivo de pular
        allow(Llm::SpeechToTextService).to receive_messages(new: nil, available_for?: false)
      end

      it 'skips transcription' do
        expect(service.perform).to eq({ error: 'Transcription disabled for this inbox' })
        expect(Llm::SpeechToTextService).not_to have_received(:new)
      end

      # The setting is about call recordings; an ordinary voice note on the same inbox is untouched.
      it 'still transcribes a voice note sent by the contact' do
        message.update!(content_type: 'text')

        expect(service.perform).not_to eq({ error: 'Transcription disabled for this inbox' })
      end
    end

    context 'when transcription is successful' do
      before do
        allow(Llm::SpeechToTextService).to receive(:available_for?).and_return(true)
        allow(service).to receive(:transcribe_audio).and_return('Hello world transcription')
      end

      it 'returns successful transcription' do
        result = service.perform
        expect(result).to eq({ success: true, transcriptions: 'Hello world transcription' })
      end
    end

    context 'when audio transcriptions are disabled' do
      before do
        account.update!(audio_transcriptions: false)
      end

      it 'returns error for transcription limit exceeded' do
        result = service.perform
        expect(result).to eq({ error: 'Transcription limit exceeded' })
      end
    end

    context 'when the transcription API rejects the audio' do
      let(:speech_to_text) { instance_double(Llm::SpeechToTextService) }

      before do
        allow(Llm::SpeechToTextService).to receive_messages(available_for?: true, new: speech_to_text)
        allow(speech_to_text).to receive(:perform).and_raise(Faraday::BadRequestError.new('bad request', { status: 400 }))
      end

      it 'returns an error instead of raising, so Captain can still answer the conversation' do
        expect(service.perform).to eq({ error: 'Audio rejected by the transcription API' })
        expect(attachment.reload.meta).to be_blank
      end
    end

    context 'when attachment already has transcribed text' do
      before do
        attachment.update!(meta: { transcribed_text: 'Existing transcription' })
        allow(Llm::SpeechToTextService).to receive(:available_for?).and_return(true)
      end

      it 'returns existing transcription without calling API' do
        result = service.perform
        expect(result).to eq({ success: true, transcriptions: 'Existing transcription' })
      end
    end

    context 'when the audio exceeds the transcription byte limit' do
      before do
        attachment.file.attach(
          io: File.open(Rails.public_path.join('audio/widget/ding.mp3')),
          filename: 'large.mp3',
          content_type: 'audio/mpeg'
        )
        allow(Llm::SpeechToTextService).to receive(:available_for?).and_return(true)
        allow(attachment.file.blob).to receive(:byte_size).and_return(Llm::SpeechToTextService::BYTE_LIMIT + 1)
      end

      it 'returns an error without transcribing' do
        expect(service).not_to receive(:transcribe_audio)
        expect(service.perform).to eq({ error: 'Audio too large for transcription' })
      end
    end
  end

  describe '#update_transcription' do
    let(:service) { described_class.new(attachment) }

    before do
      attachment.file.attach(
        io: File.open(Rails.public_path.join('audio/widget/ding.mp3')), filename: 'ding.mp3', content_type: 'audio/mpeg'
      )
    end

    it 'enfileira a extração da colheita quando o lead é de auxílio-acidente' do
      create(:lead, account: account, conversation: conversation, thesis: account.theses.find_by!(name: 'Auxílio-acidente (B36)'))
      expect { service.send(:update_transcription, 'oi, sofri um acidente') }
        .to have_enqueued_job(Ramon::ColheitaExtractionJob).with(message.id)
    end

    it 'enfileira a extração também para lead de outra tese (B31)' do
      create(:lead, account: account, conversation: conversation, thesis: account.theses.find_by!('name LIKE ?', '%B31%'))
      expect { service.send(:update_transcription, 'oi') }
        .to have_enqueued_job(Ramon::ColheitaExtractionJob).with(message.id)
    end

    it 'não enfileira nada com transcrição em branco' do
      expect { service.send(:update_transcription, '') }
        .not_to have_enqueued_job(Ramon::ColheitaExtractionJob)
    end
  end
end
