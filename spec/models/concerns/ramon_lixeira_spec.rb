require 'rails_helper'

# A lixeira com "Desfazer" (IA-02): o destroy deixa o retrato na trilha e restaurar! traz de volta com o mesmo id.
# Modelo de teste sobre a tabela dos Casos de teste (o modelo de verdade é do enterprise, que o CI FOSS remove).
describe RamonLixeira do
  def described_class = RamonLixeira

  let(:account) { create(:account) }
  let(:outra_conta) { create(:account) }
  let(:donos) { { 'account_id' => account.id, 'assistant_id' => 7 } }
  let(:caso) do
    LixeiraDeTeste.create!(account: account, assistant_id: 7, titulo: 'Vou pensar', ativo: false,
                           mensagens: [{ 'role' => 'user', 'content' => 'Vou pensar' }], criterios: { 'handoff' => 'nao' })
  end

  before do
    stub_const('LixeiraDeTeste', Class.new(ApplicationRecord) do
      self.table_name = 'ramon_ia_casos'
      belongs_to :account
    end)
    LixeiraDeTeste.include(described_class)
  end

  it 'traz de volta o registro apagado, com o mesmo id e os mesmos dados', :aggregate_failures do
    id = caso.id
    caso.destroy!

    volta = LixeiraDeTeste.restaurar!(id, donos)

    expect(volta.id).to eq(id)
    expect(volta.reload.attributes.slice('titulo', 'ativo', 'mensagens', 'criterios')).to eq(
      'titulo' => 'Vou pensar', 'ativo' => false, 'mensagens' => [{ 'role' => 'user', 'content' => 'Vou pensar' }],
      'criterios' => { 'handoff' => 'nao' }
    )
  end

  it 'a volta fica na trilha, com a linha restaurar', :aggregate_failures do
    id = caso.id
    caso.destroy!
    LixeiraDeTeste.restaurar!(id, donos)

    acoes = Audited.audit_class.where(auditable_type: 'LixeiraDeTeste', auditable_id: id).order(:id).pluck(:action, :associated_id)
    expect(acoes).to eq([['destroy', account.id], ['restaurar', account.id]])
  end

  it 'segundo clique no Desfazer devolve o que já voltou, sem duplicar' do
    id = caso.id
    caso.destroy!
    LixeiraDeTeste.restaurar!(id, donos)

    expect { LixeiraDeTeste.restaurar!(id, donos) }.not_to(change(LixeiraDeTeste, :count))
  end

  it 'não restaura o de outra conta nem o que nunca foi apagado', :aggregate_failures do
    id = caso.id
    caso.destroy!

    expect { LixeiraDeTeste.restaurar!(id, donos.merge('account_id' => outra_conta.id)) }.to raise_error(ActiveRecord::RecordNotFound)
    expect { LixeiraDeTeste.restaurar!(id + 1000, donos) }.to raise_error(ActiveRecord::RecordNotFound)
  end

  it 'não restaura pelo assistente errado (o registro era de outro assistente)' do
    id = caso.id
    caso.destroy!

    expect { LixeiraDeTeste.restaurar!(id, donos.merge('assistant_id' => 8)) }.to raise_error(ActiveRecord::RecordNotFound)
  end
end
