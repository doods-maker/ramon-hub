require 'rails_helper'

RSpec.describe Ramon::SugestaoDeEncerramento do
  let(:account) { create(:account) }
  let(:contato) { create(:contact, account: account, name: 'Maria da Silva') }
  let(:conversa) { create(:conversation, account: account, contact: contato, status: :open) }

  def ia_responde(json)
    allow(Ramon::LlmClient).to receive(:complete).and_return(Ramon::LlmClient::Result.new(content: json, input_tokens: 1, output_tokens: 1))
  end

  def mensagem(tipo, texto, quando = 2.days.ago)
    create(:message, account: account, conversation: conversa, inbox: conversa.inbox, message_type: tipo, content: texto, created_at: quando)
  end

  def lead_em(etapa, **dados)
    create(:lead, account: account, contact: contato, lead_stage: account.lead_stages.find_by!(etapa), **dados)
  end

  def notas = conversa.messages.where(private: true)

  before do
    ia_responde('{"encerrar": true, "motivo": "Dúvida respondida e cliente se despediu"}')
    mensagem(:incoming, 'Era só isso, obrigada! Aqui é a Maria')
    mensagem(:outgoing, 'Por nada, até mais!')
  end

  it 'deixa só uma nota interna com o motivo, sem encerrar nem mudar a ordem da lista', :aggregate_failures do
    antes = conversa.reload.last_activity_at

    expect(described_class.new(account).perform).to eq(1)

    expect(notas.sole.content).to include('Dúvida respondida e cliente se despediu')
    expect(conversa.reload).to be_open
    expect(conversa.last_activity_at).to eq(antes)
    expect(conversa.messages.outgoing.where(private: false).count).to eq(1)
  end

  it 'o nome do cliente não vai para a IA' do
    described_class.new(account).perform

    expect(Ramon::LlmClient).to have_received(:complete).with(hash_including(user: satisfy { |texto| texto.exclude?('Maria') }))
  end

  it 'não avalia de novo a mesma conversa; mensagem nova reabre a avaliação', :aggregate_failures do
    described_class.new(account).perform
    described_class.new(account).perform
    expect(Ramon::LlmClient).to have_received(:complete).once

    mensagem(:outgoing, 'Qualquer coisa, estamos aqui', 25.hours.ago)
    described_class.new(account).perform
    expect(Ramon::LlmClient).to have_received(:complete).twice
  end

  it 'a IA disse que não: sem nota' do
    ia_responde('{"encerrar": false, "motivo": "falta o laudo"}')

    expect(described_class.new(account).perform).to eq(0)
    expect(notas).to be_empty
  end

  it 'resposta que não é JSON: sem nota e sem erro' do
    ia_responde('acho que sim')

    expect(described_class.new(account).perform).to eq(0)
    expect(notas).to be_empty
  end

  it 'cliente escreveu enquanto a IA pensava: a sugestão não sai' do
    allow(Ramon::LlmClient).to receive(:complete) do
      mensagem(:incoming, 'Só mais uma coisa', 1.minute.ago)
      Ramon::LlmClient::Result.new(content: '{"encerrar": true, "motivo": "ok"}', input_tokens: 1, output_tokens: 1)
    end

    expect(described_class.new(account).perform).to eq(0)
    expect(notas).to be_empty
  end

  it 'erro numa conversa não derruba a rodada; provedor fora do ar, sim', :aggregate_failures do
    allow(Ramon::LlmClient).to receive(:complete).and_raise(StandardError, 'erro 400')
    expect(described_class.new(account).perform).to eq(0)

    mensagem(:outgoing, 'Até mais!', 25.hours.ago)
    allow(Ramon::LlmClient).to receive(:complete).and_raise(Ramon::LlmClient::TransientError, 'fora do ar')
    expect { described_class.new(account).perform }.to raise_error(Ramon::LlmClient::TransientError)
  end

  describe 'travas: nem pergunta à IA' do
    travas = {
      'cliente falou por último' => -> { mensagem(:incoming, 'E o meu processo?', 30.hours.ago) },
      'conversa mexida há menos de 24 horas' => -> { mensagem(:outgoing, 'Oi', 1.hour.ago) },
      'conversa já resolvida' => -> { conversa.update!(status: :resolved) },
      'lead ainda em andamento' => -> { lead_em({ label: 'fase-novo' }, conversation: conversa) },
      'contrato ganho que ainda não está apto' => -> { lead_em({ is_won: true }) },
      'reunião marcada, mesmo com o lead perdido' => lambda {
        create(:lead_task, account: account, lead: lead_em({ is_lost: true }), kind: 'meeting', due_at: 1.day.from_now)
      },
      'só o menu automático respondeu' => lambda {
        mensagem(:incoming, 'E o meu processo?', 31.hours.ago)
        conversa.messages.create!(account: account, inbox: conversa.inbox, message_type: :outgoing, content: 'Já te respondem',
                                  created_at: 30.hours.ago)
      },
      'a resposta não chegou ao cliente' => -> { conversa.messages.outgoing.last.update!(status: :failed) },
      'cliente mandou foto sem legenda' => lambda {
        create(:message, :with_attachment, account: account, conversation: conversa, inbox: conversa.inbox, content: nil, created_at: 3.days.ago)
        mensagem(:outgoing, 'Recebido!', 30.hours.ago)
      },
      'perícia marcada no Painel do Cliente' => lambda {
        contato.update!(phone_number: '+5548999990000')
        create(:portal_cliente, account: account, telefone: '(48) 99999-0000',
                                processos: [{ 'agenda' => [{ 'tipo' => 'pericia', 'quando' => 5.days.from_now.iso8601 }] }])
      },
      'caixa Equipe' => -> { conversa.inbox.update!(equipe: true) }
    }

    travas.each do |nome, preparar|
      it nome, :aggregate_failures do
        instance_exec(&preparar)

        expect(described_class.new(account).perform).to eq(0)
        expect(Ramon::LlmClient).not_to have_received(:complete)
        expect(notas).to be_empty
      end
    end
  end

  it 'lead perdido sem tarefa aberta pode receber a sugestão' do
    lead_em({ is_lost: true })

    expect(described_class.new(account).perform).to eq(1)
  end
end
