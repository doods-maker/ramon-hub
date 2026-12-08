require 'rails_helper'

RSpec.describe Ramon::RastroIa do
  let(:account) { create(:account) }
  let(:inbox) { create(:inbox, account: account, portaria_enabled: true) }
  let!(:conversa) { create(:conversation, account: account, inbox: inbox) }
  # Processos fictícios (números do mockup).
  let(:pericia) do
    { numero: '5004321-18.2025.4.04.7207', protocolo: nil, assunto: 'Auxílio-acidente', fase: 'Justiça', delicado: false,
      ultimo_marco: { titulo: 'Petição juntada', data: '2026-11-20' }, o_que_esperar: 'Aguardar a perícia.',
      compromissos: [{ tipo: 'pericia', quando: '2027-01-12 09:00:00', formato: 'presencial' }] }
  end
  let(:requerimento) { { numero: nil, protocolo: '2026/118.204', assunto: 'Isenção de IR', fase: 'Pedido no INSS', compromissos: [] } }
  let(:audiencia) do
    pericia.merge(numero: '5000003-30.2025.4.04.7207', compromissos: [{ tipo: 'audiencia', quando: '2027-03-01 14:00:00', formato: 'por vídeo' }])
  end

  def resultado(situacao, processos: [], cliente: nil, painel_url: nil)
    Ramon::Andamento::Resultado.new(situacao: situacao, cliente: cliente, processos: processos, painel_url: painel_url)
  end

  def ultimo = conversa.messages.activity.last

  it 'leu: atividade tool_lida, ok, com o texto, na caixa do escritório', :aggregate_failures do
    msg = described_class.leu(conversa)
    expect(msg).to be_activity
    expect(msg.content).to eq('IA leu a mensagem')
    expect(msg.content_attributes).to include('ramon_event' => 'tool_lida', 'estado' => 'ok')
  end

  it 'caixa comercial e conversa nil não gravam nada' do
    inbox.update!(portaria_enabled: false)
    expect do
      described_class.leu(conversa)
      described_class.leu(nil)
      described_class.consultando_advbox(conversa) { :valor }
      described_class.consultando_advbox(nil) { :valor }
    end.not_to change(Message, :count)
  end

  it 'caixa comercial e conversa nil: a consulta devolve o valor do bloco', :aggregate_failures do
    inbox.update!(portaria_enabled: false)
    expect(described_class.consultando_advbox(conversa) { :valor }).to eq(:valor)
    expect(described_class.consultando_advbox(nil) { :valor }).to eq(:valor)
  end

  it 'durante a consulta o fio mostra Consultando o ADVBOX… em andamento' do
    durante = nil
    described_class.consultando_advbox(conversa) do
      durante = ultimo
      resultado(:ok, processos: [pericia])
    end
    expect(durante.content).to eq('Consultando o ADVBOX…')
    expect(durante.content_attributes).to include('ramon_event' => 'tool_advbox', 'estado' => 'andamento')
  end

  it 'ok: troca no lugar (uma mensagem só) por Consultou… com o cartão, e devolve o resultado', :aggregate_failures do
    r = resultado(:ok, processos: [pericia])
    expect(described_class.consultando_advbox(conversa) { r }).to be(r)
    expect(conversa.messages.activity.count).to eq(1)
    expect(ultimo.content).to eq('Consultou o ADVBOX')
    expect(ultimo.content_attributes).to include(
      'ramon_event' => 'tool_advbox', 'estado' => 'ok', 'ver_andamentos' => true,
      'processo' => { 'numero' => '5004321-18.2025.4.04.7207', 'protocolo' => nil,
                      'compromisso' => { 'tipo' => 'pericia', 'quando' => '2027-01-12 09:00:00', 'formato' => 'presencial' } }
    )
  end

  it 'cartão = o processo com o compromisso mais próximo; sem compromisso, o primeiro' do
    described_class.consultando_advbox(conversa) { resultado(:ok, processos: [requerimento, audiencia, pericia]) }
    expect(ultimo.content_attributes.dig('processo', 'numero')).to eq('5004321-18.2025.4.04.7207')
    described_class.consultando_advbox(conversa) { resultado(:ok, processos: [requerimento]) }
    expect(ultimo.content_attributes['processo']).to eq('numero' => nil, 'protocolo' => '2026/118.204', 'compromisso' => nil)
  end

  it 'sem_processo, nao_identificado e varios_clientes: ok, sem cartão, com o texto de cada um' do
    { sem_processo: 'Consultou o ADVBOX · nenhum processo', nao_identificado: 'Consultou o ADVBOX · cliente não encontrado',
      varios_clientes: 'Consultou o ADVBOX · cliente não encontrado' }.each do |situacao, texto|
      described_class.consultando_advbox(conversa) { resultado(situacao) }
      expect([ultimo.content, ultimo.content_attributes['estado'], ultimo.content_attributes.key?('processo'),
              ultimo.content_attributes.key?('ver_andamentos')]).to eq([texto, 'ok', false, false])
    end
  end

  it 'advbox_fora e bloco que devolve nil: falhou, O ADVBOX não respondeu, sem cartão' do
    [resultado(:advbox_fora), nil].each do |r|
      described_class.consultando_advbox(conversa) { r }
      expect([ultimo.content, ultimo.content_attributes['estado'], ultimo.content_attributes.key?('processo')])
        .to eq(['O ADVBOX não respondeu', 'falhou', false])
    end
  end

  it 'rastro sem sender (o mensagem_superada? do job conta mensagem do Captain::Assistant)' do
    described_class.leu(conversa)
    described_class.consultando_advbox(conversa) { resultado(:ok, processos: [pericia]) }
    expect(conversa.messages.activity.pluck(:sender_type, :sender_id)).to all(eq([nil, nil]))
  end

  it 'processo sem número nem protocolo (fixture antiga) não quebra e não vira cartão vazio' do
    described_class.consultando_advbox(conversa) { resultado(:ok, processos: [{ assunto: 'X', fase: 'Justiça' }]) }
    expect([ultimo.content_attributes['estado'], ultimo.content_attributes.key?('processo')]).to eq(['ok', false])
  end

  it 'exceção no bloco: o evento vira falhou e a exceção sobe' do
    expect { described_class.consultando_advbox(conversa) { raise ArgumentError, 'x' } }.to raise_error(ArgumentError)
    expect(ultimo.content_attributes['estado']).to eq('falhou')
  end

  it 'nada de dado pessoal ou de saúde no evento' do
    r = resultado(:ok, processos: [pericia.merge(delicado: true, frase_delicada: 'Saiu uma decisão')],
                       cliente: { id: 1, primeiro_nome: 'Maria' }, painel_url: 'https://cliente.exemplo.test')
    described_class.consultando_advbox(conversa) { r }
    json = ultimo.attributes.slice('content', 'content_attributes').to_json
    expect(json).not_to include('Maria', 'exemplo.test', 'Auxílio-acidente', 'Justiça', 'Petição juntada', 'Aguardar', 'Saiu uma decisão')
  end

  it 'falha ao gravar o rastro não derruba a consulta' do
    allow(conversa.messages).to receive(:create!).and_raise(ActiveRecord::RecordInvalid)
    expect(described_class.consultando_advbox(conversa) { :valor }).to eq(:valor)
  end

  it 'falha ao trocar o evento: devolve o valor do bloco, nada sobe, warn no log', :aggregate_failures do
    allow(Rails.logger).to receive(:warn)
    allow(conversa.messages).to receive(:create!).and_wrap_original do |original, **args|
      original.call(**args).tap { |evento| allow(evento).to receive(:update!).and_raise(ActiveRecord::RecordInvalid) }
    end
    r = resultado(:ok, processos: [pericia])
    expect(described_class.consultando_advbox(conversa) { r }).to be(r)
    expect(Rails.logger).to have_received(:warn).with(/Ramon::RastroIa: ActiveRecord::RecordInvalid/)
    expect(ultimo.content_attributes['estado']).to eq('andamento')
  end

  it 'não mexe em waiting_since nem em first_reply_created_at' do
    conversa.update!(waiting_since: 5.minutes.ago.round, first_reply_created_at: nil)
    expect { described_class.leu(conversa) }.not_to(change { conversa.reload.attributes.slice('waiting_since', 'first_reply_created_at') })
  end
end
