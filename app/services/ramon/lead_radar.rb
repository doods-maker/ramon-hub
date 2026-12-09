# Consultas de "radar do dia" compartilhadas entre o Centro de Comando
# (ramon_dashboard_controller) e a Esteira (esteira_builder).
module Ramon::LeadRadar
  TIME_ZONE = 'America/Sao_Paulo'.freeze
  # Funil: ganhos/perdidos aparecem só se fecharam nos últimos 90 dias.
  CLOSED_WINDOW = 90.days
  # Filtros que miram fechados de propósito (ou uma pessoa) dispensam a janela.
  CLOSED_WINDOW_BYPASS = %i[closed_all won_since lead_stage_id q contact_id].freeze
  # Pós-venda: concluídos mostrados (os mais recentes); o total vem à parte.
  CONCLUIDOS_LIMITE = 20

  module_function

  # includes cobre tudo que o partial _lead deriva do lead (sla_info via
  # conversation→inbox, next_open_task via lead_tasks, latest_triage,
  # docs_counts via thesis→thesis_items) — sem N+1.
  # Etapa Documentos (is_won) fica de fora de propósito (decisão do PR 5, 07/11): parados e cadência não a olham; quem cuida
  # dela é a cobrança da etapa (Ramon::Documentos::CobrancaJob: lembretes, acompanhamento, silêncio e travado).
  def active_leads(account)
    account.leads.funil.joins(:lead_stage)
           .includes(:lead_stage, :contact, :lead_tasks, :lead_triages, { conversation: :inbox }, { thesis: :thesis_items })
           .where(lead_stages: { is_won: false, is_lost: false })
  end

  def stalled_leads(account)
    Ramon::Cadencia.parados(active_leads(account))
  end

  def new_from_lp_leads(account)
    account.leads.funil
           .includes(:lead_stage, :contact, :lead_tasks, :lead_triages, { conversation: :inbox }, { thesis: :thesis_items })
           .where.not(source: [nil, ''])
           .where(conversation_id: nil, created_at: 48.hours.ago..)
           .where.not(id: account.lead_notes.select(:lead_id))
           .where.not(id: account.lead_tasks.select(:lead_id))
  end

  # "Ganhos na semana" do Centro: desde a segunda-feira, no fuso do escritório.
  def week_start
    Time.current.in_time_zone(TIME_ZONE).beginning_of_week
  end

  # Clique num KPI do Centro → Funil filtrado pela MESMA regra da contagem.
  # won_since chega como data (YYYY-MM-DD) e vale desde 00h dela em SP.
  def kpi_filters(account, leads, params)
    tasks = account.lead_tasks
    leads = leads.where(id: tasks.overdue.select(:lead_id)) if params[:overdue_task].present?
    leads = leads.where(id: tasks.due_today.select(:lead_id)) if params[:task_due_today].present?
    leads = leads.where(won_at: Date.parse(params[:won_since]).in_time_zone(TIME_ZONE)..) if params[:won_since].present?
    leads = leads.where(id: new_from_lp_leads(account).reorder(nil).select(:id)) if params[:new_from_lp].present?
    painel_filters(account, leads, params)
  end

  # Clique num KPI do Painel do time (RS-29) → Funil com a mesma regra e as mesmas pessoas do KPI
  # (Ramon::PainelTimeSdr/Closer): sdr_ids/closer_ids = quem o cartão soma, só pelo papel em foco.
  def painel_filters(account, leads, params)
    leads = leads.where(sdr_id: ids_do_parametro(params[:sdr_ids])) if params[:sdr_ids].present?
    leads = leads.where(closer_id: ids_do_parametro(params[:closer_ids])) if params[:closer_ids].present?
    leads = leads.where(conversation_id: Ramon::PainelTimeSdr.ids_sem_resposta(account, leads.reorder(nil))) if params[:sem_resposta].present?
    periodo = periodo_do_parametro(params[:vou_pensar_sem_retorno])
    return leads unless periodo

    leads.where(id: Ramon::PainelTimeCloser.vou_pensar_sem_retorno(account, periodo).select(:lead_id))
  end

  # "11,12" → [11, 12]; nada válido → [] (lista vazia, nunca a de todo mundo).
  def ids_do_parametro(valor)
    valor.to_s.split(',').map(&:to_i).select(&:positive?)
  end

  # "AAAA-MM-DD..AAAA-MM-DD" (fim exclusivo, dias de SP) → Range de Time; data única, malformada ou fim antes do
  # início → nil (sem filtro, nunca intervalo sem fim). Par do helpers/periodoFiltro.js do front.
  def periodo_do_parametro(valor)
    casou = valor.to_s.match(/\A(\d{4}-\d{2}-\d{2})\.\.(\d{4}-\d{2}-\d{2})\z/)
    return unless casou

    de, ate = casou.captures.map { |dia| Date.iso8601(dia).in_time_zone(TIME_ZONE) }
    de...ate if de < ate
  rescue Date::Error
    nil
  end

  # Filtro que mira fechados de propósito (ou uma pessoa): dispensa a janela.
  def janela_dispensada?(params)
    CLOSED_WINDOW_BYPASS.any? { |key| params[key].present? }
  end

  # Data do fechamento = won_at/lost_at (o Lead grava ao entrar na etapa
  # ganha/perdida); stage_entered_at cobre etapa que virou ganha/perdida depois.
  # Documentos e Jurídico são ganho mas trabalho em andamento (pasta, esteira, advogado): não somem pela janela.
  def closed_window(account, leads, sem_janela: false)
    return leads if sem_janela

    em_andamento = [Ramon::EtapaDeGanho::DOCUMENTOS, Ramon::EtapaDeGanho::JURIDICO]
    closed_stage_ids = account.lead_stages.where('is_won OR is_lost')
                              .where('label IS NULL OR label NOT IN (?)', em_andamento).select(:id)
    leads.where.not(lead_stage_id: closed_stage_ids)
         .or(leads.where('COALESCE(leads.won_at, leads.lost_at, leads.stage_entered_at) >= ?', CLOSED_WINDOW.ago))
  end

  # Pós-venda (ADR-0001): ganhos ficam em "Fechado"; aqui a visão deriva o
  # estado — pendente = checklist de documento incompleto; concluído = completo.
  # Ganho sem tese não tem checklist (nunca vira contrato limpo): vai pro bloco
  # "Ganhos sem tese". Tese sem item de documento fica fora (nada a coletar).
  # FU-24, a regra: só entra em pendentes/concluídos o ganho cuja tese tem item de documento (sem tese vai para
  # "sem tese"; tese sem item de documento fica fora). Entre esses, o carimbo docs_completos_em (some ao desmarcar um
  # item ou quando a tese ganha item novo) resolve os concluídos no SQL; a conta em memória fica para os sem carimbo.
  def pos_venda(account)
    com_documento = ganhos_pos_venda(account).where(thesis_id: teses_com_documento)
    pendentes, sem_carimbo = com_documento.where(docs_completos_em: nil).to_a
                                          .partition { |l| l.docs_counts[:received] < l.docs_counts[:total] }
    { pendentes: pendentes.sort_by { |l| urgencia(l) }, **concluidos_pos_venda(com_documento, sem_carimbo),
      sem_tese: ganhos_pos_venda(account).where(thesis_id: nil).to_a.sort_by(&:won_at) }
  end

  def teses_com_documento
    ThesisItem.unscoped.where(section: 'documento').select(:thesis_id)
  end

  # Concluídos: os carimbados vêm do SQL (só os mais recentes e a contagem) + os de antes do carimbo, já na memória.
  def concluidos_pos_venda(com_documento, sem_carimbo)
    carimbados = com_documento.where.not(docs_completos_em: nil)
    recentes = carimbados.reorder(won_at: :desc).limit(CONCLUIDOS_LIMITE).to_a
    { concluidos: (recentes + sem_carimbo).sort_by(&:won_at).last(CONCLUIDOS_LIMITE).reverse,
      concluidos_total: carimbados.count + sem_carimbo.size }
  end

  def ganhos_pos_venda(account)
    account.leads.funil.where.not(won_at: nil).includes(:contact, thesis: :thesis_items)
  end

  # Ordem dos pendentes por prescrição: sangrando primeiro (maior valor mensal
  # antes), depois o prazo mais curto, sem DCB por último; empate → ganho mais antigo.
  def urgencia(lead)
    info = lead.prescription
    return [2, 0, lead.won_at] if info.nil?
    return [0, -lead.benefit_monthly_value.to_f, lead.won_at] if info[:lost_installments].positive?

    [1, Lead::PRESCRIPTION_WINDOW_MONTHS - info[:months_since_dcb], lead.won_at]
  end
end
