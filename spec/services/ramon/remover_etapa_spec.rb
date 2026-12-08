require 'rails_helper'

RSpec.describe Ramon::RemoverEtapa do
  # A conta seeda o funil no after_create (Leads::SeedDefaultConfigService): Negociação já existe e não é quiz.
  let(:account) { create(:account) }
  let(:etapa) { account.lead_stages.find_by!(name: 'Negociação') }
  let(:destino) { account.lead_stages.create!(name: 'Destino', position: 51) }
  let(:nota) { ['nota_privada', { 'texto' => 'oi' }] }

  def fluxo_com(gatilho, *passos, **attrs)
    fluxo_publicado(account, grafo_linear(gatilho, *passos), **attrs)
  end

  describe '.fluxos_que_usam' do
    it 'acha o passo mover_etapa pelo etapa_id' do
      fluxo_com({ 'tipo' => 'manual' }, ['mover_etapa', { 'etapa_id' => etapa.id }], nome: 'Mover')
      expect(described_class.fluxos_que_usam(etapa)).to eq(['Mover'])
    end

    it 'acha o gatilho de mudança de etapa pelos filtros de/para', :aggregate_failures do
      fluxo_com({ 'tipo' => 'lead_mudou_etapa', 'para_etapa_ids' => [etapa.id.to_s] }, nota, nome: 'Para')
      fluxo_com({ 'tipo' => 'lead_mudou_etapa', 'de_etapa_ids' => [etapa.id] }, nota, nome: 'De')
      expect(described_class.fluxos_que_usam(etapa)).to eq(%w[De Para])
    end

    it 'acha o gatilho relógio pelo filtro de etapas' do
      fluxo_com({ 'tipo' => 'relogio', 'hora' => '09:00', 'etapa_ids' => [etapa.id] }, nota, nome: 'Relógio')
      expect(described_class.fluxos_que_usam(etapa)).to eq(['Relógio'])
    end

    it 'acha a condição Se que compara o nome da etapa (sem acento e sem caixa)' do
      se = ['se', { 'condicoes' => [{ 'campo' => 'etapa', 'operador' => 'igual', 'valor' => 'negociacao' }] }]
      fluxo_com({ 'tipo' => 'manual' }, se, ['parar', {}], nome: 'Se')
      expect(described_class.fluxos_que_usam(etapa)).to eq(['Se'])
    end

    it 'acha a Escolha por etapa com o nome num dos casos' do
      casos = [{ 'chave' => 'a', 'rotulo' => 'A', 'valores' => ['Outra'] },
               { 'chave' => 'b', 'rotulo' => 'B', 'valores' => ['Negociação'] }]
      fluxo_com({ 'tipo' => 'manual' }, ['escolha', { 'campo' => 'etapa', 'casos' => casos }], ['parar', {}], nome: 'Escolha')
      expect(described_class.fluxos_que_usam(etapa)).to eq(['Escolha'])
    end

    it 'não conta fluxo inativo, do sistema ou só com a etapa no rascunho', :aggregate_failures do
      mover = ['mover_etapa', { 'etapa_id' => etapa.id }]
      fluxo_com({ 'tipo' => 'manual' }, mover, nome: 'Inativo', ativo: false)
      fluxo_com({ 'tipo' => 'manual' }, mover, nome: 'Sistema', origem: 'sistema')
      rascunho = fluxo_com({ 'tipo' => 'manual' }, nota, nome: 'Rascunho')
      rascunho.update!(rascunho: grafo_linear({ 'tipo' => 'manual' }, mover))
      Fluxo.create!(account: account, nome: 'Nunca publicado', ativo: true, rascunho: grafo_linear({ 'tipo' => 'manual' }, mover))

      expect(described_class.fluxos_que_usam(etapa)).to eq([])
    end

    it 'devolve os nomes em ordem alfabética sem repetir' do
      mover = ['mover_etapa', { 'etapa_id' => etapa.id }]
      %w[Zeta Álvaro Zeta].each { |nome| fluxo_com({ 'tipo' => 'manual' }, mover, nome: nome) }
      expect(described_class.fluxos_que_usam(etapa)).to eq(%w[Álvaro Zeta])
    end
  end

  describe '.usa?' do
    it 'cobre condições por etapa_id e ignora outros campos', :aggregate_failures do
      por_id = grafo_linear({ 'tipo' => 'manual' }, ['se', { 'condicoes' => [{ 'campo' => 'etapa_id', 'valor' => '7' }] }])
      outro = grafo_linear({ 'tipo' => 'manual' }, ['se', { 'condicoes' => [{ 'campo' => 'tese', 'valor' => 'Negociação' }] }])

      expect(described_class.usa?(por_id, 7, 'X')).to be(true)
      expect(described_class.usa?(outro, 7, 'Negociação')).to be(false)
      expect(described_class.usa?(nil, 7, 'X')).to be(false)
    end
  end

  describe '.erro' do
    it 'recusa etapa citada por fluxo ativo, antes de olhar o destino' do
      fluxo_com({ 'tipo' => 'manual' }, ['mover_etapa', { 'etapa_id' => etapa.id }], nome: 'Reunião marcada')
      expect(described_class.erro(etapa, nil))
        .to eq('Etapa usada por automação ativa: Reunião marcada. Edite esses fluxos antes de remover.')
    end

    it 'mantém as regras de hoje', :aggregate_failures do
      quiz = account.lead_stages.find_by!(label: LeadStage::AUTOMATION_LABELS.first)
      expect(described_class.erro(quiz, destino.id)).to eq('etapa usada pelas automações (quiz) — não pode ser removida')
      expect(described_class.erro(etapa, '')).to eq('destino obrigatório')
      expect(described_class.erro(etapa, etapa.id.to_s)).to eq('destino não pode ser a própria etapa')
      expect(described_class.erro(etapa, destino.id)).to be_nil
    end

    it 'recusa destino de outra conta ou inexistente', :aggregate_failures do
      de_fora = create(:account).lead_stages.first
      expect(described_class.erro(etapa, de_fora.id)).to eq('etapa destino inválida')
      expect(described_class.erro(etapa, 0)).to eq('etapa destino inválida')
    end

    it 'recusa a última etapa' do
      account.lead_stages.where.not(id: etapa.id).destroy_all
      expect(described_class.erro(etapa, 999)).to eq('não é possível remover a última etapa')
    end
  end

  describe '.remover!' do
    it 'enfileira a fusão no StageMergeJob' do
      user = create(:user, account: account)
      expect { described_class.remover!(etapa, destino, user) }
        .to have_enqueued_job(Ramon::StageMergeJob).with(etapa.id, destino.id, user.id)
    end
  end
end
