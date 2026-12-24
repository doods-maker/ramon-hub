require 'rails_helper'

# Busca de FAQ do escritório: por texto, contando uso e respeitando a tese do lead. O resto é do spec do Chatwoot.
RSpec.describe Captain::Tools::FaqLookupTool, type: :model do
  let(:account) { create(:account) }
  let(:assistant) { create(:captain_assistant, account: account) }
  let(:tool) { described_class.new(assistant) }

  describe 'contador de uso (I-FQ6)' do
    let!(:faq) do
      create(:captain_assistant_response, assistant: assistant, question: 'Quanto custa o honorário?',
                                          answer: '30% dos atrasados + 3 parcelas do benefício', status: 'approved')
    end

    def buscar(source)
      with_modified_env(RAMON_FAQ_BUSCA: 'texto') do
        tool.perform(Struct.new(:state).new({ source: source }), query: 'honorário')
      end
    end

    it 'conta no atendimento de verdade e nao no Testar nem no caso de teste', :aggregate_failures do
      buscar(nil)
      buscar('playground')
      buscar('teste')

      expect(faq.reload.usos).to eq(1)
      expect(faq.usada_em).to be_present
      expect(faq.edited).to be(false)
    end

    it 'ainda devolve a FAQ quando o contador falha' do
      allow(Captain::AssistantResponse).to receive(:where).and_call_original
      allow(Captain::AssistantResponse).to receive(:where).with(id: [faq.id]).and_raise(ActiveRecord::StatementInvalid)

      expect(buscar(nil)).to include('Quanto custa o honorário?')
    end
  end

  describe 'tese do lead (ramon)' do
    let(:acidente) { create(:thesis, account: account) }
    let(:bpc) { create(:thesis, account: account) }
    let(:conversa) { create(:conversation, account: account) }

    before do
      create(:lead, account: account, thesis: acidente, conversation_id: conversa.id)
      { 'Prazo do acidente?' => { thesis_ids: [acidente.id] }, 'Prazo do BPC?' => { thesis_ids: [bpc.id] },
        'Prazo geral?' => { geral: true }, 'Prazo sem tese?' => {} }.each do |pergunta, tese|
        create(:captain_assistant_response, assistant: assistant, question: pergunta, answer: 'x', **tese)
      end
    end

    it 'acha só as FAQs da tese do lead, as Gerais e as sem tese' do
      resultado = with_modified_env(RAMON_FAQ_BUSCA: 'texto') do
        tool.perform(Struct.new(:state).new({ conversation: { id: conversa.id } }), query: 'prazo')
      end
      expect(resultado).to include('Prazo do acidente?', 'Prazo geral?', 'Prazo sem tese?')
      expect(resultado).not_to include('Prazo do BPC?')
    end
  end
end
