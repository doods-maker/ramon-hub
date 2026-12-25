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
  let(:conducao) { Ramon::Roteiro::Conducao.new(lead.reload) }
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

  describe 'a skill do turno' do
    let!(:triagem) { skill('Triagem', %w[roteiro_registrar]) }
    let!(:agendar) { skill('Agendar', %w[agendar_reuniao]) }
    let!(:contrato) { skill('Contrato', %w[preparar_contrato_zapsign]) }

    it 'é a triagem enquanto houver passo, mesmo que outra tenha respondido por último' do
      expect(conducao.skill(assistant)).to eq(triagem)
      expect(conducao.skill(assistant, agendar.handoff_key)).to eq(triagem)
    end

    it 'fica com a de andamento quando a pessoa já é cliente' do
      expect(conducao.skill(assistant, skill('Andamento', %w[consulta_andamento]).handoff_key)).to be_nil
    end

    describe 'com o roteiro qualificado' do
      before do
        registrar('historia', valor: 'não fica em pé', saida_id: 'impede')
        registrar('um_ano', valor: 'Sim')
      end

      it 'passa para a de agendar e, depois da reunião, para a de contrato' do
        expect(conducao.skill(assistant, triagem.handoff_key)).to eq(agendar)
        create(:lead_task, account: account, lead: lead, kind: 'meeting', due_at: 1.hour.ago)
        expect(Ramon::Roteiro::Conducao.new(lead.reload).skill(assistant, agendar.handoff_key)).to eq(contrato)
      end

      it 'não tira a conversa da de contrato' do
        expect(conducao.skill(assistant, contrato.handoff_key)).to eq(contrato)
      end

      it 'com o contrato gerado, volta a decisão para a IA' do
        lead.update!(custom_attributes: lead.reload.custom_attributes.merge('zapsign' => { 'sign_url' => 'https://exemplo.test/c' }))
        expect(conducao.skill(assistant)).to be_nil
        expect(conducao.situacao).to be_nil
      end
    end
  end

  it 'a situação do turno traz o passo da vez' do
    expect(conducao.passo).to eq('historia')
    expect(conducao.situacao).to include('chave: historia', 'nunca cite para o cliente')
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

    it 'texto livre sem saída escolhida pede a saída em vez de encerrar' do
      expect(registrar('historia', turno: turno, valor: 'dói')[:erro]).to include('escolha o saida_id', 'vago = resposta vaga')
    end

    it 'sem turno (equipe registrando pelo painel) vale na hora' do
      expect(registrar('historia', valor: 'dói', saida_id: 'vago')[:estado]['desfecho']).to eq('humano')
    end
  end

  describe 'as Tools fora de hora' do
    let(:state) { { conversation: { id: conversation.id } } }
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

    it 'a passagem é recusada uma vez no turno, e nunca quando a pessoa pediu' do
      tool = Captain::Tools::HandoffTool.new(assistant)
      expect(tool.execute(contexto, reason_category: 'missing_knowledge')).to include('ainda nao terminou')
      expect(state[Captain::Tools::BasePublicTool::PASSAGEM_RECUSADA]).to be(true)
      expect(conversation.reload).to be_pending
      expect(tool.execute(contexto, reason_category: 'missing_knowledge')).to include('handed off')
    end

    it 'quem pediu uma pessoa passa na hora' do
      expect(Captain::Tools::HandoffTool.new(assistant).execute(contexto, reason_category: 'customer_request')).to include('handed off')
    end
  end
end
# rubocop:enable RSpec/DescribeClass
