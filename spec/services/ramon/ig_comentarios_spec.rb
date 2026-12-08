require 'rails_helper'

RSpec.describe Ramon::IgComentarios do
  let(:account) { create(:account) }
  let(:base) { 'https://graph.instagram.com/v26.0' }
  let(:agora) { Time.zone.parse('2026-12-08 12:00') }
  let(:comentario_novo) { { id: 'c1', text: 'Quero saber do AUXÍLIO', username: 'joao', timestamp: '2026-12-08T10:00:00+0000', hidden: false } }

  def stub_conta(midias:, comentarios:)
    stub_request(:get, "#{base}/me").with(query: hash_including('fields' => 'username')).to_return(body: { username: 'ramon' }.to_json)
    stub_request(:get, "#{base}/me/media").with(query: hash_including('limit' => '30'))
                                          .to_return(body: { data: midias }.to_json)
    comentarios.each do |media_id, resposta|
      stub = stub_request(:get, "#{base}/#{media_id}/comments").with(query: hash_including('limit' => '50'))
      next stub.to_return(status: 400, body: { error: { message: 'falhou' } }.to_json) if resposta == :erro

      stub.to_return(body: { data: resposta }.to_json)
    end
  end

  def sincronizar = described_class.sincronizar(account, token: 'tk')

  around { |ex| travel_to(agora) { ex.run } }

  before { stub_request(:post, "#{base}/me/messages").to_return(body: { recipient_id: '526', message_id: 'x' }.to_json) }

  describe '.sincronizar' do
    let(:midia) { { id: 'm1', permalink: 'https://www.instagram.com/p/abc/', thumbnail_url: 'https://cdn/t.jpg', media_type: 'VIDEO' } }

    it 'grava o comentário e não duplica na segunda rodada', :aggregate_failures do
      stub_conta(midias: [midia], comentarios: { 'm1' => [comentario_novo] })

      expect(sincronizar).to include(lidos: 1, novos: 1, dms: 0)
      expect(sincronizar).to include(lidos: 1, novos: 0)

      expect(account.ig_comentarios.count).to eq 1
      expect(account.ig_comentarios.first).to have_attributes(
        ig_id: 'c1', media_id: 'm1', autor: 'joao', texto: 'Quero saber do AUXÍLIO', escondido: false,
        media_permalink: 'https://www.instagram.com/p/abc/', media_capa: 'https://cdn/t.jpg', resposta: nil
      )
      expect(account.ig_comentarios.first.comentado_em).to eq Time.zone.parse('2026-12-08T10:00:00+0000')
    end

    it 'resposta do próprio perfil conta como respondido; comentário do próprio perfil não entra', :aggregate_failures do
      nossa = { id: 'r1', username: 'ramon', text: 'Te chamei no Direct', timestamp: '2026-12-08T11:00:00+0000' }
      respondido = comentario_novo.merge(replies: { data: [nossa] })
      proprio = { id: 'c2', text: 'Link na bio', username: 'ramon', timestamp: '2026-12-08T10:30:00+0000' }
      stub_conta(midias: [midia], comentarios: { 'm1' => [respondido, proprio] })

      sincronizar

      expect(account.ig_comentarios.pluck(:ig_id)).to eq ['c1']
      expect(account.ig_comentarios.first).to have_attributes(resposta: 'Te chamei no Direct')
      expect(account.ig_comentarios.sem_resposta).to be_empty
    end

    it 'erro num post não para os outros' do
      stub_conta(midias: [midia, { id: 'm2', permalink: 'https://www.instagram.com/p/def/' }],
                 comentarios: { 'm1' => :erro, 'm2' => [comentario_novo.merge(id: 'c9')] })

      expect(sincronizar).to include(lidos: 1, novos: 1)
      expect(account.ig_comentarios.pluck(:ig_id)).to eq ['c9']
    end

    context 'with regra de DM ligada' do
      before do
        regra = account.ig_regras_dm.create!(palavra: 'auxilio', texto: 'Oi! Te mando os detalhes por aqui.', ativa: true)
        regra.update_columns(ativada_em: Time.zone.parse('2026-12-08T09:00:00+0000')) # rubocop:disable Rails/SkipsModelValidations
        stub_conta(midias: [midia], comentarios: { 'm1' => [comentario_novo] })
      end

      it 'com a chave geral desligada não manda DM' do
        sincronizar
        expect(a_request(:post, "#{base}/me/messages")).not_to have_been_made
        expect(account.ig_comentarios.first.dm_enviada_em).to be_nil
      end

      it 'com a chave ligada manda a DM (sem acento, sem caixa) só para o comentário novo', :aggregate_failures do
        with_modified_env(RAMON_IG_DM_AUTO: 'on') do
          expect(sincronizar).to include(dms: 1)
          sincronizar
        end

        expect(a_request(:post, "#{base}/me/messages")
          .with(body: hash_including('recipient' => { comment_id: 'c1' }.to_json,
                                     'message' => { text: 'Oi! Te mando os detalhes por aqui.' }.to_json))).to have_been_made.once
        comentario = account.ig_comentarios.first
        expect(comentario).to have_attributes(dm_texto: 'Oi! Te mando os detalhes por aqui.', regra_id: account.ig_regras_dm.first.id,
                                              dm_recipient_id: '526')
        expect(comentario.dm_enviada_em).to be_present
      end

      it 'regra ligada depois do comentário não manda DM (ligar não dispara no passado)' do
        account.ig_regras_dm.first.update_columns(ativada_em: Time.zone.parse('2026-12-08T11:00:00+0000')) # rubocop:disable Rails/SkipsModelValidations
        with_modified_env(RAMON_IG_DM_AUTO: 'on') { expect(sincronizar).to include(dms: 0) }
        expect(a_request(:post, "#{base}/me/messages")).not_to have_been_made
      end

      it 'comentário gravado antes de ligar a chave recebe a DM na rodada seguinte' do
        sincronizar
        with_modified_env(RAMON_IG_DM_AUTO: 'on') { expect(sincronizar).to include(novos: 0, dms: 1) }
      end

      it 'regra desligada não manda DM' do
        account.ig_regras_dm.update_all(ativa: false) # rubocop:disable Rails/SkipsModelValidations
        with_modified_env(RAMON_IG_DM_AUTO: 'on') { sincronizar }
        expect(a_request(:post, "#{base}/me/messages")).not_to have_been_made
      end
    end
  end

  describe '.direct' do
    it 'recusa depois de 7 dias' do
      antigo = account.ig_comentarios.create!(ig_id: 'c1', media_id: 'm1', comentado_em: 8.days.ago)
      expect { described_class.direct(antigo, 'oi') }.to raise_error(described_class::Invalido, /7 dias/)
      expect(a_request(:post, "#{base}/me/messages")).not_to have_been_made
    end

    it 'sem token avisa que o Instagram não está conectado' do
      allow(GlobalConfigService).to receive(:load).and_call_original
      allow(GlobalConfigService).to receive(:load).with('RAMON_IG_PUBLISH_TOKEN', nil).and_return(nil)
      recente = account.ig_comentarios.create!(ig_id: 'c1', media_id: 'm1', comentado_em: 1.day.ago)
      expect { described_class.direct(recente, 'oi') }.to raise_error(described_class::Invalido, /não conectado/)
    end
  end

  describe 'IgRegraDm: aprovação' do
    it 'ligar marca a hora; trocar o texto de regra ligada desliga', :aggregate_failures do
      regra = account.ig_regras_dm.create!(palavra: 'bpc', texto: 'Oi')
      expect(regra).to have_attributes(ativa: false, ativada_em: nil)
      regra.update!(ativa: true)
      expect(regra.ativada_em).to be_present
      regra.update!(texto: 'Oi de novo')
      expect(regra).to have_attributes(ativa: false, ativada_em: nil)
    end
  end

  describe IgRegraDm do
    it 'casa sem acento e sem caixa' do
      regra = described_class.new(palavra: ' Auxílio  Acidente ')
      regra.validate
      expect(regra.palavra).to eq 'Auxílio Acidente'
      expect(regra.casa?('tenho direito ao AUXILIO acidente?')).to be true
      expect(regra.casa?('aposentadoria')).to be false
    end
  end
end
