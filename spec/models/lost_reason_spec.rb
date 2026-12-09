require 'rails_helper'

# Motivos de perda (FU-11). O lead guarda o motivo como texto ("Motivo" ou "Motivo — detalhe", do LostReasonModal);
# o catálogo é a fonte dos nomes. Decisão do Eduardo (09/12): renomear renomeia nos leads já perdidos; excluir só sem uso,
# com uso o motivo é arquivado.
RSpec.describe LostReason do
  let(:account) { create(:account) }
  let(:perdido) { account.lead_stages.find_by!(is_lost: true) }
  let(:honorario) { account.lost_reasons.find_by!(name: 'Honorário') }

  def perder(nome)
    create(:lead, account: account, lead_stage: perdido, lost_reason: nome)
  end

  describe 'renomear' do
    it 'leva o nome novo a todos os leads com o nome antigo, com ou sem detalhe', :aggregate_failures do
      puro = perder('Honorário')
      com_detalhe = perder('Honorário — achou caro')
      parecido = perder('Honorário alto')
      outra = create(:account)
      outra_conta = create(:lead, account: outra, lead_stage: outra.lead_stages.find_by!(is_lost: true), lost_reason: 'Honorário')

      honorario.update!(name: 'Valor do honorário')

      expect(puro.reload.lost_reason).to eq('Valor do honorário')
      expect(com_detalhe.reload.lost_reason).to eq('Valor do honorário — achou caro')
      expect(parecido.reload.lost_reason).to eq('Honorário alto')
      expect(outra_conta.reload.lost_reason).to eq('Honorário')
    end

    it 'leva o nome novo às saídas do roteiro que usam o motivo' do
      passo = create(:roteiro_passo, account: account,
                                     saidas: [{ 'id' => 's1', 'quando' => 'nao', 'acao' => 'desqualificar', 'motivo' => 'caro',
                                                'motivo_perda' => 'Honorário' }])

      honorario.update!(name: 'Valor do honorário')

      expect(passo.reload.saidas.first['motivo_perda']).to eq('Valor do honorário')
    end

    it 'acha e renomeia o motivo com espaços sobrando em volta (mesma normalização do sincronizar!)', :aggregate_failures do
      lead = perder('Honorário')
      lead.update_columns(lost_reason: ' Honorário  — achou caro') # rubocop:disable Rails/SkipsModelValidations

      expect(honorario.leads_count).to eq(1)
      honorario.update!(name: 'Valor do honorário')
      expect(lead.reload.lost_reason).to eq('Valor do honorário — achou caro')
    end

    it 'leva o nome novo às sugestões pendentes do copiloto, não às já decididas', :aggregate_failures do
      pendente = create(:copilot_suggestion, account: account, kind: 'acao',
                                             payload: { 'acao' => 'perdido', 'lost_reason' => 'Honorário' })
      aplicada = create(:copilot_suggestion, account: account, kind: 'acao', status: 'applied',
                                             payload: { 'acao' => 'perdido', 'lost_reason' => 'Honorário' })

      honorario.update!(name: 'Valor do honorário')

      expect(pendente.reload.payload['lost_reason']).to eq('Valor do honorário')
      expect(aplicada.reload.payload['lost_reason']).to eq('Honorário')
    end

    it 'conta quantos leads passam a mostrar o nome novo' do
      2.times { perder('Honorário') }
      perder('Honorário — achou caro')
      perder('Sem viabilidade')

      expect(honorario.leads_count).to eq(3)
    end

    it 'não renomeia motivo que o sistema grava pelo nome', :aggregate_failures do
      sumiu = account.lost_reasons.find_by!(name: 'Sumiu / não respondeu')

      expect(sumiu.update(name: 'Sumiu')).to be(false)
      expect(sumiu.errors[:name]).to be_present
    end

    it '"Outro" é do sistema: não renomeia nem exclui', :aggregate_failures do
      outro = account.lost_reasons.find_by!(name: 'Outro')

      expect(outro.update(name: 'Outros')).to be(false)
      expect(outro.remover!).to eq(:arquivado)
    end

    it 'recusa nome com o separador do detalhe' do
      expect(account.lost_reasons.new(name: 'Honorário — caro')).not_to be_valid
    end
  end

  describe 'remover! (arquivar × excluir)' do
    it 'exclui o motivo que ninguém usa' do
      novo = account.lost_reasons.create!(name: 'Já tem advogado')

      expect(novo.remover!).to eq(:excluido)
      expect(described_class.exists?(novo.id)).to be(false)
    end

    it 'arquiva o motivo que algum lead usa, e o lead continua com ele', :aggregate_failures do
      lead = perder('Honorário — achou caro')

      expect(honorario.remover!).to eq(:arquivado)
      expect(honorario.reload.archived).to be(true)
      expect(lead.reload.lost_reason).to eq('Honorário — achou caro')
      expect(account.lost_reasons.ativos).not_to include(honorario)
    end

    it 'arquiva o motivo usado numa saída do roteiro' do
      create(:roteiro_passo, account: account,
                             saidas: [{ 'id' => 's1', 'quando' => 'nao', 'acao' => 'desqualificar', 'motivo' => 'caro',
                                        'motivo_perda' => 'Honorário' }])

      expect(honorario.remover!).to eq(:arquivado)
    end

    it 'arquiva o motivo que o sistema grava pelo nome, mesmo sem lead' do
      expect(account.lost_reasons.find_by!(name: 'Sem viabilidade').remover!).to eq(:arquivado)
    end
  end

  describe 'fundir!' do
    let(:destino) { account.lost_reasons.create!(name: 'Já tem advogado') }

    it 'leva os leads e as saídas do roteiro para o destino e apaga a origem', :aggregate_failures do
      lead = perder('Honorário — fechou com o primo')
      passo = create(:roteiro_passo, account: account,
                                     saidas: [{ 'id' => 's1', 'quando' => 'nao', 'acao' => 'desqualificar', 'motivo' => 'x',
                                                'motivo_perda' => 'Honorário' }])

      honorario.fundir!(destino)

      expect(lead.reload.lost_reason).to eq('Já tem advogado — fechou com o primo')
      expect(passo.reload.saidas.first['motivo_perda']).to eq('Já tem advogado')
      expect(described_class.exists?(honorario.id)).to be(false)
      expect(destino.leads_count).to eq(1)
    end

    it 'não funde um motivo do sistema em outro', :aggregate_failures do
      sumiu = account.lost_reasons.find_by!(name: 'Sumiu / não respondeu')

      expect { sumiu.fundir!(destino) }.to raise_error(ActiveRecord::RecordInvalid)
      expect(described_class.exists?(sumiu.id)).to be(true)
    end
  end

  describe '.com_uso' do
    it 'traz a contagem de leads e o uso de cada motivo', :aggregate_failures do
      perder('Honorário — achou caro')
      create(:roteiro_passo, account: account,
                             saidas: [{ 'id' => 's1', 'quando' => 'nao', 'acao' => 'desqualificar', 'motivo' => 'x',
                                        'motivo_perda' => 'Foi para concorrente' }])
      account.lost_reasons.create!(name: 'Já tem advogado')

      motivos = described_class.com_uso(account).index_by(&:name)

      expect(motivos['Honorário']).to have_attributes(leads_count: 1, em_uso?: true)
      expect(motivos['Foi para concorrente']).to have_attributes(leads_count: 0, em_uso?: true)
      expect(motivos['Já tem advogado']).to have_attributes(leads_count: 0, em_uso?: false)
    end
  end

  describe '.sincronizar!' do
    it 'cria, arquivados e no fim da lista, os motivos que os leads já usam e o catálogo não tem', :aggregate_failures do
      perder('Já tem advogado — fechou com o primo')
      perder('Já tem advogado ')
      perder('Honorário — achou caro')
      ultima = account.lost_reasons.maximum(:position)

      described_class.sincronizar!(account)
      described_class.sincronizar!(account)

      novo = account.lost_reasons.find_by!(name: 'Já tem advogado')
      expect(novo).to have_attributes(archived: true, position: ultima + 1)
      expect(account.lost_reasons.where(name: 'Honorário').count).to eq(1)
      expect(account.lost_reasons.where(name: 'Já tem advogado').count).to eq(1)
    end
  end
end
