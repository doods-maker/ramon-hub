require 'rails_helper'

RSpec.describe Ramon::FilasDoFunil do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:agente) { create(:user, account: account, role: :agent) }
  let(:aberta) { account.lead_stages.find_by(is_won: false, is_lost: false) }
  let(:ganha) { account.lead_stages.find_by(is_won: true) }
  let(:perdida) { account.lead_stages.find_by(is_lost: true) }

  def filas(user = admin) = described_class.new(account: account, user: user, leads: account.leads.funil)

  def lead(etapa, **attrs) = create(:lead, account: account, lead_stage: etapa, **attrs)

  it 'fila desconhecida é vazia, nunca o funil inteiro' do
    lead(aberta)

    expect(filas.ids('qualquer')).to eq([])
  end

  describe 'prescrevendo' do
    it 'ordena pelo valor já perdido, com o lead perdido, e soma o resumo', :aggregate_failures do
      muito = lead(perdida, dcb_em: 70.months.ago.to_date, benefit_monthly_value: 2000)
      pouco = lead(aberta, dcb_em: 65.months.ago.to_date, benefit_monthly_value: 1000)
      risco = lead(aberta, dcb_em: 58.months.ago.to_date, benefit_monthly_value: 500)

      expect(filas.ids('prescrevendo')).to eq([muito.id, pouco.id, risco.id])
      expect(filas.resumo[:prescrevendo]).to include(total: 3, mensal_prescrevendo: 3000.0, mensal_em_risco: 500.0)
    end

    it 'deixa fora ganho com documentos completos, caso de cálculo, sem DCB e menos da metade do prazo' do
      ganho = lead(ganha, dcb_em: 70.months.ago.to_date)
      ganho.update_columns(docs_completos_em: 1.day.ago) # rubocop:disable Rails/SkipsModelValidations
      lead(aberta, dcb_em: 70.months.ago.to_date, source: Lead::FONTE_CALCULO)
      lead(aberta, dcb_em: 10.months.ago.to_date)
      lead(aberta)
      fica = lead(aberta, dcb_em: 40.months.ago.to_date)

      expect(filas.ids('prescrevendo')).to eq([fica.id])
    end

    it 'inclui o cliente que ainda junta documentos' do
      cliente = lead(ganha, dcb_em: 62.months.ago.to_date, benefit_monthly_value: 900)

      expect(filas.ids('prescrevendo')).to eq([cliente.id])
    end
  end

  describe 'falta_documento' do
    let(:tese) { create(:thesis, account: account) }
    let!(:item) { create(:thesis_item, thesis: tese, section: 'documento') }
    let(:recebido) { { 'doc_status' => { item.id.to_s => 'recebido' } } }

    it 'traz o checklist incompleto e, no fim, o ganho sem tese' do
      sem_tese = lead(ganha)
      pendente = lead(ganha, thesis: tese)
      lead(ganha, thesis: tese, custom_attributes: recebido)
      lead(aberta, thesis: tese)
      sem_documento = create(:thesis, account: account)
      create(:thesis_item, thesis: sem_documento, section: 'colheita')
      lead(ganha, thesis: sem_documento)

      expect(filas.ids('falta_documento')).to eq([pendente.id, sem_tese.id])
    end

    it 'completo de antes do carimbo não volta; item novo na tese traz o lead de volta', :aggregate_failures do
      completo = lead(ganha, thesis: tese, custom_attributes: recebido)
      completo.update_columns(docs_completos_em: nil) # rubocop:disable Rails/SkipsModelValidations
      expect(filas.ids('falta_documento')).to eq([])

      create(:thesis_item, thesis: tese, section: 'documento')
      expect(filas.ids('falta_documento')).to eq([completo.id])
    end

    it 'ordena por urgência: já perde parcelas (maior valor), prazo curto, sem DCB' do
      sem_dcb = lead(ganha, thesis: tese)
      prazo_curto = lead(ganha, thesis: tese, dcb_em: 58.months.ago.to_date)
      perde_pouco = lead(ganha, thesis: tese, dcb_em: 62.months.ago.to_date, benefit_monthly_value: 500)
      perde_muito = lead(ganha, thesis: tese, dcb_em: 61.months.ago.to_date, benefit_monthly_value: 2000)

      expect(filas.ids('falta_documento')).to eq([perde_muito.id, perde_pouco.id, prazo_curto.id, sem_dcb.id])
    end
  end

  describe 'para_validar' do
    let(:base) { Ramon::ContratoApto::VALE_DESDE + 1.day }

    def na_fila(desde, **attrs)
      lead(ganha, **attrs).tap do |novo|
        novo.update_columns(contrato_limpo_em: desde, validacao_desde: desde) # rubocop:disable Rails/SkipsModelValidations
      end
    end

    it 'aguardando do mais antigo ao mais novo, devolvido no fim; só o que a pessoa vê no funil', :aggregate_failures do
      devolvido = na_fila(base, devolvido_em: base + 1.day, devolvido_motivo: 'Falta o laudo')
      novo = na_fila(base + 2.days)
      antigo = na_fila(base + 1.day)

      expect(filas.ids('para_validar')).to eq([antigo.id, novo.id, devolvido.id])
      so_um = described_class.new(account: account, user: admin, leads: account.leads.funil.where(id: novo.id))
      expect(so_um.resumo[:para_validar]).to eq(total: 1, visivel: true)
    end

    it 'o botão aparece para administrador, time advogados e designado de caso ou de tese', :aggregate_failures do
      do_time, do_caso, da_tese = Array.new(3) { create(:user, account: account, role: :agent) }
      create(:team_member, team: create(:team, account: account, name: 'advogados'), user: do_time)
      lead(ganha, validador_id: do_caso.id)
      create(:thesis, account: account, validador_ids: [da_tese.id])

      visivel = ->(user) { filas(user).resumo[:para_validar][:visivel] }
      expect([admin, do_time, do_caso, da_tese].map(&visivel)).to all(be(true))
      expect(visivel.call(agente)).to be(false)
    end
  end
end
