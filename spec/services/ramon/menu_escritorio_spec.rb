require 'rails_helper'

RSpec.describe Ramon::MenuEscritorio do
  let(:account) { create(:account) }
  let(:inbox) { create(:inbox, account: account, portaria_enabled: true) }
  let(:conversation) { create(:conversation, account: account, inbox: inbox) }

  def incoming(content, attrs = {})
    create(:message, account: account, inbox: inbox, conversation: conversation, message_type: :incoming,
                     content: content, content_attributes: attrs)
  end

  def menus
    conversation.messages.outgoing.where(content_type: 'input_select')
  end

  it 'manda o menu na primeira mensagem' do
    expect(described_class.processar(incoming('oi'))).to eq(:menu)
    expect(menus.count).to eq(1)
    expect(menus.last.content).to eq(described_class::MENU)
    expect(menus.last.content_attributes['items'].pluck('value')).to eq(%w[recepcao meu_processo])
    expect(menus.last.content_attributes['items'].pluck('title')).to eq(['Recepção', 'Meu processo'])
  end

  it 'não repete o menu (duas mensagens antes de escolher)' do
    described_class.processar(incoming('oi'))
    described_class.processar(incoming('bom dia')) # texto livre = escolha (vai à Recepção no PR 1)
    expect(menus.count).to eq(1)
  end

  it 'Meu processo pelo id do botão: etiqueta, estado e confirmação' do
    described_class.processar(incoming('oi'))
    expect(described_class.processar(incoming('Meu processo', { interactive_reply_id: 'meu_processo' }))).to eq(:meu_processo)
    expect(conversation.reload.label_list).to include('andamento-ia')
    expect(conversation.additional_attributes['ramon_escritorio']).to eq('meu_processo')
    expect(conversation.messages.outgoing.last.content).to eq(described_class::CONFIRMACAO_RECEPCAO)
  end

  it 'vale o id quando o título veio diferente' do
    described_class.processar(incoming('oi'))
    expect(described_class.processar(incoming('Outro título', { interactive_reply_id: 'recepcao' }))).to eq(:recepcao)
  end

  {
    '2' => :meu_processo,
    'meu processo' => :meu_processo,
    ' Meu Processo ' => :meu_processo,
    'Recepcao' => :recepcao,
    'Recepção' => :recepcao,
    '1' => :recepcao,
    'quero falar de outra coisa' => :recepcao
  }.each do |texto, esperado|
    it "casa o texto digitado #{texto.inspect} com #{esperado}" do
      described_class.processar(incoming('oi'))
      expect(described_class.processar(incoming(texto))).to eq(esperado)
    end
  end

  it 'Recepção dentro do horário manda a confirmação' do
    described_class.processar(incoming('oi'))
    described_class.processar(incoming('1'))
    expect(conversation.messages.outgoing.last.content).to eq(described_class::CONFIRMACAO_RECEPCAO)
    expect(conversation.reload.assignee).to be_nil
  end

  it 'Recepção fora do horário manda a ausência da caixa, não a confirmação' do
    inbox.update!(working_hours_enabled: true, out_of_office_message: 'Fora do horário')
    inbox.working_hours.today.update!(closed_all_day: true)
    described_class.processar(incoming('oi'))
    described_class.processar(incoming('1'))
    textos = conversation.messages.outgoing.pluck(:content)
    # depende de a ausência nativa (HookExecutionService) estar silenciada nas caixas com portaria (Task 2)
    expect(textos.count('Fora do horário')).to eq(1)
    expect(textos).not_to include(described_class::CONFIRMACAO_RECEPCAO)
  end

  it 'só áudio/anexo depois do menu vai à Recepção' do
    described_class.processar(incoming('oi'))
    expect(described_class.processar(incoming(nil))).to eq(:recepcao)
  end

  it 'não age com responsável' do
    conversation.update!(assignee: create(:user, account: account, role: :agent))
    expect(described_class.processar(incoming('oi'))).to be_nil
    expect(menus.count).to eq(0)
  end

  it 'não age depois que uma pessoa escreveu' do
    described_class.processar(incoming('oi'))
    create(:message, account: account, inbox: inbox, conversation: conversation, message_type: :outgoing,
                     sender: create(:user, account: account), private: false, content: 'Olá, tudo bem?')
    msg = incoming('2')
    expect { expect(described_class.processar(msg)).to be_nil }.not_to(change { conversation.messages.count })
  end

  it 'não age depois de resposta pelo app WhatsApp Business (eco, sem sender)' do
    create(:message, account: account, inbox: inbox, conversation: conversation, message_type: :outgoing,
                     private: false, content: 'Oi, aqui é do escritório', content_attributes: { external_echo: true })
    msg = incoming('2')
    expect { expect(described_class.processar(msg)).to be_nil }.not_to(change { conversation.messages.count })
  end

  it 'não age em caixa sem portaria' do
    inbox.update!(portaria_enabled: false)
    expect(described_class.processar(incoming('oi'))).to be_nil
    expect(menus.count).to eq(0)
  end

  it 'não age em mensagem que não é do cliente' do
    outgoing = create(:message, account: account, inbox: inbox, conversation: conversation, message_type: :outgoing, content: 'olá')
    expect(described_class.processar(outgoing)).to be_nil
  end

  it 'não age depois de escolhido' do
    described_class.processar(incoming('oi'))
    described_class.processar(incoming('1'))
    expect(described_class.processar(incoming('2'))).to be_nil
  end

  it 'reiniciar faz o menu voltar' do
    described_class.processar(incoming('oi'))
    described_class.processar(incoming('1'))
    described_class.reiniciar(conversation)
    expect(described_class.processar(incoming('oi'))).to eq(:menu)
  end

  it 'reiniciar não pisa nas outras chaves' do
    conversation.update!(additional_attributes: { 'outra' => 1 })
    described_class.processar(incoming('oi'))
    described_class.reiniciar(conversation)
    expect(conversation.reload.additional_attributes).to eq({ 'outra' => 1 })
  end
end
