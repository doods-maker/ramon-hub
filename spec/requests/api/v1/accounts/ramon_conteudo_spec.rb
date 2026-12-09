require 'rails_helper'

RSpec.describe 'Ramon Conteudo API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:agent) { create(:user, account: account, role: :agent) }
  let!(:peca) { create(:peca, account: account) }
  let(:base) { "/api/v1/accounts/#{account.id}/ramon_conteudo" }

  it 'agente não acessa' do
    get base, headers: agent.create_new_auth_token
    expect(response).to have_http_status(:unauthorized)
  end

  describe 'advogada (time advogados)' do
    let(:advogada) { create(:user, account: account, role: :agent) }

    before { create(:team_member, team: create(:team, account: account, name: 'advogados'), user: advogada) }

    it 'lista e vê o detalhe, com pode_editar false', :aggregate_failures do
      get base, headers: advogada.create_new_auth_token
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to include('pode_editar' => false)
      get "#{base}/#{peca.id}", headers: advogada.create_new_auth_token
      expect(response).to have_http_status(:ok)
    end

    it 'não aprova' do
      post "#{base}/#{peca.id}/aprovar", headers: advogada.create_new_auth_token
      expect(response).to have_http_status(:unauthorized)
      expect(peca.reload.status).to eq 'rascunho'
    end

    it 'não marca como publicada' do
      peca.update_columns(status: 'montado') # rubocop:disable Rails/SkipsModelValidations
      post "#{base}/#{peca.id}/marcar_publicada", params: { permalink: 'https://www.instagram.com/p/abc/' },
                                                  headers: advogada.create_new_auth_token
      expect(response).to have_http_status(:unauthorized)
      expect(peca.reload.status).to eq 'montado'
    end
  end

  it 'admin tem pode_editar true' do
    get base, headers: admin.create_new_auth_token
    expect(response.parsed_body['pode_editar']).to be(true)
  end

  it 'index não traz stories' do
    create(:peca, :story, mae: peca)
    get base, headers: admin.create_new_auth_token
    expect(response.parsed_body['payload'].pluck('id')).to eq [peca.id]
  end

  it 'index traz notas e notas_novas de cada peça', :aggregate_failures do
    create(:peca_nota, peca: peca, user: nil, origem: 'link')
    create(:peca_nota, peca: peca, origem: 'hub')
    get base, headers: admin.create_new_auth_token
    expect(response.parsed_body['payload'].first).to include('id' => peca.id, 'notas' => 2, 'notas_novas' => 1)
  end

  it 'detalhe traz o story da peça' do
    story = create(:peca, :story, mae: peca, agendado_para: 1.day.from_now.change(usec: 0))
    get "#{base}/#{peca.id}", headers: admin.create_new_auth_token
    expect(response.parsed_body['story']).to include('id' => story.id, 'status' => 'montado', 'imagem' => 'https://m/story.jpg')
  end

  it 'detalhe sem story traz nil' do
    get "#{base}/#{peca.id}", headers: admin.create_new_auth_token
    expect(response.parsed_body['story']).to be_nil
  end

  describe 'marcar_publicada' do
    before { peca.update_columns(status: 'montado') } # rubocop:disable Rails/SkipsModelValidations

    it 'marca publicada fora do hub com link do Instagram' do
      post "#{base}/#{peca.id}/marcar_publicada", params: { permalink: 'https://www.instagram.com/reel/abc/' },
                                                  headers: admin.create_new_auth_token
      expect(peca.reload).to have_attributes(status: 'publicado', publicado_fora: true, permalink: 'https://www.instagram.com/reel/abc/')
    end

    it 'recusa link vazio ou fora de instagram.com', :aggregate_failures do
      ['', 'https://exemplo.com/x'].each do |link|
        post "#{base}/#{peca.id}/marcar_publicada", params: { permalink: link }, headers: admin.create_new_auth_token
        expect(response).to have_http_status(:unprocessable_entity)
      end
      expect(peca.reload.status).to eq 'montado'
    end
  end

  describe 'pedir_blog' do
    it 'rascunho não vira blog; aprovado vira e o detalhe mostra o pedido', :aggregate_failures do
      post "#{base}/#{peca.id}/pedir_blog", headers: admin.create_new_auth_token
      expect(response).to have_http_status(:unprocessable_entity)

      peca.update_columns(status: 'montado') # rubocop:disable Rails/SkipsModelValidations
      post "#{base}/#{peca.id}/pedir_blog", headers: admin.create_new_auth_token
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to include('pode_blog' => true, 'blog_url' => nil)
      expect(response.parsed_body['blog_pedido_em']).to be_present
      expect(peca.reload.blog_pedido_em).to be_present
    end

    it 'cancela enquanto não há link; com link recusa', :aggregate_failures do
      peca.update_columns(status: 'montado', blog_pedido_em: Time.current) # rubocop:disable Rails/SkipsModelValidations
      delete "#{base}/#{peca.id}/pedir_blog", headers: admin.create_new_auth_token
      expect(response).to have_http_status(:ok)
      expect(peca.reload.blog_pedido_em).to be_nil

      peca.update_columns(blog_pedido_em: Time.current, blog_url: 'https://github.com/x/pull/1') # rubocop:disable Rails/SkipsModelValidations
      delete "#{base}/#{peca.id}/pedir_blog", headers: admin.create_new_auth_token
      expect(response).to have_http_status(:conflict)
      expect(peca.reload.blog_pedido_em).to be_present
    end

    it 'agente não pede blog' do
      peca.update_columns(status: 'montado') # rubocop:disable Rails/SkipsModelValidations
      post "#{base}/#{peca.id}/pedir_blog", headers: agent.create_new_auth_token
      expect(response).to have_http_status(:unauthorized)
    end
  end

  it 'lista as peças (sem reprovadas)' do
    create(:peca, account: account, status: 'reprovado')
    get base, headers: admin.create_new_auth_token
    expect(response.parsed_body['payload'].pluck('id')).to eq [peca.id]
  end

  it 'avisa se o token do Instagram está configurado' do
    get base, headers: admin.create_new_auth_token
    expect(response.parsed_body['token_ig']).to be(false)

    allow(GlobalConfigService).to receive(:load).and_call_original
    allow(GlobalConfigService).to receive(:load).with('RAMON_IG_PUBLISH_TOKEN', nil).and_return('tk')
    get base, headers: admin.create_new_auth_token
    expect(response.parsed_body['token_ig']).to be(true)
  end

  it 'detalhe traz quem será convidado como colaborador' do
    peca.update_columns(legenda: 'Com Dr. Ramon Antonio e Brenda Antunes') # rubocop:disable Rails/SkipsModelValidations
    get "#{base}/#{peca.id}", headers: admin.create_new_auth_token
    expect(response.parsed_body['colaboradores']).to eq %w[ramon_antonio__ brendantunes]
  end

  it 'aprova a pauta' do
    post "#{base}/#{peca.id}/aprovar", headers: admin.create_new_auth_token
    expect(response).to have_http_status(:ok)
    expect(peca.reload.status).to eq 'aprovado'
  end

  describe 'opções do mesmo horário' do
    let(:slot) { create(:conteudo_slot, account: account, inicio: 3.days.from_now.change(usec: 0)) }
    let!(:opcoes) { create_list(:peca, 3, account: account, slot: slot) }

    it 'aprovar uma reprova as irmãs' do
      post "#{base}/#{opcoes.second.id}/aprovar", headers: admin.create_new_auth_token
      expect(response).to have_http_status(:ok)
      expect(opcoes.map { |o| o.reload.status }).to eq %w[reprovado aprovado reprovado]
    end

    it 'o Quadro mostra um cartão com n_opcoes: 3 e a peça comum com 0' do
      get base, headers: admin.create_new_auth_token
      linhas = response.parsed_body['payload']
      do_slot = linhas.select { |l| opcoes.map(&:id).include?(l['id']) }
      expect(do_slot.pluck('id')).to eq [opcoes.first.id]
      expect(do_slot.first['n_opcoes']).to eq 3
      expect(linhas.find { |l| l['id'] == peca.id }['n_opcoes']).to eq 0
    end

    it 'o detalhe lista as três opções' do
      get "#{base}/#{opcoes.last.id}", headers: admin.create_new_auth_token
      expect(response.parsed_body['opcoes'].pluck('id')).to eq opcoes.map(&:id)
    end

    it 'o detalhe de peça sem irmãs traz opcoes vazio' do
      get "#{base}/#{peca.id}", headers: admin.create_new_auth_token
      expect(response.parsed_body['opcoes']).to eq []
    end
  end

  describe 'horário com peça aprovada e 2 rascunhos antigos' do
    let(:slot) { create(:conteudo_slot, account: account, inicio: 3.days.from_now.change(usec: 0)) }
    let!(:rascunhos) do
      create(:peca, account: account, slot: slot, status: 'aprovado')
      create_list(:peca, 2, account: account, slot: slot)
    end

    it 'não vira opções: dois cartões com n_opcoes 0 e detalhe sem opcoes', :aggregate_failures do
      get base, headers: admin.create_new_auth_token
      linhas = response.parsed_body['payload'].select { |l| rascunhos.map(&:id).include?(l['id']) }
      expect(linhas.pluck('id')).to match_array(rascunhos.map(&:id))
      expect(linhas.pluck('n_opcoes')).to eq [0, 0]
      get "#{base}/#{rascunhos.first.id}", headers: admin.create_new_auth_token
      expect(response.parsed_body['opcoes']).to eq []
    end
  end

  it 'reprova com nota' do
    post "#{base}/#{peca.id}/reprovar", params: { nota: 'tema repetido' }, headers: admin.create_new_auth_token
    expect(peca.reload).to have_attributes(status: 'reprovado', nota_reprovacao: 'tema repetido')
  end

  it '409 quando o status mudou por baixo' do
    peca.update_columns(status: 'montando') # rubocop:disable Rails/SkipsModelValidations
    post "#{base}/#{peca.id}/aprovar", headers: admin.create_new_auth_token
    expect(response).to have_http_status(:conflict)
    expect(peca.reload.status).to eq 'montando'
  end

  it 'edita a legenda de peça pronta' do
    peca.update_columns(status: 'montado') # rubocop:disable Rails/SkipsModelValidations
    patch "#{base}/#{peca.id}/atualizar_legenda", params: { legenda: 'nova' }, headers: admin.create_new_auth_token
    expect(peca.reload.legenda).to eq 'nova'
  end

  it 'não edita legenda de peça publicada' do
    peca.update_columns(status: 'publicado') # rubocop:disable Rails/SkipsModelValidations
    patch "#{base}/#{peca.id}/atualizar_legenda", params: { legenda: 'nova' }, headers: admin.create_new_auth_token
    expect(response).to have_http_status(:conflict)
  end

  it 'pede refação dos cards escolhidos' do
    peca.update_columns(status: 'montado') # rubocop:disable Rails/SkipsModelValidations
    post "#{base}/#{peca.id}/refazer", params: { cards: [2, 9, 'x'] }, headers: admin.create_new_auth_token
    expect(peca.reload).to have_attributes(status: 'montado', refazer_cards: [2])
  end

  it 'refazer recusa reel com 422' do
    reel = create(:peca, :reel, account: account)
    post "#{base}/#{reel.id}/refazer", params: { cards: [1] }, headers: admin.create_new_auth_token
    expect(response).to have_http_status(:unprocessable_entity)
    expect(response.parsed_body['error']).to eq 'Refazer só vale para carrossel e estático.'
    expect(reel.reload.refazer_cards).to be_empty
  end

  describe 'agenda' do
    before { peca.update_columns(status: 'montado', imagens: ['u1']) } # rubocop:disable Rails/SkipsModelValidations

    it 'detalhe traz a sugestão da grade' do
      get "#{base}/#{peca.id}", headers: admin.create_new_auth_token
      expect(response.parsed_body['sugestao_horario']).to be_present
    end

    it 'detalhe sugere o horário do slot' do
      slot = create(:conteudo_slot, account: account, inicio: 3.days.from_now.change(usec: 0))
      peca.update_columns(slot_id: slot.id) # rubocop:disable Rails/SkipsModelValidations
      get "#{base}/#{peca.id}", headers: admin.create_new_auth_token
      expect(Time.zone.parse(response.parsed_body['sugestao_horario'])).to eq slot.inicio
    end

    it 'agenda pro futuro' do
      quando = 2.days.from_now.change(usec: 0)
      post "#{base}/#{peca.id}/agendar", params: { agendado_para: quando.iso8601 }, headers: admin.create_new_auth_token
      expect(peca.reload).to have_attributes(status: 'agendado', agendado_para: quando)
    end

    it 'recusa agendar com imagem sendo refeita' do
      peca.update_columns(refazer_cards: [2]) # rubocop:disable Rails/SkipsModelValidations
      post "#{base}/#{peca.id}/agendar", params: { agendado_para: 2.days.from_now.iso8601 }, headers: admin.create_new_auth_token
      expect(response).to have_http_status(:conflict)
      expect(peca.reload.status).to eq 'montado'
    end

    it 'recusa horário no passado' do
      post "#{base}/#{peca.id}/agendar", params: { agendado_para: 1.hour.ago.iso8601 }, headers: admin.create_new_auth_token
      expect(response).to have_http_status(:unprocessable_entity)
      expect(peca.reload.status).to eq 'montado'
    end

    it 'publicar agora agenda pra já e dispara o job' do
      expect { post "#{base}/#{peca.id}/publicar_agora", headers: admin.create_new_auth_token }
        .to have_enqueued_job(Ramon::PublicarPecasJob)
      expect(peca.reload.status).to eq 'agendado'
    end

    it 'agendar leva o story junto' do
      story = create(:peca, :story, mae: peca)
      quando = 2.days.from_now.change(usec: 0)
      post "#{base}/#{peca.id}/agendar", params: { agendado_para: quando.iso8601 }, headers: admin.create_new_auth_token
      expect(story.reload).to have_attributes(status: 'agendado', agendado_para: quando + 30.minutes)
    end

    it 'cancela agendamento' do
      peca.update_columns(status: 'agendado', agendado_para: 1.day.from_now) # rubocop:disable Rails/SkipsModelValidations
      post "#{base}/#{peca.id}/cancelar_agendamento", headers: admin.create_new_auth_token
      expect(peca.reload).to have_attributes(status: 'montado', agendado_para: nil)
    end

    it 'falha ambígua só tenta de novo com a conferência marcada', :aggregate_failures do
      erro = 'Pode ter ido ao ar — conferir no Instagram antes de tentar de novo. (timeout)'
      peca.update_columns(status: 'falhou', erro: erro) # rubocop:disable Rails/SkipsModelValidations
      get base, headers: admin.create_new_auth_token
      expect(response.parsed_body['payload'].first['ambigua']).to be(true)

      post "#{base}/#{peca.id}/tentar_de_novo", headers: admin.create_new_auth_token
      expect(response).to have_http_status(:unprocessable_entity)
      expect(peca.reload.status).to eq 'falhou'

      post "#{base}/#{peca.id}/tentar_de_novo", params: { conferido: true }, headers: admin.create_new_auth_token
      expect(peca.reload.status).to eq 'agendado'
    end

    it 'tentar de novo leva o story montado junto (+30 min)' do
      story = create(:peca, :story, mae: peca)
      peca.update_columns(status: 'falhou', erro: 'Contêiner p1: ERROR') # rubocop:disable Rails/SkipsModelValidations
      post "#{base}/#{peca.id}/tentar_de_novo", headers: admin.create_new_auth_token
      expect(peca.reload).to have_attributes(status: 'agendado', erro: nil)
      expect(story.reload.status).to eq 'agendado'
      expect(story.agendado_para).to be_within(5.seconds).of(peca.agendado_para + 30.minutes)
    end

    it 'falha comum tenta de novo sem conferência' do
      peca.update_columns(status: 'falhou', erro: 'Contêiner p1: ERROR') # rubocop:disable Rails/SkipsModelValidations
      post "#{base}/#{peca.id}/tentar_de_novo", headers: admin.create_new_auth_token
      expect(peca.reload.status).to eq 'agendado'
    end

    it 'peça que falhou volta pra Prontas' do
      peca.update_columns(status: 'falhou', erro: 'x', agendado_para: 1.hour.ago) # rubocop:disable Rails/SkipsModelValidations
      post "#{base}/#{peca.id}/voltar_prontas", headers: admin.create_new_auth_token
      expect(peca.reload).to have_attributes(status: 'montado', erro: nil, agendado_para: nil)
    end

    it 'voltar pra Prontas devolve também o story agendado' do
      story = create(:peca, :story, mae: peca)
      peca.agendar!(2.days.from_now)
      peca.update_columns(status: 'falhou', erro: 'x') # rubocop:disable Rails/SkipsModelValidations
      post "#{base}/#{peca.id}/voltar_prontas", headers: admin.create_new_auth_token
      expect(story.reload).to have_attributes(status: 'montado', agendado_para: nil)
    end

    it 'voltar pra Prontas recusa peça que já tem id na Meta' do
      peca.update_columns(status: 'falhou', ig_media_id: 'm1') # rubocop:disable Rails/SkipsModelValidations
      post "#{base}/#{peca.id}/voltar_prontas", headers: admin.create_new_auth_token
      expect(response).to have_http_status(:conflict)
    end

    it 'tentar de novo recusa peça que já tem id na Meta' do
      peca.update_columns(status: 'falhou', ig_media_id: 'm1') # rubocop:disable Rails/SkipsModelValidations
      post "#{base}/#{peca.id}/tentar_de_novo", headers: admin.create_new_auth_token
      expect(response).to have_http_status(:conflict)
    end
  end

  describe 'Facebook' do
    let(:h) { admin.create_new_auth_token }

    it 'detalhe traz facebook ativo, desconectado e sem status', :aggregate_failures do
      allow(Ramon::FacebookPublisher).to receive(:conectado?).and_return(false)
      get "#{base}/#{peca.id}", headers: h
      expect(response.parsed_body['facebook']).to include('ativo' => true, 'conectado' => false, 'status' => nil)
    end

    it 'PATCH desmarca e devolve ativo false' do
      patch "#{base}/#{peca.id}/facebook", params: { ativo: false }, headers: h
      expect(response.parsed_body['facebook']['ativo']).to be(false)
    end

    it 'PATCH com destino publicado dá 409', :aggregate_failures do
      create(:peca_destino, peca: peca, status: 'publicado')
      patch "#{base}/#{peca.id}/facebook", params: { ativo: false }, headers: h
      expect(response).to have_http_status(:conflict)
      expect(peca.reload.tambem_facebook).to be(true)
    end

    it 'PATCH com destino publicando recente dá 409' do
      create(:peca_destino, peca: peca, status: 'publicando', iniciado_em: 1.minute.ago)
      patch "#{base}/#{peca.id}/facebook", params: { ativo: false }, headers: h
      expect(response).to have_http_status(:conflict)
    end

    it 'facebook_tentar com destino falhou enfileira o job' do
      create(:peca_destino, peca: peca, status: 'falhou', erro: 'x')
      expect { post "#{base}/#{peca.id}/facebook_tentar", headers: h }
        .to have_enqueued_job(Ramon::PublicarFacebookJob).with(peca.id, tentar: true)
      expect(response).to have_http_status(:ok)
    end

    it 'facebook_tentar sem destino falhou dá 422', :aggregate_failures do
      expect { post "#{base}/#{peca.id}/facebook_tentar", headers: h }.not_to have_enqueued_job(Ramon::PublicarFacebookJob)
      expect(response).to have_http_status(:unprocessable_entity)
    end

    it 'facebook_tentar com caixinha desmarcada dá 422', :aggregate_failures do
      peca.update!(tambem_facebook: false)
      create(:peca_destino, peca: peca, status: 'falhou', erro: 'x')
      expect { post "#{base}/#{peca.id}/facebook_tentar", headers: h }.not_to have_enqueued_job(Ramon::PublicarFacebookJob)
      expect(response).to have_http_status(:unprocessable_entity)
    end

    it 'detalhe traz travado e pode_tentar', :aggregate_failures do
      create(:peca_destino, peca: peca, status: 'publicando', iniciado_em: 31.minutes.ago)
      get "#{base}/#{peca.id}", headers: h
      expect(response.parsed_body['facebook']).to include('travado' => false, 'pode_tentar' => true)
      peca.facebook.update!(status: 'publicado')
      get "#{base}/#{peca.id}", headers: h
      expect(response.parsed_body['facebook']).to include('travado' => true, 'pode_tentar' => false)
    end

    it 'story traz o facebook dela, com a caixinha da mãe', :aggregate_failures do
      story = create(:peca, :story, mae: peca)
      create(:peca_destino, peca: story, status: 'falhou', erro: 'x')
      get "#{base}/#{peca.id}", headers: h
      expect(response.parsed_body['story']['facebook']).to include('status' => 'falhou', 'erro' => 'x', 'pode_tentar' => true)
      post "#{base}/#{story.id}/facebook_tentar", headers: h
      expect(response).to have_http_status(:ok)
    end

    it 'facebook_tentar com publicando recente dá 422' do
      create(:peca_destino, peca: peca, status: 'publicando', iniciado_em: 1.minute.ago)
      post "#{base}/#{peca.id}/facebook_tentar", headers: h
      expect(response).to have_http_status(:unprocessable_entity)
    end

    it 'advogada não mexe no Facebook', :aggregate_failures do
      patch "#{base}/#{peca.id}/facebook", params: { ativo: false }, headers: agent.create_new_auth_token
      expect(response).to have_http_status(:unauthorized)
      post "#{base}/#{peca.id}/facebook_tentar", headers: agent.create_new_auth_token
      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe 'link de revisão' do
    let(:advogada) { create(:user, account: account, role: :agent) }

    around { |example| with_modified_env(FRONTEND_URL: 'https://hub.test') { example.run } }

    it 'admin gera o link; advogada → 401', :aggregate_failures do
      post "#{base}/#{peca.id}/revisao_link", headers: admin.create_new_auth_token
      expect(response).to have_http_status(:ok)
      expect(response.parsed_body['url']).to eq "https://hub.test/r/#{peca.reload.revisao_token}"

      create(:team_member, team: create(:team, account: account, name: 'advogados'), user: advogada)
      post "#{base}/#{peca.id}/revisao_link", headers: advogada.create_new_auth_token
      expect(response).to have_http_status(:unauthorized)
    end
  end
end
