# Dono único de quem está em cada fila do Funil (decisão do Eduardo, 25/12/2026): os contadores do topo do quadro (#resumo)
# e o índice de leads (?fila=) leem daqui. `leads` = os leads do funil que a pessoa vê (LeadPolicy::Scope).
#   prescrevendo    — benefício cessado com mais da metade do prazo de 5 anos consumida, inclusive perdidos (o prazo continua
#                     correndo) e clientes ainda juntando documentos; o maior valor já perdido primeiro
#   falta_documento — ganho com o checklist da tese incompleto, por urgência de prescrição; no fim, o ganho sem tese (sem
#                     checklist nunca vira contrato limpo). Tese sem item de documento fica fora: nada a coletar
#   para_validar    — a fila do jurídico da pessoa (Ramon::ContratoApto.fila)
# ponytail: contas em memória sobre centenas de leads; mover para SQL se a base crescer a ponto de doer.
class Ramon::FilasDoFunil
  NOMES = %w[prescrevendo falta_documento para_validar].freeze
  MESES_EM_RISCO = 3

  pattr_initialize [:account!, :user!, :leads!]

  # Na ordem da fila; nome desconhecido → [] (lista vazia, nunca o funil inteiro).
  def ids(nome)
    NOMES.include?(nome) ? send(nome).map(&:id) : []
  end

  # Uma relação de leads (o índice, já com os includes dele) reduzida à fila, na ordem dela; sem fila, volta igual.
  def filtrar(relacao, nome)
    return relacao if nome.blank?

    ordem = ids(nome)
    ordem.empty? ? relacao.none : relacao.reorder(nil).in_order_of(:id, ordem)
  end

  def resumo
    { prescrevendo: resumo_prescrevendo, falta_documento: { total: falta_documento.size },
      para_validar: { total: para_validar.size, visivel: valida? } }
  end

  # Contatos (distintos) que a campanha de resgate etiqueta: os da fila Prescrevendo com WhatsApp.
  def contatos_resgate
    prescrevendo.map(&:contact).select { |contato| contato&.phone_number.present? }.uniq
  end

  private

  def prescrevendo
    @prescrevendo ||= com_dcb.select { |lead| perdidas(lead).positive? || consumido(lead) > 0.5 }
                             .sort_by { |lead| [-lead.prescription[:lost_value].to_f, -consumido(lead)] }
  end

  def com_dcb
    leads.where.not(dcb_em: nil).joins(:lead_stage)
         .where('lead_stages.is_won = FALSE OR leads.docs_completos_em IS NULL').includes(:contact)
  end

  def resumo_prescrevendo
    sangrando, no_prazo = prescrevendo.partition { |lead| perdidas(lead).positive? }
    em_risco = no_prazo.select { |lead| meses_restantes(lead) <= MESES_EM_RISCO }
    { total: prescrevendo.size, mensal_prescrevendo: mensal(sangrando), mensal_em_risco: mensal(em_risco), contatos_resgate: contatos_resgate.size }
  end

  def perdidas(lead) = lead.prescription[:lost_installments]

  def consumido(lead) = [lead.prescription[:months_since_dcb].fdiv(Lead::PRESCRIPTION_WINDOW_MONTHS), 1.0].min

  def meses_restantes(lead) = Lead::PRESCRIPTION_WINDOW_MONTHS - lead.prescription[:months_since_dcb]

  def mensal(lista) = lista.sum(0.0) { |lead| lead.benefit_monthly_value.to_f }

  # docs_completos_em some ao desmarcar um item ou quando a tese ganha item novo; a conta do checklist cobre os completos de
  # antes do carimbo.
  def falta_documento
    @falta_documento ||= begin
      ganhos = leads.where.not(won_at: nil).includes(thesis: :thesis_items)
      pendentes = ganhos.where(docs_completos_em: nil, thesis_id: ThesisItem.unscoped.where(section: 'documento').select(:thesis_id))
                        .reject { |lead| lead.docs_counts[:received] >= lead.docs_counts[:total] }
      pendentes.sort_by { |lead| urgencia(lead) } + ganhos.where(thesis_id: nil).sort_by(&:won_at)
    end
  end

  # Já perde parcelas primeiro (maior valor mensal antes), depois o prazo mais curto, sem DCB por último; empate → ganho mais antigo.
  def urgencia(lead)
    return [2, 0, lead.won_at] if lead.prescription.nil?
    return [0, -lead.benefit_monthly_value.to_f, lead.won_at] if perdidas(lead).positive?

    [1, meses_restantes(lead), lead.won_at]
  end

  # Só o que a pessoa também vê no funil, para o contador bater com a lista.
  def para_validar
    @para_validar ||= begin
      fila = Ramon::ContratoApto.fila(account, user)
      visiveis = leads.where(id: fila.map(&:id)).ids
      fila.select { |lead| visiveis.include?(lead.id) }
    end
  end

  # Quem vê o botão "Para eu validar", mesmo com a fila vazia: administrador, time do jurídico e quem foi designado.
  def valida?
    Ramon::Papeis.gestor_ids(account).include?(user.id) || Ramon::Papeis.membro?(account, user, Ramon::Papeis::JURIDICO) ||
      account.leads.exists?(validador_id: user.id) || account.theses.exists?(['? = ANY(validador_ids)', user.id])
  end
end
