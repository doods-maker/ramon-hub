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

  describe 'IA de andamento' do
    def mensagem_de_pessoa(attrs = {})
      create(:message, { account: account, inbox: inbox, conversation: conversation, message_type: :outgoing,
                         private: false, content: 'Oi, aqui é do escritório' }.merge(attrs))
    end

    def com_ia_ligada
      described_class.processar(incoming('oi'))
      described_class.processar(incoming('Meu processo', { interactive_reply_id: 'meu_processo' }))
      conversation.reload
    end

    context 'with the assistant', if: ChatwootApp.enterprise? do
      let!(:assistente) { create(:captain_assistant, account: account, name: 'Andamento do escritório') }

      it 'Meu processo: pending, etiqueta, agenda a IA e nada de confirmação' do
        described_class.processar(incoming('oi'))
        msg = incoming('Meu processo', { interactive_reply_id: 'meu_processo' })
        expect { expect(described_class.processar(msg)).to eq(:meu_processo) }
          .to have_enqueued_job(Captain::Conversation::ResponseBuilderJob).with(conversation, assistente, msg.id)
        conversation.reload
        expect(conversation).to be_pending
        expect(conversation.label_list).to include('andamento-ia')
        expect(conversation.additional_attributes['ramon_escritorio']).to eq('meu_processo')
        expect(outgoing_texts).not_to include(described_class::CONFIRMACAO_RECEPCAO)
      end

      it 'a IA só é agendada depois do commit: a conversa já está pending quando o job entra na fila' do
        described_class.processar(incoming('oi'))
        status_no_enqueue = nil
        allow(Captain::Conversation::ResponseBuilderJob).to receive(:set).and_wrap_original do |original, *args|
          status_no_enqueue = Conversation.find(conversation.id).status
          original.call(*args)
        end
        described_class.processar(incoming('2'))
        expect(status_no_enqueue).to eq('pending')
      end

      it 'rajada: duas mensagens depois do menu, a IA responde à última' do
        described_class.processar(incoming('oi'))
        primeira = incoming('quero saber da minha perícia')
        segunda = incoming('e do meu benefício')
        expect { described_class.processar(primeira) }
          .to have_enqueued_job(Captain::Conversation::ResponseBuilderJob).with(conversation, assistente, segunda.id)
      end

      it 'texto livre vai para a IA' do
        described_class.processar(incoming('oi'))
        msg = incoming('quero saber da minha perícia')
        expect { expect(described_class.processar(msg)).to eq(:meu_processo) }
          .to have_enqueued_job(Captain::Conversation::ResponseBuilderJob).with(conversation, assistente, msg.id)
        expect(conversation.reload.additional_attributes['ramon_escritorio']).to eq('meu_processo')
      end

      it 'áudio sem texto vai para a IA com a espera do anexo' do
        described_class.processar(incoming('oi'))
        msg = incoming(nil)
        msg.attachments.create!(account_id: account.id, file_type: :audio, file: fixture_file_upload('public/audio/widget/ding.mp3'))
        freeze_time do
          described_class.processar(msg)
          job = ActiveJob::Base.queue_adapter.enqueued_jobs.find { |j| j[:job] == Captain::Conversation::ResponseBuilderJob }
          expect(job[:at].to_f).to be_within(1).of(described_class::ATRASO_ANEXO.from_now.to_f)
        end
        expect(conversation.reload.additional_attributes['ramon_escritorio']).to eq('meu_processo')
      end

      it 'Recepção continua como no PR 1, sem IA' do
        described_class.processar(incoming('oi'))
        expect { described_class.processar(incoming('1')) }.not_to have_enqueued_job(Captain::Conversation::ResponseBuilderJob)
        expect(conversation.reload.additional_attributes['ramon_escritorio']).to eq('recepcao')
        expect(conversation.messages.outgoing.last.content).to eq(described_class::CONFIRMACAO_RECEPCAO)
      end
    end

    context 'without the assistant' do
      it 'Meu processo e texto livre seguem o PR 1' do
        described_class.processar(incoming('oi'))
        expect(described_class.processar(incoming('2'))).to eq(:meu_processo)
        expect(conversation.reload).not_to be_pending
        expect(conversation.messages.outgoing.last.content).to eq(described_class::CONFIRMACAO_RECEPCAO)
      end
    end

    context 'without the assistant, an agent reply' do
      it 'mantém estado e etiqueta como no PR 1' do
        com_ia_ligada
        described_class.processar(mensagem_de_pessoa(sender: create(:user, account: account)))
        conversation.reload
        expect(conversation.additional_attributes['ramon_escritorio']).to eq('meu_processo')
        expect(conversation.label_list).to include('andamento-ia')
      end
    end

    context 'when pessoa, atribuição ou handoff desligam a IA', if: ChatwootApp.enterprise? do
      before { create(:captain_assistant, account: account, name: 'Andamento do escritório') }

      it 'pessoa escreve na conversa de andamento: recepcao, sem etiqueta, open' do
        com_ia_ligada
        conversation.update!(status: :pending)
        msg = mensagem_de_pessoa(sender: create(:user, account: account))
        expect(described_class.processar(msg)).to be_nil
        conversation.reload
        expect(conversation.additional_attributes['ramon_escritorio']).to eq('recepcao')
        expect(conversation.label_list).not_to include('andamento-ia')
        expect(conversation).to be_open
      end

      it 'a mensagem seguinte do cliente não liga a IA de novo' do
        com_ia_ligada
        conversation.update!(status: :pending)
        described_class.processar(mensagem_de_pessoa(sender: create(:user, account: account)))
        expect { expect(described_class.processar(incoming('e aí?'))).to be_nil }.not_to(change { conversation.reload.status })
        expect(described_class.andamento?(conversation.reload)).to be(false)
      end

      it 'eco do app do WhatsApp também desliga' do
        com_ia_ligada
        described_class.processar(mensagem_de_pessoa(content_attributes: { external_echo: true }))
        expect(conversation.reload.additional_attributes['ramon_escritorio']).to eq('recepcao')
      end

      it 'mensagem da IA não desliga' do
        com_ia_ligada
        da_ia = mensagem_de_pessoa(content: 'Seu processo está em análise', sender: create(:captain_assistant, account: account))
        described_class.processar(da_ia)
        expect(conversation.reload.additional_attributes['ramon_escritorio']).to eq('meu_processo')
      end

      it 'nota privada não desliga' do
        com_ia_ligada
        described_class.processar(mensagem_de_pessoa(sender: create(:user, account: account), private: true))
        expect(conversation.reload.additional_attributes['ramon_escritorio']).to eq('meu_processo')
      end

      it 'handoff da IA desliga (para_recepcao)' do
        com_ia_ligada
        conversation.update!(status: :pending)
        expect(described_class.para_recepcao(conversation)).to be(true)
        conversation.reload
        expect(conversation.additional_attributes['ramon_escritorio']).to eq('recepcao')
        expect(conversation.label_list).not_to include('andamento-ia')
        expect(conversation).to be_open
      end

      it 'atribuir a conversa desliga: recepcao, sem etiqueta, open' do
        com_ia_ligada
        conversation.update!(status: :pending, assignee: create(:user, account: account, role: :agent))
        expect(described_class.para_recepcao(conversation)).to be(true)
        conversation.reload
        expect(conversation.additional_attributes['ramon_escritorio']).to eq('recepcao')
        expect(conversation.label_list).not_to include('andamento-ia')
        expect(conversation).to be_open
      end

      it 'para_recepcao fora de meu_processo não faz nada' do
        described_class.processar(incoming('oi'))
        expect(described_class.para_recepcao(conversation)).to be(false)
        expect(conversation.reload.additional_attributes['ramon_escritorio']).to eq('menu')
      end
    end
  end

  describe '.passagem_obrigatoria? (fase delicada sempre vai à Recepção — smoke 03/12, conversa #62)' do
    let(:andamento) { Struct.new(:name).new(described_class::NOME_ASSISTENTE) }
    let(:resposta) do
      "Oi, Volnei! Sou o assistente virtual do Ramon Antonio Advogados.\n\n" \
        'Aposentadoria por tempo de contribuição: saiu uma decisão no seu processo, e a advogada vai te explicar.'
    end

    it 'reconhece a frase da fase delicada na resposta da IA de andamento', :aggregate_failures do
      expect(described_class.passagem_obrigatoria?(andamento, resposta)).to be(true)
      expect(described_class.passagem_obrigatoria?(andamento, resposta.sub('decisão no seu', 'decisão  no seu'))).to be(true)
      contato = 'Aposentadoria: a nossa equipe vai entrar em contato com você para conversar sobre o seu caso.'
      expect(described_class.passagem_obrigatoria?(andamento, contato)).to be(true)
    end

    it 'não força nada sem a frase, em outro assistente ou sem resposta', :aggregate_failures do
      expect(described_class.passagem_obrigatoria?(andamento, 'Auxílio-acidente: seu caso está na Justiça.')).to be(false)
      expect(described_class.passagem_obrigatoria?(Struct.new(:name).new('Atendimento'), resposta)).to be(false)
      expect(described_class.passagem_obrigatoria?(andamento, nil)).to be(false)
    end
  end

  describe '.texto_do_handoff' do
    let(:andamento) { Struct.new(:name).new(described_class::NOME_ASSISTENTE) }
    let(:outro) { Struct.new(:name).new('Atendimento') }
    let(:padrao) { 'Vou te passar para a nossa Recepção.' }

    it 'junta o texto da IA de andamento e a passagem numa mensagem só' do
      expect(described_class.texto_do_handoff(andamento, 'Saiu uma decisão.', padrao)).to eq("Saiu uma decisão.\n\n#{padrao}")
    end

    it 'usa só a passagem sem texto ou com o token legado de erro', :aggregate_failures do
      expect(described_class.texto_do_handoff(andamento, '', padrao)).to eq(padrao)
      expect(described_class.texto_do_handoff(andamento, nil, padrao)).to eq(padrao)
      expect(described_class.texto_do_handoff(andamento, 'conversation_handoff', padrao)).to eq(padrao)
    end

    it 'não repete a passagem quando a IA já escreveu a frase fixa (smoke 02/12, conversa #45)', :aggregate_failures do
      expect(described_class.texto_do_handoff(andamento, padrao, padrao)).to eq(padrao)
      expect(described_class.texto_do_handoff(andamento, "Sobre valores, não tenho essa informação por aqui. #{padrao}", padrao))
        .to eq("Sobre valores, não tenho essa informação por aqui.\n\n#{padrao}")
      parecida = "Saiu uma decisão.\n\nvou te passar  para a nossa\nRecepção"
      expect(described_class.texto_do_handoff(andamento, "#{parecida} #{padrao}", padrao)).to eq("Saiu uma decisão.\n\n#{padrao}")
    end

    it 'não muda a mensagem de outro assistente' do
      expect(described_class.texto_do_handoff(outro, 'Let me connect you', padrao)).to eq(padrao)
    end
  end
end
