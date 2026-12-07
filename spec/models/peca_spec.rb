require 'rails_helper'

RSpec.describe Peca do
  describe 'versões da legenda', :aggregate_failures do
    let(:admin) { create(:user) }

    after { Current.reset }

    it 'mudar a legenda grava antes e depois com origem hub' do
      peca = create(:peca, legenda: 'velha')
      Current.user = admin
      peca.update!(legenda: 'nova')
      expect(peca.versoes.last).to have_attributes(campo: 'legenda', antes: 'velha', depois: 'nova', origem: 'hub', user_id: admin.id)
    end

    it 'sem usuário a origem é motor' do
      peca = create(:peca, legenda: 'velha')
      peca.update!(legenda: 'nova')
      expect(peca.versoes.last).to have_attributes(origem: 'motor', user_id: nil)
    end

    it 'criar peça e mudar status não gravam' do
      peca = create(:peca)
      peca.transicionar!(de: 'rascunho', para: 'aprovado')
      expect(PecaVersao.count).to eq 0
    end

    it 'story não grava' do
      story = create(:peca, :story, legenda: 'a')
      story.update!(legenda: 'b')
      expect(PecaVersao.count).to eq 0
    end
  end

  it 'monta a legenda inicial com as hashtags' do
    expect(create(:peca).legenda).to eq "Legenda base\n\n#inss #auxilioacidente"
  end

  it 'mantém legenda informada' do
    expect(create(:peca, legenda: 'minha').legenda).to eq 'minha'
  end

  it 'slug é único por conta' do
    peca = create(:peca)
    expect(build(:peca, account: peca.account, slug: peca.slug)).not_to be_valid
  end

  it 'transiciona quando a origem bate' do
    peca = create(:peca)
    peca.transicionar!(de: 'rascunho', para: 'aprovado')
    expect(peca.reload.status).to eq 'aprovado'
  end

  it 'recusa transição de origem errada' do
    peca = create(:peca, status: 'montando')
    expect { peca.transicionar!(de: 'rascunho', para: 'aprovado') }.to raise_error(Peca::TransicaoInvalida)
    expect(peca.reload.status).to eq 'montando'
  end

  describe 'aprovar!' do
    it 'aprova a escolhida e reprova as irmãs do horário; a reprovada não aprova depois' do
      slot = create(:conteudo_slot)
      a, b, c = create_list(:peca, 3, account: slot.account, slot: slot)
      a.aprovar!
      expect(a.reload.status).to eq 'aprovado'
      expect([b, c].map { |p| p.reload.attributes.values_at('status', 'nota_reprovacao') })
        .to all(eq(['reprovado', Peca::NOTA_OUTRA_OPCAO]))
      expect { b.aprovar! }.to raise_error(Peca::TransicaoInvalida)
    end

    it 'com peça em outra etapa no horário, aprovar um rascunho não reprova o outro' do
      slot = create(:conteudo_slot)
      create(:peca, account: slot.account, slot: slot, status: 'aprovado')
      a, b = create_list(:peca, 2, account: slot.account, slot: slot)
      a.aprovar!
      expect([a, b].map { |p| p.reload.status }).to eq %w[aprovado rascunho]
    end

    it 'sem horário só aprova' do
      peca = create(:peca)
      peca.aprovar!
      expect(peca.reload.status).to eq 'aprovado'
    end
  end

  it 'enfileira o espelho do Notion só quando o status muda' do
    peca = create(:peca)
    expect { peca.update!(legenda: 'x') }.not_to have_enqueued_job(Ramon::NotionEspelhoJob)
    expect { peca.update!(status: 'aprovado') }.to have_enqueued_job(Ramon::NotionEspelhoJob).with(peca.id)
  end

  it 'gatilho comum (N1 = B): mudar de status espelha no Notion como sempre e o fluxo comum de "Peça mudou de status" ouve' do
    peca = create(:peca)
    comum = fluxo_publicado(peca.account, grafo_linear({ 'tipo' => 'peca_mudou_status' }))
    expect { peca.update!(status: 'reprovado') }.to have_enqueued_job(Ramon::NotionEspelhoJob).with(peca.id)
    expect(comum.execucoes.sole.contexto.dig('gatilho', 'evento')).to eq('reprovado')
  end

  it 'story mudando de status não espelha nem dispara fluxo' do
    story = create(:peca, :story, mae: create(:peca))
    comum = fluxo_publicado(story.account, grafo_linear({ 'tipo' => 'peca_mudou_status' }))
    expect { story.update!(status: 'agendado', agendado_para: 1.hour.from_now) }.not_to have_enqueued_job(Ramon::NotionEspelhoJob)
    expect(comum.execucoes).to be_empty
  end

  it 'travada? quando montando há mais de 15 min' do
    expect(build(:peca, status: 'montando', montagem_iniciada_em: 16.minutes.ago)).to be_travada
    expect(build(:peca, status: 'montando', montagem_iniciada_em: 5.minutes.ago)).not_to be_travada
  end

  describe 'reel e story de chamada' do
    let(:quando) { Time.zone.local(2026, 12, 10, 12, 0) }
    let(:mae) { create(:peca, status: 'montado') }

    it 'aceita reel e story' do
      expect(build(:peca, :reel)).to be_valid
      expect(build(:peca, :story, mae: create(:peca))).to be_valid
      expect(build(:peca, tipo: 'video')).not_to be_valid
    end

    it 'agendar a mãe agenda o story montado 30 min depois' do
      story = create(:peca, :story, mae: mae)
      mae.agendar!(quando)
      expect(mae.reload).to have_attributes(status: 'agendado', agendado_para: quando)
      expect(story.reload).to have_attributes(status: 'agendado', agendado_para: quando + 30.minutes)
    end

    it 'agendar a mãe sem story ou com story não montado não falha' do
      story = create(:peca, :story, mae: mae, status: 'publicado')
      expect { mae.agendar!(quando) }.not_to raise_error
      expect(story.reload.status).to eq 'publicado'
      expect { create(:peca, status: 'montado').agendar!(quando) }.not_to raise_error
    end

    it 'cancelar a mãe devolve o story para montado' do
      story = create(:peca, :story, mae: mae)
      mae.agendar!(quando)
      mae.cancelar_agendamento!
      expect(mae.reload).to have_attributes(status: 'montado', agendado_para: nil)
      expect(story.reload).to have_attributes(status: 'montado', agendado_para: nil)
    end

    it 'voltar_prontas! leva a mãe que falhou e o story agendado para montado' do
      story = create(:peca, :story, mae: mae)
      mae.agendar!(quando)
      mae.update_columns(status: 'falhou', erro: 'x') # rubocop:disable Rails/SkipsModelValidations
      mae.voltar_prontas!
      expect(mae.reload).to have_attributes(status: 'montado', agendado_para: nil, erro: nil)
      expect(story.reload).to have_attributes(status: 'montado', agendado_para: nil)
    end

    it 'voltar_prontas! recusa peça que não falhou' do
      expect { mae.voltar_prontas! }.to raise_error(Peca::TransicaoInvalida)
    end

    it 'gravar_story! cria o story filho e depois só atualiza a imagem' do
      mae.gravar_story!('https://m/s1.jpg')
      expect(mae.reload.story).to have_attributes(tipo: 'story', status: 'montado', imagens: ['https://m/s1.jpg'],
                                                  slug: "#{mae.slug}-story", gancho: mae.gancho, rodada: mae.rodada,
                                                  account_id: mae.account_id)
      mae.gravar_story!('https://m/s2.jpg')
      expect(described_class.where(mae_id: mae.id).count).to eq 1
      expect(mae.reload.story.imagens).to eq ['https://m/s2.jpg']
    end

    it 'gravar_story! sem url não faz nada' do
      mae.gravar_story!('')
      expect(mae.reload.story).to be_nil
    end

    it 'story? e reel?' do
      expect(create(:peca, :story, mae: mae)).to be_story
      expect(mae).not_to be_story
      expect(build(:peca, :reel)).to be_reel
      expect(mae).not_to be_reel
    end

    it 'link_instagram? aceita só link do Instagram, com espaços nas pontas' do
      expect(described_class.link_instagram?("  https://www.instagram.com/p/abc/\n")).to be(true)
      expect(described_class.link_instagram?('https://instagram.com/reel/1')).to be(true)
      expect(described_class.link_instagram?('https://exemplo.com/x')).to be(false)
      expect(described_class.link_instagram?(nil)).to be(false)
    end

    it 'marcar_publicada leva mãe e story para publicado' do
      story = create(:peca, :story, mae: mae)
      mae.marcar_publicada!('https://instagram.com/reel/abc')
      expect(mae.reload).to have_attributes(status: 'publicado', permalink: 'https://instagram.com/reel/abc',
                                            publicado_fora: true, ig_media_id: nil)
      expect(story.reload).to have_attributes(status: 'publicado', publicado_fora: true)
    end

    it 'marcar_publicada recusa peça em pauta' do
      expect { create(:peca, status: 'rascunho').marcar_publicada!('x') }.to raise_error(Peca::TransicaoInvalida)
    end

    it 'do_quadro não traz stories' do
      story = create(:peca, :story, mae: mae)
      expect(described_class.do_quadro).to include(mae)
      expect(described_class.do_quadro).not_to include(story)
    end
  end

  it 'métodos de revisão: título, link do planner e fechada por status', :aggregate_failures do
    peca = create(:peca, gancho: 'Gancho X', status: 'rascunho')

    expect(peca.titulo_revisao).to eq 'Gancho X'
    expect(peca.link_planner).to end_with("/app/accounts/#{peca.account_id}/ramon/marketing/planner?peca=#{peca.id}")
    expect(peca.revisao_fechada?).to be false
    expect(build(:peca, status: 'publicado').revisao_fechada?).to be true
    expect(build(:peca, status: 'reprovado').revisao_fechada?).to be true
  end
end
