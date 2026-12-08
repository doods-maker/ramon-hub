require 'rails_helper'

RSpec.describe 'Public Conteudo API', type: :request do
  let(:account) { create(:account) }
  let(:token) { 'conteudo-teste' }
  let(:headers) { { 'CONTENT_TYPE' => 'application/json', 'X-Conteudo-Token' => token } }
  let(:corpo) do
    { slug: '01-auxilio-acidente', rodada: '2026-10-01', tipo: 'carrossel', gancho: 'Quem tem direito',
      estilo: 'fluxo', tese: 'auxilio-acidente', notion_page_id: 'np1',
      conteudo: { fields: { capa_titulo: 'T' }, legenda: 'L', hashtags: ['#inss'] } }
  end

  around { |ex| with_modified_env(RAMON_CONTEUDO_TOKEN: token, RAMON_CONTEUDO_ACCOUNT_ID: account.id.to_s) { ex.run } }

  it 'rejeita token errado' do
    post '/public/api/v1/conteudo/pecas', params: corpo.to_json, headers: headers.merge('X-Conteudo-Token' => 'x')
    expect(response).to have_http_status(:unauthorized)
  end

  it 'cria a pauta em rascunho' do
    post '/public/api/v1/conteudo/pecas', params: corpo.to_json, headers: headers
    expect(response).to have_http_status(:created)
    peca = account.pecas.last
    expect(peca).to have_attributes(slug: '01-auxilio-acidente', status: 'rascunho', tipo: 'carrossel',
                                    notion_page_id: 'np1', legenda: "L\n\n#inss")
    expect(peca.conteudo['fields']['capa_titulo']).to eq 'T'
  end

  it 'é idempotente pelo slug (rotina pode re-rodar)' do
    2.times { post '/public/api/v1/conteudo/pecas', params: corpo.to_json, headers: headers }
    expect(response).to have_http_status(:ok)
    expect(account.pecas.count).to eq 1
  end

  it 'cria pauta ligada ao slot' do
    slot = create(:conteudo_slot, account: account)
    post '/public/api/v1/conteudo/pecas', params: corpo.merge(slot_id: slot.id).to_json, headers: headers
    expect(response).to have_http_status(:created)
    expect(account.pecas.last.slot).to eq slot
  end

  describe 'opções no mesmo horário' do
    let(:slot) { create(:conteudo_slot, account: account, inicio: 3.days.from_now.change(hour: 12)) }
    let(:erro) { 'Horário já tem 3 opções ou peça em andamento.' }

    def enviar(slug) = post('/public/api/v1/conteudo/pecas', params: corpo.merge(slug: slug, slot_id: slot.id).to_json, headers: headers)

    it 'aceita 3 slugs novos (201) e recusa o 4º (422); reenviar um existente segue 200', :aggregate_failures do
      %w[a b c].each do |s|
        enviar(s)
        expect(response).to have_http_status(:created)
      end
      enviar('d')
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body['error']).to eq erro
      enviar('a')
      expect(response).to have_http_status(:ok)
      expect(account.pecas.where(slot_id: slot.id).count).to eq 3
    end

    it 'reel com slot_id cria mesmo com 3 opções no horário', :aggregate_failures do
      3.times { |i| create(:peca, account: account, slot_id: slot.id, status: 'rascunho', slug: "x#{i}") }
      reel = { slug: 'r1', rodada: '2026-10-01', tipo: 'reel', gancho: 'G', slot_id: slot.id,
               video_url: 'https://m/r.mp4', capa: 'https://m/capa.jpg', legenda: 'L' }
      post '/public/api/v1/conteudo/pecas', params: reel.to_json, headers: headers
      expect(response).to have_http_status(:created)
      expect(account.pecas.find_by!(slug: 'r1')).to have_attributes(tipo: 'reel', slot_id: slot.id)
    end
  end

  it 'slot de outra conta → 422' do
    slot = create(:conteudo_slot)
    post '/public/api/v1/conteudo/pecas', params: corpo.merge(slot_id: slot.id).to_json, headers: headers
    expect(response).to have_http_status(:unprocessable_entity)
    expect(response.parsed_body['error']).to eq 'Horário do Calendário não encontrado.'
    expect(account.pecas.count).to eq 0
  end

  it '422 com tipo fora da v1' do
    post '/public/api/v1/conteudo/pecas', params: corpo.merge(tipo: 'video').to_json, headers: headers
    expect(response).to have_http_status(:unprocessable_entity)
  end

  describe 'worker' do
    it 'proxima entrega a aprovada mais antiga e marca montando' do
      create(:peca, account: account, status: 'rascunho')
      a = create(:peca, account: account, status: 'aprovado')
      post '/public/api/v1/conteudo/pecas/proxima', headers: headers
      expect(response.parsed_body).to include('id' => a.id, 'tipo' => 'carrossel', 'refazer_cards' => [])
      expect(a.reload).to have_attributes(status: 'montando')
      expect(a.montagem_iniciada_em).to be_present
    end

    it 'proxima também entrega refação de peça montada' do
      m = create(:peca, account: account, status: 'montado', refazer_cards: [3])
      post '/public/api/v1/conteudo/pecas/proxima', headers: headers
      expect(response.parsed_body['refazer_cards']).to eq [3]
      expect(m.reload.status).to eq 'montando'
    end

    it 'proxima responde 204 sem trabalho e não entrega a mesma peça duas vezes' do
      create(:peca, account: account, status: 'aprovado')
      post '/public/api/v1/conteudo/pecas/proxima', headers: headers
      post '/public/api/v1/conteudo/pecas/proxima', headers: headers
      expect(response).to have_http_status(:no_content)
    end

    it 'proxima re-entrega peça presa em montando há mais de 15 min e renova o relógio' do
      p = create(:peca, account: account, status: 'montando', montagem_iniciada_em: 20.minutes.ago)
      post '/public/api/v1/conteudo/pecas/proxima', headers: headers
      expect(response.parsed_body['id']).to eq p.id
      expect(p.reload.montagem_iniciada_em).to be > 1.minute.ago
    end

    it 'proxima não entrega peça montando há menos de 15 min' do
      create(:peca, account: account, status: 'montando', montagem_iniciada_em: 5.minutes.ago)
      post '/public/api/v1/conteudo/pecas/proxima', headers: headers
      expect(response).to have_http_status(:no_content)
    end

    it 'montada grava imagens e zera refação' do
      p = create(:peca, account: account, status: 'montando', refazer_cards: [2])
      patch "/public/api/v1/conteudo/pecas/#{p.id}/montada", params: { imagens: %w[u1 u2] }.to_json, headers: headers
      expect(p.reload).to have_attributes(status: 'montado', imagens: %w[u1 u2], refazer_cards: [], erro: nil)
    end

    it 'falha de montagem nova volta pra pauta com o erro' do
      p = create(:peca, account: account, status: 'montando')
      patch "/public/api/v1/conteudo/pecas/#{p.id}/falha", params: { erro: 'Gemini 429' }.to_json, headers: headers
      expect(p.reload).to have_attributes(status: 'rascunho', erro: 'Gemini 429')
    end

    it 'falha de refação volta pra montado e não entra em loop' do
      p = create(:peca, account: account, status: 'montando', refazer_cards: [2], imagens: ['u1'])
      patch "/public/api/v1/conteudo/pecas/#{p.id}/falha", params: { erro: 'x' }.to_json, headers: headers
      expect(p.reload).to have_attributes(status: 'montado', refazer_cards: [], imagens: ['u1'])
      post '/public/api/v1/conteudo/pecas/proxima', headers: headers
      expect(response).to have_http_status(:no_content)
    end
  end

  describe 'reel e story' do
    let(:reel) do
      { slug: 'reel-01', rodada: '2026-12-01', tipo: 'reel', gancho: 'Reel do dia', video_url: 'https://m/r.mp4',
        capa: 'https://m/capa.jpg', legenda: 'Legenda do reel', trial: true, story_imagem: 'https://m/story.jpg' }
    end

    def enviar(corpo) = post('/public/api/v1/conteudo/pecas', params: corpo.to_json, headers: headers)

    it 'cria reel pronto com story' do
      enviar(reel)
      expect(response).to have_http_status(:created)
      peca = account.pecas.find_by!(slug: 'reel-01')
      expect(peca).to have_attributes(tipo: 'reel', status: 'montado', video_url: 'https://m/r.mp4', imagens: ['https://m/capa.jpg'],
                                      legenda: 'Legenda do reel', trial: true)
      expect(peca.story).to have_attributes(tipo: 'story', status: 'montado', imagens: ['https://m/story.jpg'],
                                            slug: 'reel-01-story', gancho: 'Reel do dia')
      expect(peca.conteudo).to eq({})
    end

    it '422 de reel sem vídeo ou capa' do
      enviar(reel.except(:video_url))
      expect(response).to have_http_status(:unprocessable_entity)
      enviar(reel.except(:capa))
      expect(response).to have_http_status(:unprocessable_entity)
    end

    it 'reenvio do reel em Prontas substitui o vídeo' do
      enviar(reel)
      enviar(reel.merge(video_url: 'https://m/novo.mp4', story_imagem: 'https://m/story2.jpg', legenda: 'Nova', trial: false))
      expect(response).to have_http_status(:ok)
      peca = account.pecas.find_by!(slug: 'reel-01')
      expect(peca).to have_attributes(video_url: 'https://m/novo.mp4', legenda: 'Nova', trial: false)
      expect(peca.story.imagens).to eq ['https://m/story2.jpg']
      expect(account.pecas.count).to eq 2
    end

    it 'reenvio do reel agendado responde 409 e não muda nada' do
      enviar(reel)
      peca = account.pecas.find_by!(slug: 'reel-01')
      peca.agendar!(1.day.from_now)
      enviar(reel.merge(video_url: 'https://m/novo.mp4', legenda: 'Nova', trial: false, story_imagem: 'https://m/outro.jpg'))
      expect(response).to have_http_status(:conflict)
      expect(response.parsed_body['error']).to eq 'Esta peça já saiu de Prontas — não dá para trocar o vídeo.'
      expect(peca.reload).to have_attributes(video_url: 'https://m/r.mp4', legenda: 'Legenda do reel', trial: true)
      expect(peca.story.imagens).to eq ['https://m/story.jpg']
    end

    it 'reenvio de reel sem trial no corpo mantém o trial atual' do
      enviar(reel)
      enviar(reel.except(:trial).merge(video_url: 'https://m/novo.mp4'))
      expect(response).to have_http_status(:ok)
      expect(account.pecas.find_by!(slug: 'reel-01')).to have_attributes(video_url: 'https://m/novo.mp4', trial: true)
    end

    it 'reenvio decide pelo tipo gravado: carrossel existente com corpo de reel segue idempotente' do
      carrossel = create(:peca, account: account, slug: 'reel-01', status: 'montado', imagens: ['u1'])
      enviar(reel)
      expect(response).to have_http_status(:ok)
      expect(carrossel.reload).to have_attributes(tipo: 'carrossel', video_url: nil, imagens: ['u1'], trial: false)
      expect(carrossel.story).to be_nil
    end

    it 'montada com story cria a filha' do
      p = create(:peca, account: account, status: 'montando')
      patch "/public/api/v1/conteudo/pecas/#{p.id}/montada", params: { imagens: %w[u1], story: 'https://m/s.jpg' }.to_json, headers: headers
      expect(p.reload.story).to have_attributes(status: 'montado', imagens: ['https://m/s.jpg'], slug: "#{p.slug}-story")
    end

    it 'carrossel sem story segue como antes' do
      p = create(:peca, account: account, status: 'montando')
      patch "/public/api/v1/conteudo/pecas/#{p.id}/montada", params: { imagens: %w[u1] }.to_json, headers: headers
      expect(p.reload.story).to be_nil
    end

    it 'motor marca publicada pelo slug' do
      p = create(:peca, :reel, account: account)
      patch "/public/api/v1/conteudo/pecas/#{p.slug}/publicada", params: { permalink: 'https://www.instagram.com/reel/abc/' }.to_json,
                                                                 headers: headers
      expect(response).to have_http_status(:no_content)
      expect(p.reload).to have_attributes(status: 'publicado', permalink: 'https://www.instagram.com/reel/abc/')
    end

    it 'publicada recusa permalink fora do Instagram, slug inexistente e transição inválida' do
      p = create(:peca, :reel, account: account)
      patch "/public/api/v1/conteudo/pecas/#{p.slug}/publicada", params: { permalink: 'https://x.com/a' }.to_json, headers: headers
      expect(response).to have_http_status(:unprocessable_entity)
      patch '/public/api/v1/conteudo/pecas/nao-existe/publicada', params: { permalink: 'https://instagram.com/p/1' }.to_json, headers: headers
      expect(response).to have_http_status(:not_found)
      p.update!(status: 'rascunho')
      patch "/public/api/v1/conteudo/pecas/#{p.slug}/publicada", params: { permalink: 'https://instagram.com/p/1' }.to_json, headers: headers
      expect(response).to have_http_status(:conflict)
    end
  end

  describe 'rotina: post de blog' do
    let!(:pedida) do
      create(:peca, account: account, status: 'publicado', tese: 'auxilio-acidente', legenda: 'Legenda', imagens: ['https://m/1.png'],
                    permalink: 'https://www.instagram.com/p/abc/', blog_pedido_em: 1.hour.ago)
    end

    it 'blogs lista só os pedidos sem link, com o que o artigo precisa', :aggregate_failures do
      create(:peca, account: account, status: 'publicado', blog_pedido_em: 2.hours.ago, blog_url: 'https://github.com/x/pull/1')
      create(:peca, account: account, status: 'publicado')
      create(:peca, status: 'publicado', blog_pedido_em: 1.hour.ago)

      get '/public/api/v1/conteudo/blogs', headers: headers
      expect(response).to have_http_status(:ok)
      blogs = response.parsed_body['blogs']
      expect(blogs.pluck('slug')).to eq [pedida.slug]
      expect(blogs.first).to include('gancho' => pedida.gancho, 'tese' => 'auxilio-acidente', 'legenda' => 'Legenda',
                                     'imagens' => ['https://m/1.png'], 'permalink' => 'https://www.instagram.com/p/abc/',
                                     'conteudo' => pedida.conteudo)
      expect(blogs.first['blog_pedido_em']).to be_present
    end

    it 'blog grava o link do PR e a peça sai da lista', :aggregate_failures do
      patch "/public/api/v1/conteudo/pecas/#{pedida.slug}/blog", params: { url: 'https://github.com/x/pull/9' }.to_json, headers: headers
      expect(response).to have_http_status(:no_content)
      expect(pedida.reload.blog_url).to eq 'https://github.com/x/pull/9'
      expect(pedida.blog_feito_em).to be_present
      get '/public/api/v1/conteudo/blogs', headers: headers
      expect(response.parsed_body['blogs']).to eq []
    end

    it 'blog recusa url inválida, slug inexistente e pedido cancelado', :aggregate_failures do
      patch "/public/api/v1/conteudo/pecas/#{pedida.slug}/blog", params: { url: 'nada' }.to_json, headers: headers
      expect(response).to have_http_status(:unprocessable_entity)
      patch '/public/api/v1/conteudo/pecas/nao-existe/blog', params: { url: 'https://github.com/x/pull/9' }.to_json, headers: headers
      expect(response).to have_http_status(:not_found)
      pedida.update!(blog_pedido_em: nil)
      patch "/public/api/v1/conteudo/pecas/#{pedida.slug}/blog", params: { url: 'https://github.com/x/pull/9' }.to_json, headers: headers
      expect(response).to have_http_status(:conflict)
      expect(pedida.reload.blog_url).to be_nil
    end
  end

  describe 'rotina: calendário e roteiros' do
    let(:url_calendario) { '/public/api/v1/conteudo/calendario' }
    let(:url_roteiros) { '/public/api/v1/conteudo/roteiros' }
    let(:url_reservas) { '/public/api/v1/conteudo/slots/temas' }

    it 'calendario devolve slots do período e os recentes' do
      dentro = create(:conteudo_slot, account: account, inicio: Time.find_zone('America/Sao_Paulo').parse('2026-12-10 23:30'),
                                      formato: 'reel', roteiro: 'Roteiro X')
      create(:conteudo_slot, account: account, inicio: Time.find_zone('America/Sao_Paulo').parse('2026-12-11 00:10'))
      create(:conteudo_slot, inicio: Time.find_zone('America/Sao_Paulo').parse('2026-12-10 10:00'))
      boa = create(:peca, account: account, gancho: 'Gancho bom', tese: 'auxilio-acidente')
      create(:peca, account: account, status: 'reprovado')
      create(:peca, :reel, account: account, agendado_para: 90.days.ago)

      get url_calendario, params: { de: '2026-12-10', ate: '2026-12-10' }, headers: headers
      expect(response).to have_http_status(:ok)
      corpo = response.parsed_body
      expect(corpo['slots'].pluck('id')).to eq [dentro.id]
      expect(corpo['slots'].first).to include('formato' => 'reel', 'tem_roteiro' => true, 'novidade' => false)
      expect(corpo['recentes'].pluck('gancho')).to eq ['Gancho bom']
      expect(corpo['recentes'].first).to include('tese' => boa.tese, 'tipo' => 'carrossel', 'status' => 'rascunho')
    end

    it 'calendario traz só as teses ativas, em ordem; sem teses → []', :aggregate_failures do
      get url_calendario, headers: headers
      expect(response.parsed_body['teses']).to eq []
      create(:conteudo_tese, account: account, nome: 'B', foco: 'fb', peso: 40, position: 2)
      create(:conteudo_tese, account: account, nome: 'A', foco: 'fa', peso: 60, position: 1)
      create(:conteudo_tese, account: account, nome: 'Off', ativa: false)
      create(:conteudo_tese, nome: 'Outra conta')
      get url_calendario, headers: headers
      expect(response.parsed_body['teses']).to eq [{ 'nome' => 'A', 'foco' => 'fa', 'peso' => 60 }, { 'nome' => 'B', 'foco' => 'fb', 'peso' => 40 }]
    end

    it 'calendario diz se o horário aceita mais uma opção (só carrossel/estático com espaço)' do
      zona = Time.find_zone('America/Sao_Paulo')
      cheio = create(:conteudo_slot, account: account, inicio: zona.parse('2026-12-20 09:00'))
      livre = create(:conteudo_slot, account: account, inicio: zona.parse('2026-12-20 12:00'))
      reel = create(:conteudo_slot, account: account, formato: 'reel', inicio: zona.parse('2026-12-20 18:00'))
      create_list(:peca, 3, account: account, slot_id: cheio.id, status: 'rascunho')
      get url_calendario, params: { de: '2026-12-20', ate: '2026-12-20' }, headers: headers
      expect(response.parsed_body['slots'].to_h { |s| [s['id'], s['aceita_opcao']] }).to eq(cheio.id => false, livre.id => true, reel.id => false)
    end

    it 'calendario com período inválido → 422' do
      get url_calendario, params: { de: 'xx' }, headers: headers
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body['error']).to eq 'Período inválido.'
      get url_calendario, params: { de: ['2026-12-10'] }, headers: headers
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body['error']).to eq 'Período inválido.'
    end

    it 'calendario sem período começa no hoje de Brasília' do
      travel_to(Time.zone.parse('2026-12-11T01:00:00Z')) do # ainda 10/12 em Brasília
        cedo = create(:conteudo_slot, account: account, inicio: Time.find_zone('America/Sao_Paulo').parse('2026-12-10 08:00'))
        get url_calendario, headers: headers
        expect(response.parsed_body['slots'].pluck('id')).to eq [cedo.id]
      end
    end

    it 'roteiro no slot indicado' do
      slot = create(:conteudo_slot, account: account, formato: 'reel')
      post url_roteiros, params: { slot_id: slot.id, roteiro: 'Meu roteiro' }.to_json, headers: headers
      expect(response).to have_http_status(:created)
      expect(response.parsed_body['slot_id']).to eq slot.id
      expect(slot.reload.roteiro).to eq 'Meu roteiro'
    end

    it 'novidade vai para o próximo Reel' do
      reel = create(:conteudo_slot, account: account, formato: 'reel')
      post url_roteiros, params: { roteiro: 'Notícia', tema: 'Tema', novidade: true }.to_json, headers: headers
      expect(response).to have_http_status(:created)
      expect(reel.reload).to have_attributes(roteiro: 'Notícia', novidade: true)
    end

    it 'novidade sem Reel livre → 404 e nada gravado' do
      slot = create(:conteudo_slot, account: account, formato: 'carrossel')
      post url_roteiros, params: { roteiro: 'Notícia', novidade: true }.to_json, headers: headers
      expect(response).to have_http_status(:not_found)
      expect(response.parsed_body['error']).to eq 'Nenhum horário de Reel livre no Calendário.'
      expect(slot.reload.roteiro).to be_blank
    end

    it 'roteiro sem slot_id e sem novidade → 422' do
      reel = create(:conteudo_slot, account: account, formato: 'reel')
      post url_roteiros, params: { roteiro: 'Sem destino' }.to_json, headers: headers
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body['error']).to eq 'Informe o horário do roteiro.'
      expect(reel.reload.roteiro).to be_blank
    end

    it 'roteiro vazio → 422 e slot de outra conta → 404' do
      post url_roteiros, params: { roteiro: ' ' }.to_json, headers: headers
      expect(response).to have_http_status(:unprocessable_entity)
      alheio = create(:conteudo_slot)
      post url_roteiros, params: { slot_id: alheio.id, roteiro: 'x' }.to_json, headers: headers
      expect(response).to have_http_status(:not_found)
      expect(response.parsed_body['error']).to eq 'Horário do Calendário não encontrado.'
    end

    it 'token errado → 401' do
      get url_calendario, headers: headers.merge('X-Conteudo-Token' => 'x')
      expect(response).to have_http_status(:unauthorized)
      post url_roteiros, params: { roteiro: 'x' }.to_json, headers: headers.merge('X-Conteudo-Token' => 'x')
      expect(response).to have_http_status(:unauthorized)
      post url_reservas, params: { reservas: [] }.to_json, headers: headers.merge('X-Conteudo-Token' => 'x')
      expect(response).to have_http_status(:unauthorized)
    end

    describe 'reserva de temas' do
      it 'reserva em "Pauta livre" e conta os ignorados' do
        livre = create(:conteudo_slot, account: account, tema: 'Pauta livre')
        definido = create(:conteudo_slot, account: account, tema: 'Já definido')

        post url_reservas, params: { reservas: [{ slot_id: livre.id, tema: 'Quem tem direito', tese: 'auxilio-acidente' },
                                                { slot_id: definido.id, tema: 'Outro' }] }.to_json, headers: headers

        expect(response).to have_http_status(:ok)
        expect(response.parsed_body).to eq('reservados' => 1, 'ignorados' => 1)
        expect(livre.reload).to have_attributes(tema: 'Quem tem direito', tese: 'auxilio-acidente', editado_em: nil)
        expect(definido.reload.tema).to eq 'Já definido'
      end

      it 'tema vazio → 422 e nada gravado' do
        livre = create(:conteudo_slot, account: account, tema: 'Pauta livre')
        post url_reservas, params: { reservas: [{ slot_id: livre.id, tema: ' ' }] }.to_json, headers: headers
        expect(response).to have_http_status(:unprocessable_entity)
        expect(response.parsed_body['error']).to eq 'tema obrigatório'
        expect(livre.reload.tema).to eq 'Pauta livre'
      end

      it 'sem a lista de reservas → 422' do
        post url_reservas, params: {}.to_json, headers: headers
        expect(response).to have_http_status(:unprocessable_entity)
      end
    end
  end

  describe 'memória de temas' do
    let(:url_temas) { '/public/api/v1/conteudo/temas' }
    let(:entregue) { { data: '2026-12-01', formato: 'carrossel', tese: 'auxilio-acidente', texto: 'Quem tem direito' } }

    it 'rejeita token errado (GET e POST)', :aggregate_failures do
      get url_temas, headers: headers.merge('X-Conteudo-Token' => 'x')
      expect(response).to have_http_status(:unauthorized)
      post url_temas, params: { fila_add: ['x'] }.to_json, headers: headers.merge('X-Conteudo-Token' => 'x')
      expect(response).to have_http_status(:unauthorized)
    end

    it 'registra com origem rotina, idempotente, e consulta', :aggregate_failures do
      corpo = { entregues: [entregue], fila_add: ['Tema solto', { texto: 'Com fato', status: 'pronto-para-pauta' }] }.to_json
      post url_temas, params: corpo, headers: headers
      expect(response).to have_http_status(:created)
      expect(response.parsed_body).to eq('gravados' => 3, 'removidos' => 0)
      post url_temas, params: corpo, headers: headers
      expect(response.parsed_body).to eq('gravados' => 0, 'removidos' => 0)
      expect(account.conteudo_temas.pluck(:origem).uniq).to eq ['rotina']

      travel_to(Time.zone.parse('2026-12-03 12:00')) do
        get url_temas, params: { dias: 60 }, headers: headers
        expect(response.parsed_body['entregues'].first).to include('data' => '2026-12-01', 'texto' => 'Quem tem direito')
        expect(response.parsed_body['fila'].pluck('texto')).to contain_exactly('Tema solto', 'Com fato')
      end
    end

    it 'remove da fila pelo id e ignora inexistente', :aggregate_failures do
      tema = create(:conteudo_tema, account: account)
      post url_temas, params: { fila_remove: [tema.id, 0] }.to_json, headers: headers
      expect(response).to have_http_status(:created)
      expect(response.parsed_body).to eq('gravados' => 0, 'removidos' => 1)
    end

    it 'dado inválido devolve 422 e não grava', :aggregate_failures do
      post url_temas, params: { entregues: [entregue.merge(data: 'ontem')], fila_add: ['Bom'] }.to_json, headers: headers
      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body['error']).to match(/Data inválida/)
      expect(account.conteudo_temas.count).to eq 0
    end
  end
end
