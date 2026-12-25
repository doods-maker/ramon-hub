require 'rails_helper'

RSpec.describe Ramon::VigiaDeConversas do
  let(:account) { create(:account, locale: 'pt_BR') }
  let(:contato) { create(:contact, account: account, name: 'Maria da Silva') }
  let(:conversa) { create(:conversation, account: account, contact: contato, status: :open) }

  def ia_responde(*avisos)
    json = { avisos: avisos.map { |tipo| { tipo: tipo, motivo: "motivo #{tipo}" } } }.to_json
    allow(Ramon::LlmClient).to receive(:complete).and_return(Ramon::LlmClient::Result.new(content: json, input_tokens: 1, output_tokens: 1))
  end

  def mensagem(tipo, texto, quando = 1.hour.ago)
    create(:message, account: account, conversation: conversa, inbox: conversa.inbox, message_type: tipo, content: texto, created_at: quando)
  end

  def notas = conversa.messages.where(private: true)
  def rodar = described_class.new(account).perform

  before do
    ia_responde('irritado')
    mensagem(:incoming, 'Aqui é a Maria, ninguém me responde')
  end

  it 'deixa uma nota interna com o motivo, sem falar com o cliente nem mexer na lista', :aggregate_failures do
    antes = conversa.reload.last_activity_at

    expect(rodar).to eq(1)

    expect(notas.sole.content).to include('Cliente irritado', 'motivo irritado')
    expect(conversa.reload.last_activity_at).to eq(antes)
    expect(conversa.messages.outgoing.where(private: false)).to be_empty
  end

  it 'o nome do cliente não vai para a IA' do
    rodar

    expect(Ramon::LlmClient).to have_received(:complete).with(hash_including(user: satisfy { |texto| texto.exclude?('Maria') }))
  end

  it 'a tabela de honorários vai junto; tese fora dela vai com a ordem de não citar valor' do
    create(:thesis, account: account, name: 'Tese da tabela', honorario_percentual: 30, honorario_na_tabela: true)
    create(:thesis, account: account, name: 'Tese de fora', honorario_percentual: 20, honorario_na_tabela: false)
    rodar

    expect(Ramon::LlmClient).to have_received(:complete)
      .with(hash_including(user: include('Tese da tabela: 30% dos atrasados', 'Tese de fora: tese fora da tabela')))
  end

  it 'não relê sem novidade; com mensagem nova relê, sem repetir o mesmo aviso', :aggregate_failures do
    2.times { rodar }
    expect(Ramon::LlmClient).to have_received(:complete).once

    ia_responde('irritado', 'desistir')
    mensagem(:incoming, 'Vou procurar outro advogado')
    expect(rodar).to eq(1)
    expect(notas.count).to eq(2)
    expect(notas.last.content).to include('Cliente falando em desistir')
    expect(notas.last.content).not_to include('Cliente irritado')
  end

  it 'retorno prometido só vale depois de 48 horas de silêncio do escritório, e a conversa parada é relida', :aggregate_failures do
    ia_responde('retorno')
    mensagem(:outgoing, 'Amanhã te dou um retorno')
    expect(rodar).to eq(0)

    travel_to(3.days.from_now) do
      ia_responde
      expect(rodar).to eq(0) # prazo combinado ainda aberto
    end
    travel_to(6.days.from_now) do
      ia_responde('retorno')
      expect(rodar).to eq(1)
      expect(notas.sole.content).to include('Retorno prometido e não dado')
    end
  end

  it 'tipo inventado, motivo vazio ou que não é texto, ou nada a apontar: sem nota', :aggregate_failures do
    ['{"avisos": [{"tipo": "outro", "motivo": "x"}, {"tipo": "irritado", "motivo": ""}, "solto"]}',
     '[{"tipo": "irritado", "motivo": {"a": 1}}]', '[]'].each do |resposta|
      allow(Ramon::LlmClient).to receive(:complete)
        .and_return(Ramon::LlmClient::Result.new(content: resposta, input_tokens: 1, output_tokens: 1))
      mensagem(:incoming, 'Oi')
      expect(rodar).to eq(0)
    end
    expect(notas).to be_empty
  end

  it 'chegou mensagem enquanto a IA lia: fica para a próxima rodada' do
    allow(Ramon::LlmClient).to receive(:complete) do
      mensagem(:incoming, 'Já resolveram, obrigada', 1.minute.ago)
      Ramon::LlmClient::Result.new(content: '{"avisos": [{"tipo": "irritado", "motivo": "x"}]}', input_tokens: 1, output_tokens: 1)
    end

    expect(rodar).to eq(0)
    expect(notas).to be_empty
  end

  it 'erro ou resposta que não é JSON: segue a rodada, mas a conversa não conta como lida', :aggregate_failures do
    allow(Ramon::LlmClient).to receive(:complete).and_raise(StandardError, 'erro 400')
    expect(rodar).to eq(0)
    allow(Ramon::LlmClient).to receive(:complete)
      .and_return(Ramon::LlmClient::Result.new(content: 'nada a apontar', input_tokens: 1, output_tokens: 1))
    expect(rodar).to eq(0)

    ia_responde('irritado')
    expect(rodar).to eq(1)
  end

  it 'passou do limite: lê as mais antigas primeiro e deixa a sobra para a próxima', :aggregate_failures do
    stub_const("#{described_class}::LIMITE", 1)
    outra = create(:conversation, account: account)
    create(:message, account: account, conversation: outra, inbox: outra.inbox, message_type: :incoming, content: 'Oi')
    conversa.update!(last_activity_at: 1.day.ago)
    outra.update!(last_activity_at: 1.hour.ago)

    rodar
    expect([notas.count, outra.messages.where(private: true).count]).to eq([1, 0])
    rodar
    expect(outra.messages.where(private: true).count).to eq(1)
  end

  it 'provedor fora do ar para a rodada' do
    allow(Ramon::LlmClient).to receive(:complete).and_raise(Ramon::LlmClient::TransientError, 'fora do ar')
    expect { rodar }.to raise_error(Ramon::LlmClient::TransientError)
  end

  it 'caixa Equipe, conversa sem mensagem do cliente e teto de gasto: nem pergunta à IA', :aggregate_failures do
    conversa.inbox.update!(equipe: true)
    expect(rodar).to eq(0)

    conversa.inbox.update!(equipe: false)
    allow(Ramon::IaGastoAlerta).to receive(:passou_do_teto?).and_return(true)
    expect(rodar).to eq(0)

    allow(Ramon::IaGastoAlerta).to receive(:passou_do_teto?).and_return(false)
    conversa.messages.incoming.destroy_all
    mensagem(:outgoing, 'Olá!')
    expect(rodar).to eq(0)
    expect(Ramon::LlmClient).not_to have_received(:complete)
  end
end
