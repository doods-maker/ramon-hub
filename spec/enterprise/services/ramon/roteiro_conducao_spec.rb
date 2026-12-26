require 'rails_helper'

# O sistema conduz o atendimento pelo roteiro: escolhe a skill do turno, mostra o passo da vez e segura reunião,
# contrato e passagem fora de hora.
# rubocop:disable RSpec/DescribeClass
RSpec.describe 'Condução do atendimento pelo roteiro' do
  let(:account) { create(:account) }
  let(:assistant) { create(:captain_assistant, account: account) }
  let(:thesis) { create(:thesis, account: account) }
  let(:conversation) { create(:conversation, account: account, status: :pending) }
  let(:lead) { create(:lead, account: account, thesis: thesis, conversation: conversation) }
  let(:turno) { { 'id' => 't1', 'passo' => 'historia' } }

  def skill(titulo, tools)
    create(:captain_scenario, assistant: assistant, account: account, title: titulo).tap { |s| s.update_columns(tools: tools) } # rubocop:disable Rails/SkipsModelValidations
  end

  def registrar(chave, turno: nil, **resposta)
    Ramon::Roteiro.registrar(lead.reload, chave: chave, turno: turno, **resposta)
  end

  before do
    create(:roteiro_passo, account: account, thesis: thesis, chave: 'historia', position: 0, tipo_resposta: 'texto',
                           saidas: [{ 'id' => 'impede', 'quando' => 'impede o trabalho', 'acao' => 'seguir' },
                                    { 'id' => 'nao_impede', 'quando' => 'não impede', 'acao' => 'desqualificar', 'motivo' => 'não impede' },
                                    { 'id' => 'vago', 'quando' => 'resposta vaga', 'acao' => 'humano', 'motivo' => 'vago' }])
    create(:roteiro_passo, account: account, thesis: thesis, chave: 'um_ano', position: 1, tipo_resposta: 'escolha',
                           opcoes: ['Sim', 'Não sabe'],
                           saidas: [{ 'id' => 'sim', 'quando' => 'Sim', 'acao' => 'concluir' },
                                    { 'id' => 'resto', 'quando' => '*', 'acao' => 'humano', 'motivo' => 'carência' }])
  end

  describe 'o turno' do
    let!(:triagem) { skill('Triagem', %w[roteiro_registrar]) }
    let!(:agendar) { skill('Agendar', %w[agendar_reuniao]) }
    let!(:contrato) { skill('Contrato', %w[preparar_contrato_zapsign]) }

    def da_vez(ultimo = nil, **) = Ramon::Roteiro::Conducao.new(lead.reload, **).turno(assistant, ultimo&.handoff_key)

    it 'é da triagem enquanto houver passo, mesmo que outra tenha respondido por último' do
      expect(da_vez[:skill]).to eq(triagem)
      expect(da_vez(agendar)[:skill]).to eq(triagem)
      expect(da_vez[:situacao]).to include('chave: historia', 'nunca cite para o cliente')
    end

    it 'mostra desde a primeira mensagem o que encerra o caso na hora, até a pessoa responder' do
      expect(da_vez[:situacao]).not_to include('JÁ DISSE')
      create(:roteiro_passo, account: account, thesis: thesis, chave: 'tem_advogado', titulo: 'Já tem advogado', position: 2,
                             tipo_resposta: 'sim_nao', saidas: [{ 'id' => 'sim', 'quando' => 'sim', 'acao' => 'desqualificar', 'motivo' => 'm' },
                                                                { 'id' => 'nao', 'quando' => 'nao', 'acao' => 'seguir' }])
      expect(da_vez[:situacao]).to include('JÁ DISSE', 'Já tem advogado (chave: tem_advogado, valor: sim)')
      registrar('tem_advogado', valor: 'nao')
      expect(da_vez[:situacao]).not_to include('JÁ DISSE')
    end

    it 'só conta o passo como perguntado depois que a IA já falou' do
      expect(da_vez[:passo]).to be_nil
      expect(da_vez(triagem)[:passo]).to eq('historia')
    end

    it 'guarda o que foi perguntado junto com o passo da vez' do
      create(:roteiro_passo, account: account, thesis: thesis, chave: 'funcao', position: -2, tipo_resposta: 'texto')
      create(:roteiro_passo, account: account, thesis: thesis, chave: 'quando', position: -1, tipo_resposta: 'data')
      expect(da_vez(triagem)).to include(passo: 'funcao', junto: 'quando')
      expect(da_vez).to include(passo: nil, junto: nil)
    end

    it 'não é conduzido quando a pessoa já é cliente e vê o andamento' do
      expect(da_vez(skill('Andamento', %w[consulta_andamento]))).to be_nil
    end

    it 'pedir o contrato com o roteiro aberto não pula a triagem' do
      expect(Ramon::Roteiro::Conducao.new(lead).turno(assistant, triagem.handoff_key, 'quero assinar o contrato')[:skill]).to eq(triagem)
    end

    it 'desqualificado fica com a triagem, que explica o motivo' do
      registrar('historia', valor: 'trabalha normal', saida_id: 'nao_impede')
      expect(da_vez(agendar)).to include(skill: triagem, situacao: include('não impede', 'nao ofereca por conta propria', 'passar para humano'))
    end

    it 'com a equipe não é conduzido' do
      registrar('historia', valor: 'dói', saida_id: 'vago')
      expect(da_vez(triagem)).to be_nil
    end

    describe 'com o roteiro qualificado' do
      before do
        registrar('historia', valor: 'não fica em pé', saida_id: 'impede')
        registrar('um_ano', valor: 'Sim')
      end

      it 'passa para a de agendar e, depois da reunião, para a de contrato' do
        expect(da_vez(triagem)[:skill]).to eq(agendar)
        create(:lead_task, account: account, lead: lead, kind: 'meeting', due_at: 1.hour.ago)
        expect(da_vez(agendar)[:skill]).to eq(contrato)
      end

      it 'quem pede para fechar vai para a de contrato, mesmo sem reunião' do
        conducao = Ramon::Roteiro::Conducao.new(lead.reload)
        expect(conducao.turno(assistant, agendar.handoff_key, 'Não precisa de reunião, quero ASSINAR logo')[:skill]).to eq(contrato)
        expect(conducao.turno(assistant, agendar.handoff_key, 'Pode ser segunda às 14h')[:skill]).to eq(agendar)
      end

      it 'não tira a conversa da de contrato' do
        expect(da_vez(contrato)[:skill]).to eq(contrato)
      end

      it 'com reunião em "nunca", não chama a de agendar nem manda oferecer horário' do
        turno = da_vez(triagem, bloqueadas: ['agendar_reuniao'])
        expect(turno[:skill]).to be_nil
        expect(turno[:situacao]).not_to include('convide')
      end

      it 'com o contrato gerado, volta a decisão para a IA' do
        lead.update!(custom_attributes: lead.reload.custom_attributes.merge('zapsign' => { 'sign_url' => 'https://exemplo.test/c' }))
        expect(da_vez(triagem)).to be_nil
      end
    end
  end

  describe 'resposta que passa para a equipe' do
    it 'em texto livre só vale depois de perguntar de novo em outro turno' do
      expect(registrar('historia', turno: turno, valor: 'dói', saida_id: 'vago')[:erro]).to include('Pergunte mais uma vez')
      expect(registrar('historia', turno: turno, valor: 'dói', saida_id: 'vago')[:erro]).to include('Pergunte mais uma vez')
      expect(registrar('historia', turno: turno.merge('id' => 't2'), valor: 'dói', saida_id: 'vago')[:estado]['desfecho']).to eq('humano')
    end

    it 'não vale para o passo que a pessoa ainda não respondeu' do
      registrar('historia', valor: 'não fica em pé', saida_id: 'impede')
      expect(registrar('um_ano', turno: turno, valor: 'Não sabe')[:erro]).to include('Nao deduza')
      expect(registrar('um_ano', turno: { 'id' => 't2', 'passo' => 'um_ano' }, valor: 'Não sabe')[:estado]['desfecho']).to eq('humano')
    end

    it 'dizer que está bem espera a pergunta e mais um exemplo antes de dispensar' do
      %w[t0 t1].each do |id|
        cedo = registrar('historia', turno: { 'id' => id, 'passo' => nil }, valor: 'nada', saida_id: 'nao_impede')
        expect(cedo[:erro]).to include('Nao deduza')
      end
      primeira = registrar('historia', turno: turno.merge('id' => 't2'), valor: 'trabalho normal', saida_id: 'nao_impede')
      expect(primeira[:erro]).to include('pedindo um exemplo', 'Nao sugira sintoma')
      segunda = registrar('historia', turno: turno.merge('id' => 't3'), valor: 'faço tudo igual', saida_id: 'nao_impede')
      expect(segunda[:estado]['desfecho']).to eq('desqualificado')
    end

    it 'quem já respondeu duas vezes antes do registro não ouve a pergunta outra vez' do
      registrar('historia', valor: 'cai da escada', saida_id: 'impede', turno: { 'id' => 't0', 'passo' => 'historia', 'respostas' => 3 })
      create(:roteiro_passo, account: account, thesis: thesis, chave: 'sequela', position: 0, tipo_resposta: 'texto',
                             saidas: [{ 'id' => 'recuperado', 'quando' => 'voltou 100%', 'acao' => 'desqualificar', 'motivo' => 'sem sequela' }])
      lead.update!(custom_attributes: { 'roteiro' => lead.reload.custom_attributes['roteiro'].merge('passo' => 'sequela') })
      bem = lambda do |vezes|
        registrar('sequela', valor: 'tudo igual', saida_id: 'recuperado', turno: turno.merge('passo' => 'sequela', 'respostas' => vezes))
      end

      expect(bem.call(4)[:erro]).to include('pedindo um exemplo')
      expect(bem.call(5)[:estado]['desfecho']).to eq('desqualificado')
    end

    it 'mudou a resposta no exemplo: o caso continua' do
      registrar('historia', turno: turno, valor: 'estou bem', saida_id: 'nao_impede')
      res = registrar('historia', turno: turno.merge('id' => 't2'), valor: 'não ergo mais peso', saida_id: 'impede')
      expect(res[:proximo].chave).to eq('um_ano')
    end

    describe 'quando a pessoa já deixou claro, sem ninguém perguntar' do
      before do
        create(:roteiro_passo, account: account, thesis: thesis, chave: 'tem_advogado', position: 2, tipo_resposta: 'sim_nao',
                               saidas: [{ 'id' => 'sim', 'quando' => 'sim', 'acao' => 'desqualificar', 'motivo' => 'tem advogado' },
                                        { 'id' => 'nao', 'quando' => 'nao', 'acao' => 'seguir' }])
      end

      def ja_tem(fala, trecho)
        registrar('tem_advogado', valor: 'sim', trecho: trecho, turno: { 'id' => 't1', 'passo' => nil, 'falas' => ['Oi', fala] })
      end

      it 'dispensa na hora, com a frase que ela escreveu' do
        res = ja_tem('Caí da moto. Meu advogado já entrou com o pedido, mas não me responde', 'meu advogado ja entrou com o pedido.')
        expect(res[:estado]['desfecho']).to eq('desqualificado')
      end

      it 'meia frase, frase de outro assunto, inventada ou vazia manda perguntar' do
        [['não tenho advogado', 'tenho advogado'], ['preciso de um advogado', 'um advogado'], ['Boa tarde, caí da moto', 'Boa tarde'],
         ['caí da moto', 'meu advogado entrou'], ['meu advogado entrou', nil]].each do |fala, trecho|
          expect(ja_tem(fala, trecho)[:erro]).to include('Nao deduza')
        end
      end

      it 'nos outros passos continua esperando a pergunta' do
        res = registrar('historia', valor: 'normal', saida_id: 'nao_impede', trecho: 'trabalho normal',
                                    turno: { 'id' => 't1', 'passo' => nil, 'falas' => ['trabalho normal'] })
        expect(res[:erro]).to include('Nao deduza')
      end
    end

    it 'no passo que a IA avalia sem perguntar, vale na hora' do
      RoteiroPasso.find_by!(thesis: thesis, chave: 'historia').update!(sem_perguntar: true)
      expect(registrar('historia', turno: turno.merge('passo' => nil), valor: 'dúvida', saida_id: 'vago')[:estado]['desfecho']).to eq('humano')
    end

    it 'texto livre sem saída escolhida pede a saída em vez de encerrar' do
      expect(registrar('historia', turno: turno, valor: 'dói')[:erro]).to include('escolha o saida_id', 'vago = resposta vaga')
    end

    it 'reaberto pela equipe, volta a perguntar de novo' do
      registrar('historia', turno: turno, valor: 'dói', saida_id: 'vago')
      registrar('historia', turno: turno.merge('id' => 't2'), valor: 'dói', saida_id: 'vago')
      Ramon::Roteiro.reabrir(lead.reload)
      expect(registrar('historia', turno: turno.merge('id' => 't3'), valor: 'dói', saida_id: 'vago')[:erro]).to include('Pergunte mais uma vez')
    end

    it 'sem turno (equipe registrando pelo painel) vale na hora' do
      expect(registrar('historia', valor: 'dói', saida_id: 'vago')[:estado]['desfecho']).to eq('humano')
    end
  end

  it 'em passo de opção, vale a resposta da pessoa, e não o saida_id que a IA mandou junto' do
    registrar('historia', valor: 'não fica em pé', saida_id: 'impede')
    expect(registrar('um_ano', valor: 'Sim', saida_id: 'resto')[:estado]['desfecho']).to eq('qualificado')
  end

  describe 'as Tools fora de hora' do
    let(:state) { { conversation: { id: conversation.id }, ramon_turno: turno } }
    let(:contexto) { Struct.new(:state).new(state) }

    before { lead }

    it 'reunião e contrato esperam o fim do roteiro' do
      [Captain::Tools::AgendarReuniaoTool, Captain::Tools::PrepararContratoZapsignTool].each do |tool|
        expect(tool.new(assistant).execute(contexto, quando: '2030-01-10 10:00')).to include('o roteiro ainda nao terminou')
      end
    end

    it 'reunião não sai para quem o roteiro desqualificou' do
      registrar('historia', valor: 'trabalha normal', saida_id: 'nao_impede')
      expect(Captain::Tools::AgendarReuniaoTool.new(assistant).execute(contexto, quando: '2030-01-10 10:00')).to include('desqualificou')
    end

    it 'a passagem é recusada uma vez no turno' do
      tool = Captain::Tools::HandoffTool.new(assistant)
      expect(tool.execute(contexto, reason_category: 'missing_knowledge')).to include('ainda nao terminou')
      expect(state[Captain::Tools::BasePublicTool::PASSAGEM_RECUSADA]).to be(true)
      expect(conversation.reload).to be_pending
      expect(tool.execute(contexto, reason_category: 'missing_knowledge')).to include('handed off')
    end

    it 'turno que o sistema não conduz não tem trava' do
      state.delete(:ramon_turno)
      expect(Captain::Tools::HandoffTool.new(assistant).execute(contexto, reason_category: 'missing_knowledge')).to include('handed off')
    end

    it 'registrar atualiza a situação que a próxima skill do turno lê' do
      Captain::Tools::RoteiroRegistrarTool.new(assistant).execute(contexto, chave: 'historia', valor: 'não fica em pé', saida_id: 'impede')
      expect(state[:ramon_situacao]).to include('chave: um_ano')
    end

    it 'registrar leva o trecho da pessoa e dispensa sem perguntar' do
      create(:roteiro_passo, account: account, thesis: thesis, chave: 'aposentado', position: 2, tipo_resposta: 'sim_nao',
                             saidas: [{ 'id' => 'sim', 'quando' => 'sim', 'acao' => 'desqualificar', 'motivo' => 'aposentado' }])
      state[:ramon_turno] = { 'id' => 't1', 'passo' => nil, 'falas' => ['Sou aposentado desde 2019'] }
      Captain::Tools::RoteiroRegistrarTool.new(assistant).execute(contexto, chave: 'aposentado', valor: 'sim', trecho: 'sou aposentado')
      expect(Ramon::Roteiro.estado(lead.reload)['desfecho']).to eq('desqualificado')
    end

    it 'caso qualificado é convidado para a reunião antes de ir para a equipe' do
      registrar('historia', valor: 'não fica em pé', saida_id: 'impede')
      registrar('um_ano', valor: 'Sim')
      tool = Captain::Tools::HandoffTool.new(assistant)
      expect(tool.execute(contexto, reason_category: 'other')).to include('convide para a conversa')
      expect(tool.execute(contexto, reason_category: 'other')).to include('handed off')
    end

    it 'com reunião em "nunca", o qualificado passa direto para a equipe' do
      registrar('historia', valor: 'não fica em pé', saida_id: 'impede')
      registrar('um_ano', valor: 'Sim')
      turno['bloqueadas'] = ['agendar_reuniao']
      expect(Captain::Tools::HandoffTool.new(assistant).execute(contexto, reason_category: 'other')).to include('handed off')
    end

    it 'quem pediu uma pessoa passa no mesmo turno, depois de a IA confirmar o pedido' do
      tool = Captain::Tools::HandoffTool.new(assistant)
      expect(tool.execute(contexto, reason_category: 'customer_request')).to include('pediu alguem da equipe')
      expect(tool.execute(contexto, reason_category: 'customer_request')).to include('handed off')
    end
  end
end
# rubocop:enable RSpec/DescribeClass
