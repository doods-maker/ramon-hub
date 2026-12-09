require 'rails_helper'

RSpec.describe Ramon::PublicarPecasJob do
  let(:peca) { create(:peca, status: 'agendado', agendado_para: 1.minute.ago, imagens: ['u1']) }
  let(:publisher) { instance_double(Ramon::InstagramPublisher, publicar: 'm9', permalink: 'https://ig/p/x') }

  before { allow(Ramon::InstagramPublisher).to receive(:new).and_return(publisher) }

  it 'publica a peça vencida e grava id e link' do
    peca
    expect { described_class.perform_now }.to have_enqueued_job(Ramon::ConteudoDriveJob).with(peca.id)
    expect(peca.reload).to have_attributes(status: 'publicado', ig_media_id: 'm9', permalink: 'https://ig/p/x', erro: nil)
  end

  it 'gatilho comum (N1 = B): publicada → o acervo no Drive de sempre e o fluxo comum de "Peça publicada" ouve' do
    peca
    comum = fluxo_publicado(peca.account, grafo_linear({ 'tipo' => 'peca_publicada' }))
    expect { described_class.perform_now }.to have_enqueued_job(Ramon::ConteudoDriveJob).with(peca.id)
    expect(comum.execucoes.sole.alvo).to eq(peca)
  end

  it 'não mexe em peça agendada pro futuro' do
    peca.update_columns(agendado_para: 1.hour.from_now) # rubocop:disable Rails/SkipsModelValidations
    described_class.perform_now
    expect(publisher).not_to have_received(:publicar)
  end

  it 'erro da Meta vira falhou e avisa no celular' do
    allow(publisher).to receive(:publicar).and_raise(Ramon::InstagramPublisher::Erro, 'Invalid image')
    peca
    expect { described_class.perform_now }.to have_enqueued_job(Ramon::NtfyPushJob)
    expect(peca.reload).to have_attributes(status: 'falhou', erro: 'Invalid image')
  end

  it 'nunca republica peça que já tem ig_media_id' do
    peca.update_columns(ig_media_id: 'm1') # rubocop:disable Rails/SkipsModelValidations
    described_class.perform_now
    expect(publisher).not_to have_received(:publicar)
    expect(peca.reload.status).to eq 'publicado'
  end

  it 'permalink falhando não derruba: fica publicado com o id' do
    allow(publisher).to receive(:permalink).and_return(nil)
    peca
    described_class.perform_now
    expect(peca.reload).to have_attributes(status: 'publicado', ig_media_id: 'm9', permalink: nil)
  end

  it 'publicando há mais de 30 min vira falhou com aviso de conferir' do
    travada = create(:peca, status: 'publicando', publicacao_iniciada_em: 31.minutes.ago)
    expect { described_class.perform_now }.to have_enqueued_job(Ramon::NtfyPushJob)
    expect(travada.reload).to have_attributes(status: 'falhou')
    expect(travada.erro).to include('conferir no Instagram')
  end

  it 'permalink levantando depois do publish: fica publicado com o id' do
    allow(publisher).to receive(:permalink).and_raise(StandardError, 'boom')
    peca
    described_class.perform_now
    expect(peca.reload).to have_attributes(status: 'publicado', ig_media_id: 'm9', erro: nil)
  end

  it 'publicando há mais de 30 min COM ig_media_id vira publicado' do
    no_ar = create(:peca, status: 'publicando', publicacao_iniciada_em: 31.minutes.ago, ig_media_id: 'm5')
    described_class.perform_now
    expect(no_ar.reload).to have_attributes(status: 'publicado', ig_media_id: 'm5')
  end

  describe 'Facebook depois do Instagram' do
    before { allow(Ramon::FacebookPublisher).to receive(:conectado?).and_return(true) }

    it 'publicou no IG com caixinha e Página conectada: enfileira o Facebook' do
      peca
      expect { described_class.perform_now }.to have_enqueued_job(Ramon::PublicarFacebookJob).with(peca.id)
    end

    it 'caixinha desmarcada: não enfileira' do
      peca.update!(tambem_facebook: false)
      expect { described_class.perform_now }.not_to have_enqueued_job(Ramon::PublicarFacebookJob)
    end

    it 'Página não conectada: não enfileira' do
      allow(Ramon::FacebookPublisher).to receive(:conectado?).and_return(false)
      peca
      expect { described_class.perform_now }.not_to have_enqueued_job(Ramon::PublicarFacebookJob)
    end

    it 'Facebook levantando erro não trava o pós-publicação do Instagram' do
      allow(Ramon::FacebookPublisher).to receive(:conectado?).and_raise(StandardError, 'x')
      peca
      expect { described_class.perform_now }.to have_enqueued_job(Ramon::ConteudoDriveJob).with(peca.id)
      expect(peca.reload.status).to eq 'publicado'
    end

    it 'story segue a caixinha da mãe' do
      mae = create(:peca, status: 'publicado', tambem_facebook: false)
      create(:peca, :story, mae: mae, status: 'agendado', agendado_para: 1.minute.ago)
      expect { described_class.perform_now }.not_to have_enqueued_job(Ramon::PublicarFacebookJob)
    end
  end

  describe 'story de chamada' do
    let(:mae) { create(:peca, status: 'publicado') }
    let(:story) { create(:peca, :story, mae: mae, status: 'agendado', agendado_para: 1.minute.ago) }

    it 'story espera a mãe que ainda está publicando' do
      mae.update_columns(status: 'publicando') # rubocop:disable Rails/SkipsModelValidations
      story
      described_class.perform_now
      expect(publisher).not_to have_received(:publicar)
      expect(story.reload).to have_attributes(status: 'agendado')
    end

    it 'mãe que falhou: o story volta para Prontas e não chama a Meta' do
      mae.update_columns(status: 'falhou') # rubocop:disable Rails/SkipsModelValidations
      story
      described_class.perform_now
      expect(publisher).not_to have_received(:publicar)
      expect(story.reload).to have_attributes(status: 'montado', agendado_para: nil)
    end

    it 'story publicado não vai ao Drive nem avisa no celular' do
      story
      expect { described_class.perform_now }.not_to have_enqueued_job(Ramon::ConteudoDriveJob)
      expect(enqueued_jobs.map { |j| j['job_class'] }).not_to include('Ramon::NtfyPushJob')
      expect(story.reload).to have_attributes(status: 'publicado', ig_media_id: 'm9')
    end

    it 'falha de story avisa no celular' do
      allow(publisher).to receive(:publicar).and_raise(Ramon::InstagramPublisher::Erro, 'Invalid video')
      story
      expect { described_class.perform_now }.to have_enqueued_job(Ramon::NtfyPushJob)
      expect(story.reload.status).to eq 'falhou'
    end
  end

  it 'publicando há 20 min é deixada em paz' do
    andando = create(:peca, status: 'publicando', publicacao_iniciada_em: 20.minutes.ago)
    described_class.perform_now
    expect(andando.reload.status).to eq 'publicando'
  end
end
