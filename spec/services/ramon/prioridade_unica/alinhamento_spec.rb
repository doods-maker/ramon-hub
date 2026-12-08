require 'rails_helper'

RSpec.describe 'Ramon::PrioridadeUnica::Alinhamento' do
  # Lição do Zeitwerk no CI: buscar o módulo na hora acha o recarregado.
  def described_class = Ramon::PrioridadeUnica::Alinhamento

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
      expect(r).to eq(pesos_invalidos: [], leads: 2, conversas: 1, conflitos: 0, quadros: 0, filtros_descartados: 0, aplicado: false)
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

    it 'peso repetido: lista os dois nomes e não grava nada' do
      account.lead_priorities.find_by!(weight: 1).update_columns(weight: 2) # rubocop:disable Rails/SkipsModelValidations
      lead = create(:lead, account: account, conversation: conversa)
      com_legado(lead, 3)
      r = described_class.alinhar!(account, aplicar: true)
      expect(r[:pesos_invalidos]).to match_array(%w[Baixa Média])
      expect([r[:aplicado], lead.reload.priority, conversa.reload.priority]).to eq([false, nil, nil])
    end

    it 'erro no meio do aplicar desfaz o que os passos anteriores gravaram e sobe' do
      lead = create(:lead, account: account, conversation: conversa)
      com_legado(lead, 3)
      usuario = create(:user, account: account)
      usuario.update!(ui_settings: { 'ramon_lead_boards' => [{ 'id' => 1, 'filters' => { 'leadPriorityId' => '999999' } }] })
      # O 3º passo (quadros) falha ao logar o descarte, depois de os passos 1 e 2 terem gravado lead e conversa.
      allow(Rails.logger).to receive(:warn).and_raise(RuntimeError, 'falha no 3º passo')
      expect { described_class.alinhar!(account, aplicar: true) }.to raise_error(RuntimeError, 'falha no 3º passo')
      expect([lead.reload.priority, conversa.reload.priority]).to eq([nil, nil])
      expect(usuario.reload.ui_settings['ramon_lead_boards'].first['filters']).to eq('leadPriorityId' => '999999')
    end

    it 'rodar duas vezes: a segunda não muda nada' do
      lead = create(:lead, account: account, conversation: conversa)
      com_legado(lead, 3)
      described_class.alinhar!(account, aplicar: true)
      expect(described_class.alinhar!(account, aplicar: true).values_at(:leads, :conversas, :conflitos)).to eq([0, 0, 0])
    end
  end

  describe '.alinhar! — quadros salvos' do
    let(:account) { create(:account) }
    let(:usuario) { create(:user, account: account) }
    let(:alta_id) { account.lead_priorities.find_by!(weight: 3).id }

    def quadros_de(user) = user.reload.ui_settings['ramon_lead_boards']

    # Quantas vezes o bloco conferiu no banco se um id de lead_priorities existe (o exists? do destino do filtro). Pelo SQL,
    # e não espiando LeadPriority.unscoped: a associação account.lead_priorities também passa por ele.
    def consultas_de_existencia(&)
      sqls = []
      ActiveSupport::Notifications.subscribed(->(*, payload) { sqls << payload[:sql] }, 'sql.active_record', &)
      sqls.grep(/SELECT 1 AS one FROM "lead_priorities"/).size
    end

    it 'converte pelo peso e mantém os outros filtros, o resto do quadro e o resto dos ui_settings' do
      quadro = { 'id' => 1, 'name' => 'Quentes', 'color' => 'red', 'groupBy' => 'priority',
                 'filters' => { 'leadPriorityId' => alta_id.to_s, 'agentId' => 3, 'q' => 'ana' } }
      usuario.update!(ui_settings: { 'tema' => 'escuro', 'ramon_lead_boards' => [quadro] })
      r = described_class.alinhar!(account, aplicar: true)
      esperado = quadro.merge('filters' => { 'priority' => 'high', 'agentId' => 3, 'q' => 'ana' })
      expect(quadros_de(usuario)).to eq([esperado])
      expect([usuario.ui_settings['tema'], r[:quadros]]).to eq(['escuro', 1])
    end

    it 'aceita o id como número e converte também a chave legada ramon_lead_views' do
      usuario.update!(ui_settings: { 'ramon_lead_views' => [{ 'name' => 'Antiga', 'filters' => { 'leadPriorityId' => alta_id } }] })
      described_class.alinhar!(account, aplicar: true)
      expect(usuario.reload.ui_settings['ramon_lead_views'].first['filters']).to eq('priority' => 'high')
    end

    it 'id de prioridade que não existe mais: descarta só esse filtro e loga' do
      allow(Rails.logger).to receive(:warn)
      usuario.update!(ui_settings: { 'ramon_lead_boards' => [{ 'id' => 9, 'filters' => { 'leadPriorityId' => '999999', 'source' => 'lp-meta' } }] })
      r = nil
      expect(consultas_de_existencia { r = described_class.alinhar!(account, aplicar: true) }).to eq(1)
      expect([quadros_de(usuario).first['filters'], r[:filtros_descartados]]).to eq([{ 'source' => 'lp-meta' }, 1])
      expect(Rails.logger).to have_received(:warn).with(/quadro 9/)
    end

    it 'quadro sem id: o log aponta "legado" com a posição' do
      allow(Rails.logger).to receive(:warn)
      usuario.update!(ui_settings: { 'ramon_lead_boards' => [{ 'filters' => { 'leadPriorityId' => '999999' } }] })
      described_class.alinhar!(account, aplicar: true)
      expect(Rails.logger).to have_received(:warn).with(/quadro legado 0/)
    end

    it 'leadPriorityId que não é texto nem número: descarta com log, sem consultar o banco' do
      allow(Rails.logger).to receive(:warn)
      usuario.update!(ui_settings: { 'ramon_lead_boards' => [{ 'id' => 4, 'filters' => { 'leadPriorityId' => { 'x' => 1 }, 'q' => 'ana' } }] })
      r = nil
      expect(consultas_de_existencia { r = described_class.alinhar!(account, aplicar: true) }).to eq(0)
      expect([quadros_de(usuario).first['filters'], r[:filtros_descartados]]).to eq([{ 'q' => 'ana' }, 1])
      expect(Rails.logger).to have_received(:warn).with(/quadro 4/)
    end

    it 'id da lista de OUTRA conta fica intocado: nem converte nem descarta (o rake daquela conta converte)' do
      id_outra = create(:account).lead_priorities.find_by!(weight: 3).id
      usuario.update!(ui_settings: { 'ramon_lead_boards' => [{ 'id' => 1, 'filters' => { 'leadPriorityId' => id_outra } }] })
      r = described_class.alinhar!(account, aplicar: true)
      expect([quadros_de(usuario).first['filters'], r.values_at(:quadros, :filtros_descartados)])
        .to eq([{ 'leadPriorityId' => id_outra }, [0, 0]])
    end

    it 'leadPriorityId nulo só perde a chave velha, sem contar' do
      usuario.update!(ui_settings: { 'ramon_lead_boards' => [{ 'id' => 2, 'filters' => { 'leadPriorityId' => nil, 'q' => '' } }] })
      r = described_class.alinhar!(account, aplicar: true)
      expect([quadros_de(usuario).first['filters'], r[:quadros]]).to eq([{ 'q' => '' }, 0])
    end

    it 'em ensaio conta e não grava' do
      usuario.update!(ui_settings: { 'ramon_lead_boards' => [{ 'id' => 1, 'filters' => { 'leadPriorityId' => alta_id } }] })
      r = described_class.alinhar!(account)
      expect([r[:quadros], quadros_de(usuario).first['filters']]).to eq([1, { 'leadPriorityId' => alta_id }])
    end

    it 'peso inválido na lista: não converte nenhum quadro' do
      account.lead_priorities.find_by!(weight: 1).update_columns(weight: 7) # rubocop:disable Rails/SkipsModelValidations
      usuario.update!(ui_settings: { 'ramon_lead_boards' => [{ 'id' => 1, 'filters' => { 'leadPriorityId' => alta_id } }] })
      r = described_class.alinhar!(account, aplicar: true)
      expect([r[:quadros], quadros_de(usuario).first['filters']]).to eq([0, { 'leadPriorityId' => alta_id }])
    end

    it 'rodar duas vezes: a segunda não converte nada' do
      usuario.update!(ui_settings: { 'ramon_lead_boards' => [{ 'id' => 1, 'filters' => { 'leadPriorityId' => alta_id } }] })
      described_class.alinhar!(account, aplicar: true)
      expect(described_class.alinhar!(account, aplicar: true).values_at(:quadros, :filtros_descartados)).to eq([0, 0])
    end

    it 'usuário que não é da conta não é tocado' do
      fora = create(:user)
      fora.update!(ui_settings: { 'ramon_lead_boards' => [{ 'id' => 1, 'filters' => { 'leadPriorityId' => alta_id } }] })
      described_class.alinhar!(account, aplicar: true)
      expect(quadros_de(fora).first['filters']).to eq('leadPriorityId' => alta_id)
    end
  end
end
