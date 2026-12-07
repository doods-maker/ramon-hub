require 'rails_helper'

RSpec.describe 'Ramon::PrioridadeUnica' do
  # Lição do Zeitwerk no CI: buscar o módulo na hora acha o recarregado.
  def described_class = Ramon::PrioridadeUnica

  describe '.alinhar!' do
    # A conta já vem semeada com Alta 3, Média 2, Baixa 1 (Leads::SeedDefaultConfigService). Os valores de hoje entram por
    # update_columns, como estão no banco.
    let(:account) { create(:account) }
    let(:legada) { ->(peso) { account.lead_priorities.find_by!(weight: peso).id } }
    let(:conversa) { create(:conversation, account: account) }

    def com_legado(lead, peso) = lead.update_columns(lead_priority_id: legada.call(peso)) # rubocop:disable Rails/SkipsModelValidations

    it 'em ensaio só conta e não grava nada' do
      lead = create(:lead, account: account)
      com_legado(lead, 3)
      r = described_class.alinhar!(account)
      expect([r[:leads], r[:aplicado], lead.reload.priority]).to eq([1, false, nil])
    end

    it 'conferência com o retrato da conta de hoje: 2 leads e 1 conversa, sem conflito' do
      alta = create(:lead, account: account, conversation: conversa)
      com_legado(alta, 3)
      outra = create(:conversation, account: account)
      herdeiro = create(:lead, account: account, conversation: outra)
      outra.update_columns(priority: 3) # rubocop:disable Rails/SkipsModelValidations
      create(:lead, account: account)
      create(:conversation, account: account)
      r = described_class.alinhar!(account)
      expect(r).to eq(pesos_invalidos: [], leads: 2, conversas: 1, conflitos: 0, aplicado: false)
      expect([alta.reload.priority, herdeiro.reload.priority, conversa.reload.priority]).to eq([nil, nil, nil])
    end

    it 'lead recebe o valor antigo pelo peso (Alta → high)' do
      lead = create(:lead, account: account)
      com_legado(lead, 3)
      described_class.alinhar!(account, aplicar: true)
      expect(lead.reload.priority).to eq('high')
    end

    it 'lead com prioridade vence a conversa divergente (regra de conflito)' do
      lead = create(:lead, account: account, conversation: conversa)
      com_legado(lead, 3)
      conversa.update_columns(priority: 0) # rubocop:disable Rails/SkipsModelValidations
      r = described_class.alinhar!(account, aplicar: true)
      expect([conversa.reload.priority, r[:conflitos], r[:conversas]]).to eq(['high', 1, 1])
    end

    it 'lead sem prioridade (nem antiga) herda a da conversa' do
      lead = create(:lead, account: account, conversation: conversa)
      conversa.update_columns(priority: 3) # rubocop:disable Rails/SkipsModelValidations
      described_class.alinhar!(account, aplicar: true)
      expect(lead.reload.priority).to eq('urgent')
    end

    it 'prioridade gravada na janela depois do deploy vence a antiga' do
      lead = create(:lead, account: account, conversation: conversa)
      com_legado(lead, 3)
      lead.update_columns(priority: 0) # rubocop:disable Rails/SkipsModelValidations
      described_class.alinhar!(account, aplicar: true)
      expect([lead.reload.priority, conversa.reload.priority]).to eq(%w[low low])
    end

    it 'conversa com dois leads que discordam: vence o atualizado por último e o outro acompanha' do
      velho, novo = create_list(:lead, 2, account: account, conversation: conversa)
      velho.update_columns(lead_priority_id: legada.call(1), updated_at: 2.days.ago) # rubocop:disable Rails/SkipsModelValidations
      novo.update_columns(lead_priority_id: legada.call(3), updated_at: 1.hour.ago) # rubocop:disable Rails/SkipsModelValidations
      described_class.alinhar!(account, aplicar: true)
      expect([conversa.reload.priority, velho.reload.priority]).to eq(%w[high high])
    end

    it 'não grava histórico nem mensagem na conversa' do
      lead = create(:lead, account: account, conversation: conversa)
      com_legado(lead, 2)
      expect { described_class.alinhar!(account, aplicar: true) }
        .not_to(change { [LeadActivity.where(kind: 'priority_changed').count, conversa.messages.count] })
    end

    it 'peso fora de 1 a 4 ou repetido: lista o nome e não aplica nada' do
      account.lead_priorities.find_by!(weight: 1).update_columns(weight: 7) # rubocop:disable Rails/SkipsModelValidations
      lead = create(:lead, account: account)
      com_legado(lead, 3)
      r = described_class.alinhar!(account, aplicar: true)
      expect([r[:pesos_invalidos], r[:aplicado], lead.reload.priority]).to eq([['Baixa'], false, nil])
    end

    it 'rodar duas vezes: a segunda não muda nada' do
      lead = create(:lead, account: account, conversation: conversa)
      com_legado(lead, 3)
      described_class.alinhar!(account, aplicar: true)
      expect(described_class.alinhar!(account, aplicar: true).values_at(:leads, :conversas, :conflitos)).to eq([0, 0, 0])
    end
  end
end
