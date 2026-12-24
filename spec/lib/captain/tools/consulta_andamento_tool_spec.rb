require 'rails_helper'

# A tool não testa o ADVBOX (isso é do Ramon::Andamento): os Resultados são fixos.
RSpec.describe 'Captain::Tools::ConsultaAndamentoTool', if: ChatwootApp.enterprise?, type: :model do
  def described_class = Captain::Tools::ConsultaAndamentoTool

  let(:account) { create(:account) }
  let(:assistant) { create(:captain_assistant, account: account) }
  let(:tool) { described_class.new(assistant) }
  let(:inbox) { create(:inbox, account: account, portaria_enabled: portaria) }
  let(:portaria) { true }
  let(:contato) { create(:contact, account: account, phone_number: '+5548999990001') }
  let(:conversa) do
    create(:conversation, account: account, inbox: inbox, contact: contato,
                          contact_inbox: create(:contact_inbox, contact: contato, inbox: inbox))
  end
  let(:contexto) { Struct.new(:state).new({ conversation: { id: conversa.id } }) }
  let(:chave) { "RAMON::CONSULTA_ANDAMENTO::FALHAS::#{conversa.id}" }
  let(:cpf) { '12345678909' }
  let(:processo) do
    { assunto: 'Auxílio-acidente', fase: 'Justiça', fase_desde: '2026-11-12', delicado: false,
      ultimo_marco: { titulo: 'Petição juntada', data: '2026-11-20' }, o_que_esperar: 'Aguardar a análise do juiz.',
      compromissos: [{ tipo: 'pericia', quando: '2026-12-15 14:00:00', formato: 'presencial' }] }
  end

  def resultado(situacao, processos: [], painel_url: nil)
    cliente = situacao == :ok ? { id: 1, primeiro_nome: 'Maria' } : nil
    Ramon::Andamento::Resultado.new(situacao: situacao, cliente: cliente, processos: processos, painel_url: painel_url)
  end

  before do
    Redis::Alfred.delete(chave)
    allow(Ramon::Andamento).to receive(:consultar)
  end

  it 'caixa do escritório sem CPF consulta pelo telefone do contato' do
    allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:ok, processos: [processo]))

    expect(tool.perform(contexto)).to include('Cliente: Maria.')
    expect(Ramon::Andamento).to have_received(:consultar).with(account, telefone: '+5548999990001')
  end

  it 'caixa do escritório devolve a resposta pronta, para a IA só repetir' do
    allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:ok, processos: [processo], painel_url: 'https://cliente.exemplo.br'))

    out = tool.perform(contexto)

    expect(out).to eq("Conferiu. Cliente: Maria.\n#{described_class::RESPOSTA_PRONTA}\n" \
                      "#{Ramon::Andamento::Mensagem.texto([processo], 'https://cliente.exemplo.br')}")
    expect(out).to include('Auxílio-acidente: seu caso está na Justiça.', 'Você acompanha tudo pelo Painel do Cliente.', '1. Abra: https://cliente.exemplo.br')
  end

  it 'senha provisória só quando a pessoa foi identificada pelo telefone, nunca pelo CPF', :aggregate_failures do
    allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:ok, processos: [processo], painel_url: 'https://cliente.exemplo.br'))
    allow(Ramon::Andamento).to receive(:senha_provisoria).and_return('482913')

    expect(tool.perform(contexto)).to include('3. Digite esta senha provisória: 482913')
    expect(Ramon::Andamento).to have_received(:senha_provisoria).with(account, 1).once
    expect(tool.perform(contexto, cpf: cpf)).to include('3. Digite a sua senha')
    expect(Ramon::Andamento).to have_received(:senha_provisoria).once
  end

  it 'caixa do escritório com fase delicada leva a instrução DECISAO junto da resposta pronta' do
    delicado = processo.merge(delicado: true, o_que_esperar: nil)
    allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:ok, processos: [delicado]))

    expect(tool.perform(contexto)).to include(described_class::DECISAO_PRONTA, 'saiu uma decisão no seu processo, e a advogada vai te explicar.')
  end

  it 'no atendimento da caixa do escritório, a consulta deixa o rastro com o cartão' do
    numerado = processo.merge(numero: '5004321-18.2025.4.04.7207')
    allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:ok, processos: [numerado]))

    tool.perform(contexto)

    msg = conversa.messages.activity.last
    expect([msg.content_attributes['ramon_event'], msg.content_attributes['estado']]).to eq(%w[tool_advbox ok])
    expect(msg.content_attributes.dig('processo', 'numero')).to eq('5004321-18.2025.4.04.7207')
  end

  it 'consulta que levanta: o rastro vira falhou e a tool devolve o erro de sempre', :aggregate_failures do
    allow(Ramon::Andamento).to receive(:consultar).and_raise(Faraday::TimeoutError)

    expect(tool.execute(contexto)).to eq(Captain::Tools::BasePublicTool::ERRO_NA_TOOL)
    expect(conversa.messages.activity.last.content_attributes['estado']).to eq('falhou')
  end

  it 'fora do atendimento (Copiloto, com source) não deixa rastro' do
    allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:ok, processos: [processo]))
    copiloto = Struct.new(:state).new({ conversation: { id: conversa.id }, source: 'copiloto' })

    expect { tool.perform(copiloto) }.not_to(change { conversa.messages.activity.count })
  end

  context 'with caixa comercial' do
    let(:portaria) { false }

    it 'com CPF conferido devolve só a fase, sem o nome do cliente' do
      allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:ok, processos: [processo]))

      out = tool.perform(contexto, cpf: cpf)

      expect(out).to start_with("Conferiu.
- Auxílio-acidente")
      expect(out).not_to include('Maria')
    end

    it 'sem CPF pede o CPF e não consulta' do
      expect(tool.perform(contexto)).to eq(described_class::PEDIR_CPF_ANTES)
      expect(Ramon::Andamento).not_to have_received(:consultar)
    end
  end

  it 'não achou pelo telefone pede CPF sem contar falha' do
    allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:nao_identificado), resultado(:varios_clientes))

    expect(tool.perform(contexto)).to eq(described_class::PEDIR_CPF)
    expect(tool.perform(contexto)).to eq(described_class::PEDIR_CPF)
    expect(Redis::Alfred.get(chave)).to be_nil
  end

  it 'CPF que não confere: CONFERIR, depois NAO_CONFERIU, depois LIMITE' do
    allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:nao_identificado))

    expect(tool.perform(contexto, cpf: cpf)).to eq(described_class::CONFERIR)
    2.times { expect(tool.perform(contexto, cpf: cpf)).to eq(described_class::NAO_CONFERIU) }
    expect(tool.perform(contexto, cpf: cpf)).to eq(described_class::LIMITE)
    expect(Ramon::Andamento).to have_received(:consultar).with(account, cpf: cpf).exactly(3).times
  end

  it 'sem processo e ADVBOX fora devolvem as instruções' do
    allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:sem_processo), resultado(:advbox_fora))

    expect(tool.perform(contexto, cpf: cpf)).to eq(described_class::SEM_PROCESSO)
    expect(tool.perform(contexto, cpf: cpf)).to eq(described_class::ADVBOX_FORA)
  end

  context 'with caixa comercial: fatos para a IA redigir' do
    let(:portaria) { false }

    it 'ok lista fase, desde, último acontecimento, o que esperar, perícia e painel' do
      allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:ok, processos: [processo], painel_url: 'https://cliente.exemplo.br'))

      out = tool.perform(contexto, cpf: cpf)

      expect(out).to include('fase Justiça', 'desde 12/11/2026', 'Ultimo acontecimento: Petição juntada em 20/11/2026',
                             'O que esperar: Aguardar a análise do juiz.', 'Pericia em 15/12/2026 as 14h', '(presencial)',
                             'https://cliente.exemplo.br')
      expect(out).not_to include('DECISAO')
    end

    it 'ok sem painel avisa para não mandar o link' do
      allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:ok, processos: [processo]))

      expect(tool.perform(contexto, cpf: cpf)).to include(described_class::SEM_PAINEL)
    end

    it 'fase delicada leva a instrução DECISAO' do
      delicado = processo.merge(delicado: true, o_que_esperar: nil, ultimo_marco: { titulo: 'Saiu uma decisão', data: '2026-11-20' })
      allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:ok, processos: [delicado]))

      out = tool.perform(contexto, cpf: cpf)

      expect(out).to include(described_class::DECISAO, 'Saiu uma decisão')
      expect(out).not_to include('O que esperar')
    end

    it 'último marco com data em branco sai sem data e sem erro' do
      allow(Ramon::Andamento).to receive(:consultar)
        .and_return(resultado(:ok, processos: [processo.merge(fase_desde: '', ultimo_marco: { titulo: 'Petição juntada', data: '' })]))

      out = tool.perform(contexto, cpf: cpf)

      expect(out).to include('Ultimo acontecimento: Petição juntada.')
      expect(out).not_to include('desde')
    end
  end

  it 'conferiu: o lead da conversa vai para Perdido "Já é cliente"' do
    create(:lead_stage, account: account, name: 'Perdido', position: 9, is_lost: true) unless account.lead_stages.exists?(is_lost: true)
    lead = create(:lead, account: account, conversation: conversa)
    allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:ok, processos: [processo]))

    tool.perform(contexto, cpf: cpf)

    expect(lead.reload.lost_reason).to eq('Já é cliente')
  end

  it 'não grava o CPF na execução' do
    allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:ok, processos: [processo]))

    tool.execute(contexto, cpf: cpf)

    expect(Captain::ToolRun.last.params).to eq('cpf' => '***')
  end

  it 'não grava a senha provisória do Painel na execução' do
    allow(Ramon::Andamento).to receive(:consultar).and_return(resultado(:ok, processos: [processo], painel_url: 'https://cliente.exemplo.br'))
    allow(Ramon::Andamento).to receive(:senha_provisoria).and_return('482913')

    tool.execute(contexto)

    expect(Captain::ToolRun.last.resultado).to include('senha provisória: [oculta]')
    expect(Captain::ToolRun.last.resultado).not_to include('482913')
  end
end
