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

  def outgoing_texts
    conversation.messages.where(message_type: %i[outgoing template]).pluck(:content)
  end

  def fora_do_horario
    inbox.update!(working_hours_enabled: true, out_of_office_message: 'Fora do horário')
    inbox.working_hours.today.update!(closed_all_day: true)
  end

  it 'manda o menu na primeira mensagem' do
    expect(described_class.processar(incoming('oi'))).to eq(:menu)
    expect(menus.count).to eq(1)
    expect(menus.last.content).to eq(described_class::MENU)
    expect(menus.last.content_attributes['items'].pluck('value')).to eq(%w[recepcao meu_processo])
    expect(menus.last.content_attributes['items'].pluck('title')).to eq(['Recepção', 'Meu processo'])
  end

  it 'rajada: a segunda mensagem do cliente, criada antes do menu, não é a escolha' do
    primeira = incoming('oi')
    segunda = incoming('bom dia')
    expect(described_class.processar(primeira)).to eq(:menu)
    expect(described_class.processar(segunda)).to be_nil
    expect(menus.count).to eq(1)
    expect(conversation.reload.additional_attributes['ramon_escritorio']).to eq('menu')
    expect(outgoing_texts).not_to include(described_class::CONFIRMACAO_RECEPCAO)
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
    fora_do_horario
    described_class.processar(incoming('oi'))
    described_class.processar(incoming('1'))
    # a ausência é message_type template; depende de a nativa (HookExecutionService) estar calada nas caixas com portaria
    expect(outgoing_texts.count('Fora do horário')).to eq(1)
    expect(outgoing_texts).not_to include(described_class::CONFIRMACAO_RECEPCAO)
  end

  it 'Meu processo fora do horário também manda a ausência, não a confirmação' do
    fora_do_horario
    described_class.processar(incoming('oi'))
    expect(described_class.processar(incoming('2'))).to eq(:meu_processo)
    expect(conversation.reload.label_list).to include('andamento-ia')
    expect(outgoing_texts.count('Fora do horário')).to eq(1)
    expect(outgoing_texts).not_to include(described_class::CONFIRMACAO_RECEPCAO)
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

  it 'depois de resolver, o menu volta mesmo que uma pessoa tenha escrito antes' do
    described_class.processar(incoming('oi'))
    create(:message, account: account, inbox: inbox, conversation: conversation, message_type: :outgoing,
                     sender: create(:user, account: account), private: false, content: 'Olá, tudo bem?')
    expect(described_class.processar(incoming('2'))).to be_nil
    described_class.reiniciar(conversation)
    expect(described_class.processar(incoming('oi de novo'))).to eq(:menu)
    expect(menus.count).to eq(2)
  end

  it 'não manda menu se uma pessoa escreveu antes do cliente (contato ativo)' do
    create(:message, account: account, inbox: inbox, conversation: conversation, message_type: :outgoing,
                     sender: create(:user, account: account), private: false, content: 'Olá, aqui é do escritório')
    msg = incoming('oi')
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

  it 'reiniciar grava o corte no último id da conversa' do
    ultima = incoming('oi')
    described_class.reiniciar(conversation)
    expect(conversation.reload.additional_attributes['ramon_escritorio_corte']).to eq(ultima.id)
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
    atributos = conversation.reload.additional_attributes
    expect(atributos).to include('outra' => 1)
    expect(atributos).not_to include('ramon_escritorio', 'ramon_escritorio_menu_id')
  end
end
