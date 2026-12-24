require 'rails_helper'

RSpec.describe Lead do
  let(:account) { create(:account) }

  it 'pertence a uma etapa e expõe push_event_data' do
    stage = create(:lead_stage, account: account, name: 'Etapa 3A')
    lead = create(:lead, account: account, lead_stage: stage, name: 'João')

    expect(lead.lead_stage).to eq(stage)
    expect(lead.push_event_data).to include(id: lead.id, name: 'João', lead_stage_id: stage.id)
  end

  it 'exige etapa' do
    lead = build(:lead, account: account, lead_stage: nil)
    expect(lead).not_to be_valid
  end

  it 'dispara LEAD_CREATED ao criar' do
    stage = create(:lead_stage, account: account, name: 'Etapa Disp')
    expect(Rails.configuration.dispatcher).to receive(:dispatch)
      .with(Events::Types::LEAD_CREATED, anything, hash_including(:lead))
    create(:lead, account: account, lead_stage: stage)
  end

  it 'dispara LEAD_UPDATED ao atualizar' do
    stage = create(:lead_stage, account: account, name: 'Etapa Disp2')
    lead = create(:lead, account: account, lead_stage: stage)
    expect(Rails.configuration.dispatcher).to receive(:dispatch)
      .with(Events::Types::LEAD_UPDATED, anything, hash_including(:lead))
    lead.update!(name: 'Novo Nome')
  end

  it 'expõe as colunas A1 (value, source)' do
    expect(described_class.column_names).to include('value', 'source')
  end

  it 'push_event_data inclui os campos do card rico' do
    stage = account.lead_stages.find_by(name: 'Negociação')
    lead = create(:lead, account: account, lead_stage: stage, value: 5000, source: 'Indicação')
    data = lead.push_event_data
    expect(data).to include(
      value: 5000.0, source: 'Indicação',
      stage_name: 'Negociação', stage_color: '#f59e0b'
    )
    expect(data.keys).to include(:thesis_name, :priority, :sdr_name, :closer_name, :contact_name)
  end

  it 'push_event_data leva a prioridade única no lugar dos campos antigos' do
    data = create(:lead, account: account, priority: 'high').push_event_data
    expect(data[:priority]).to eq('high')
    expect(data.keys).not_to include(:lead_priority_id, :lead_priority_name)
  end

  it 'push_event_data só consulta o chip da IA com alguma peça do funil fora de off' do
    lead = create(:lead, account: account)
    allow(FunilAcao).to receive(:chip).and_return(nil)

    expect(lead.push_event_data[:funil_acao]).to be_nil
    expect(FunilAcao).not_to have_received(:chip)

    Ramon::FunilAutomatico.mudar!(account, 'etapa_ia', 'ensaio')
    lead.push_event_data
    expect(FunilAcao).to have_received(:chip).with(lead)
  end

  it 'push_event_data serializa value como Float (BigDecimal quebra o broadcast no Sidekiq)' do
    lead = create(:lead, account: account, value: 5000)
    expect(lead.push_event_data[:value]).to be_a(Float)
  end

  it 'push_event_data expõe kit_status na latest_triage' do
    lead = create(:lead, account: account)
    agent = account.triage_agents.first
    lead.lead_triages.create!(account: account, triage_agent: agent, status: 'done', kit_status: 'ready')
    expect(lead.push_event_data[:latest_triage][:kit_status]).to eq('ready')
  end

  describe 'scopes de funil (caso de cálculo)' do
    let(:stage) { account.lead_stages.order(:position).first }
    let!(:lead_normal) { create(:lead, account: account, lead_stage: stage, source: nil) }
    let!(:lead_lp) { create(:lead, account: account, lead_stage: stage, source: 'lp-auxilio-acidente') }
    let!(:caso_calculo) { create(:lead, account: account, lead_stage: stage, source: Lead::FONTE_CALCULO) }

    it 'funil exclui caso de cálculo e mantém source NULL (IS DISTINCT FROM)' do
      expect(account.leads.funil).to contain_exactly(lead_normal, lead_lp)
    end

    it 'open não adota caso de cálculo como lead vivo' do
      expect(account.leads.open).to include(lead_normal)
      expect(account.leads.open).not_to include(caso_calculo)
    end
  end

  describe '#prescription' do
    let(:stage) { account.lead_stages.first }

    it 'returns nil without dcb_em' do
      lead = create(:lead, account: account, lead_stage: stage)
      expect(lead.prescription).to be_nil
    end

    it 'computes months and lost installments past the 60-month window' do
      lead = create(:lead, account: account, lead_stage: stage,
                           dcb_em: Date.new(2020, 1, 15), benefit_monthly_value: 800)
      travel_to Date.new(2026, 7, 6) do
        p = lead.prescription
        expect(p[:months_since_dcb]).to eq(77)
        expect(p[:lost_installments]).to eq(17)
        expect(p[:lost_value]).to eq(BigDecimal(13_600))
      end
    end

    it 'reports zero lost inside the window and nil value without monthly' do
      lead = create(:lead, account: account, lead_stage: stage, dcb_em: 2.years.ago.to_date)
      p = lead.prescription
      expect(p[:lost_installments]).to eq(0)
      expect(p[:lost_value]).to be_nil
    end
  end

  describe '#assign_channel' do
    it 'canal manual explícito vence e não é sobrescrito pelo derive' do
      lead = create(:lead, account: account, source: 'anuncio-meta: 1', channel: 'whatsapp_direto')
      expect(lead.channel).to eq('whatsapp_direto')
    end

    it 'deriva o canal do source quando channel fica em branco' do
      lead = create(:lead, account: account, source: 'Indicação da Maria')
      expect(lead.channel).to eq('indicacao')
    end

    it 'cai em outro quando nenhuma regra casa' do
      lead = create(:lead, account: account, source: 'campanha desconhecida')
      expect(lead.channel).to eq('outro')
    end
  end

  context 'when recording lead activities' do
    before { Current.user = nil }
    after { Current.user = nil }

    it 'records a created activity on creation' do
      lead = create(:lead, account: account)
      activity = lead.lead_activities.find_by(kind: 'created')
      expect(activity).to be_present
      expect(activity.user).to be_nil
    end

    it 'records a stage_changed activity with labels and author on stage update' do
      agent = create(:user, account: account)
      novo = create(:lead_stage, account: account, name: 'Fase A')
      prox = create(:lead_stage, account: account, name: 'Fase B')
      lead = create(:lead, account: account, lead_stage: novo)
      Current.user = agent
      lead.update!(lead_stage: prox)
      act = lead.lead_activities.find_by(kind: 'stage_changed')
      expect(act.from_value).to eq('Fase A')
      expect(act.to_value).to eq('Fase B')
      expect(act.user).to eq(agent)
    end

    it 'records a value_changed activity' do
      lead = create(:lead, account: account, value: 100)
      lead.update!(value: 250)
      act = lead.lead_activities.find_by(kind: 'value_changed')
      expect(act.from_value).to eq('100.0')
      expect(act.to_value).to eq('250.0')
    end
  end

  describe 'fechamento -> AdvBox (item 21)' do
    it 'enfileira o job quando o lead vira ganho com token configurado' do
      with_modified_env ADVBOX_API_TOKEN: 'tok' do
        lead = create(:lead, account: account)
        won = account.lead_stages.find_by!(is_won: true)
        expect { lead.update!(lead_stage: won) }
          .to have_enqueued_job(Ramon::AdvboxClosingJob).with(lead.id)
      end
    end

    it 'nao enfileira sem ADVBOX_API_TOKEN' do
      with_modified_env ADVBOX_API_TOKEN: nil do
        lead = create(:lead, account: account)
        won = account.lead_stages.find_by!(is_won: true)
        expect { lead.update!(lead_stage: won) }
          .not_to have_enqueued_job(Ramon::AdvboxClosingJob)
      end
    end
  end

  describe 'NPS pós-fechamento (mapa comercial)' do
    it 'enfileira o NpsDraftJob quando o lead vira ganho' do
      lead = create(:lead, account: account)
      won = account.lead_stages.find_by!(is_won: true)
      expect { lead.update!(lead_stage: won) }
        .to have_enqueued_job(Ramon::NpsDraftJob).with(lead.id)
    end

    it 'não enfileira quando o lead sai de ganho (won_at limpo)' do
      lead = create(:lead, account: account, lead_stage: account.lead_stages.find_by!(is_won: true))
      open_stage = account.lead_stages.find_by(is_won: false, is_lost: false)
      expect { lead.update!(lead_stage: open_stage) }
        .not_to have_enqueued_job(Ramon::NpsDraftJob)
    end
  end

  describe 'andar entre etapas de ganho (ADR 0015)' do
    it 'não é um ganho novo: won_at fica, sem cascata do ganho, sem Drive e sem Purchase', :aggregate_failures do
      fechado = account.lead_stages.find_by!(is_won: true)
      outra = account.lead_stages.create!(name: 'Ganho seguinte', is_won: true, position: fechado.position + 1)
      lead = create(:lead, account: account, lead_stage: fechado,
                           custom_attributes: { 'meta_referral' => { 'ctwa_clid' => 'clid-1' } })
      won_at = lead.reload.won_at
      allow(Ramon::DriveClient).to receive(:configured?).and_return(true)
      expect(Ramon::Fluxos::LeadGanho).not_to receive(:ganhou)

      with_modified_env(RAMON_META_CAPI: 'on') do
        expect { lead.update!(lead_stage: outra) }.not_to have_enqueued_job(Ramon::DriveExportJob)
      end

      expect(lead.reload.won_at).to eq(won_at)
      expect(MetaEvento.where(lead_id: lead.id, evento: 'Purchase')).to be_empty
    end
  end

  describe 'ponte Drive (ADR-0002)' do
    let(:drive_env) { { RAMON_DRIVE_CREDENTIALS: 'path/to/creds.json', RAMON_DRIVE_ROOT_ID: 'root-id' } }

    it 'enfileira o DriveExportJob quando o lead vira ganho com as duas envs configuradas' do
      with_modified_env drive_env do
        lead = create(:lead, account: account)
        won = account.lead_stages.find_by!(is_won: true)
        expect { lead.update!(lead_stage: won) }
          .to have_enqueued_job(Ramon::DriveExportJob).with(lead.id)
      end
    end

    it 'nao enfileira sem RAMON_DRIVE_CREDENTIALS' do
      with_modified_env drive_env.merge(RAMON_DRIVE_CREDENTIALS: nil) do
        lead = create(:lead, account: account)
        won = account.lead_stages.find_by!(is_won: true)
        expect { lead.update!(lead_stage: won) }
          .not_to have_enqueued_job(Ramon::DriveExportJob)
      end
    end

    it 'nao enfileira sem RAMON_DRIVE_ROOT_ID mesmo com RAMON_DRIVE_CREDENTIALS setada' do
      with_modified_env drive_env.merge(RAMON_DRIVE_ROOT_ID: nil) do
        lead = create(:lead, account: account)
        won = account.lead_stages.find_by!(is_won: true)
        expect { lead.update!(lead_stage: won) }
          .not_to have_enqueued_job(Ramon::DriveExportJob)
      end
    end

    it 'reenfileira em qualquer update de custom_attributes de lead ja ganho' do
      with_modified_env drive_env do
        lead = create(:lead, account: account, lead_stage: account.lead_stages.find_by!(is_won: true))
        expect { lead.update!(custom_attributes: { 'doc_status' => { '1' => 'recebido' } }) }
          .to have_enqueued_job(Ramon::DriveExportJob).with(lead.id)
      end
    end
  end

  describe '#docs_counts' do
    let(:thesis) { create(:thesis, account: account) }
    let!(:doc_item) { create(:thesis_item, thesis: thesis, section: 'documento', content: 'RG') }

    # item de outra seção não pode entrar na contagem
    before { create(:thesis_item, thesis: thesis, section: 'colheita', content: 'Renda') }

    it 'conta so itens de documento, com recebido vindo do doc_status' do
      lead = create(:lead, account: account, thesis: thesis,
                           custom_attributes: { 'doc_status' => { doc_item.id.to_s => 'recebido' } })
      expect(lead.docs_counts).to eq(received: 1, total: 1)
    end

    it 'zera sem tese' do
      lead = create(:lead, account: account)
      expect(lead.docs_counts).to eq(received: 0, total: 0)
    end
  end

  describe 'valor estimado automático' do
    let(:thesis) { create(:thesis, account: account, honorario_percentual: 30, honorario_n_mensalidades: 3, honorario_na_tabela: true) }

    it 'preenche pelo piso das mensalidades quando o benefício mensal é conhecido' do
      lead = create(:lead, account: account, thesis: thesis, benefit_monthly_value: 2000)
      expect(lead.value).to eq(6000)
      expect(lead.custom_attributes.dig('valor_estimado', 'origem')).to eq('auto')
      expect(lead.custom_attributes.dig('valor_estimado', 'base')).to eq('mensalidades')
    end

    it 'preço fixo (planejamento): estima sem precisar do valor do benefício', :aggregate_failures do
      fixa = create(:thesis, account: account, honorario_minimo_qtd: 1, honorario_minimo_base: 'sm', honorario_na_tabela: true)
      lead = create(:lead, account: account, thesis: fixa)
      expect(lead.value).to eq(Ramon::SalarioMinimo.vigente)
      expect(lead.custom_attributes.dig('valor_estimado', 'base')).to eq('preco_fixo')
    end

    it 'prefere o honorário exato da simulação quando existe' do
      lead = create(:lead, account: account, thesis: thesis, benefit_monthly_value: 2000,
                           custom_attributes: { 'ultima_simulacao' => { 'honorario_valor' => 9500.0 } })
      expect(lead.value).to eq(9500)
      expect(lead.custom_attributes.dig('valor_estimado', 'base')).to eq('simulacao')
    end

    it 'string suja na simulacao (parcialmente numerica) nao estoura o save, cai pro piso das mensalidades' do
      lead = create(:lead, account: account, thesis: thesis, benefit_monthly_value: 2000,
                           custom_attributes: { 'ultima_simulacao' => { 'honorario_valor' => '12abc' } })
      expect(lead.value).to eq(6000)
      expect(lead.custom_attributes.dig('valor_estimado', 'base')).to eq('mensalidades')
    end

    it 'nao toca valor manual nem lead ganho' do
      lead = create(:lead, account: account, thesis: thesis, value: 1234,
                           custom_attributes: { 'valor_estimado' => { 'origem' => 'manual' } })
      lead.update!(benefit_monthly_value: 2000)
      expect(lead.reload.value).to eq(1234)
    end

    it 'valor preenchido sem flag (legado) e tratado como manual' do
      lead = create(:lead, account: account, thesis: thesis, value: 500)
      lead.update!(benefit_monthly_value: 2000)
      expect(lead.reload.value).to eq(500)
    end

    it 'tese fora da tabela de honorarios, nao estima valor automatico' do
      fora = create(:thesis, account: account, honorario_percentual: 30, honorario_n_mensalidades: 3, honorario_na_tabela: false)
      lead = create(:lead, account: account, thesis: fora, benefit_monthly_value: 2000)
      expect(lead.value).to be_nil
    end

    it 'sem honorario configurado na tese, nao estima' do
      tese_sem = create(:thesis, account: account)
      lead = create(:lead, account: account, thesis: tese_sem, benefit_monthly_value: 2000)
      expect(lead.value).to be_nil
    end

    it 'lead ganho com value ja setado nunca eh recalculado, mesmo elegivel pro automatico' do
      won = account.lead_stages.find_by!(is_won: true)
      lead = create(:lead, account: account, thesis: thesis, lead_stage: won, value: 7777)
      lead.update!(benefit_monthly_value: 2000)
      expect(lead.reload.value).to eq(7777)
    end
  end

  describe '#ensure_portal_token!' do
    it 'gera o token sob demanda, persiste e reusa nas chamadas seguintes' do
      lead = create(:lead, account: account)
      expect(lead.portal_token).to be_nil

      token = lead.ensure_portal_token!
      expect(token).to be_present
      expect(lead.reload.portal_token).to eq(token)
      expect(lead.ensure_portal_token!).to eq(token)
    end

    it 'gera tokens diferentes para leads diferentes' do
      first = create(:lead, account: account)
      second = create(:lead, account: account)
      expect(first.ensure_portal_token!).not_to eq(second.ensure_portal_token!)
    end

    it 'o link morre quando o lead vai para Perdido e fica quando vai para Ganho' do
      perdido = create(:lead, account: account)
      perdido.ensure_portal_token!
      perdido.update!(lead_stage: account.lead_stages.find_by!(is_lost: true), lost_reason: 'Honorário')
      expect(perdido.reload.portal_token).to be_nil

      ganho = create(:lead, account: account)
      token = ganho.ensure_portal_token!
      ganho.update!(lead_stage: account.lead_stages.find_by!(is_won: true))
      expect(ganho.reload.portal_token).to eq(token)
    end
  end

  context 'when entering the lost stage (motivo da perda)' do
    let(:perdido) { account.lead_stages.find_by(is_lost: true) }
    let(:human) { create(:user, account: account) }
    let(:lead) { create(:lead, account: account) }

    it 'recusa a pessoa que marca perdido sem motivo, admin inclusive', :aggregate_failures do
      Current.user = human
      expect(lead.update(lead_stage: perdido)).to be(false)
      expect(lead.errors[:base]).to include('Escolha o motivo da perda para marcar o lead como perdido.')
    end

    it 'pessoa marcando perdido saindo de Assinatura sem motivo é recusada', :aggregate_failures do
      Current.user = human
      lead.update!(lead_stage: account.lead_stages.find_by!(label: 'fase-assinatura'))
      expect(lead.update(lead_stage: perdido)).to be(false)
      expect(lead.errors[:base]).to include('Escolha o motivo da perda para marcar o lead como perdido.')
    end

    it 'aceita a pessoa com motivo' do
      Current.user = human
      lead.update!(lead_stage: perdido, lost_reason: 'Honorário')
      expect(lead.reload.lost_reason).to eq('Honorário')
    end

    it 'fluxo sem motivo grava Automação: <nome do fluxo>, mesmo com pessoa por trás' do
      Current.user = human
      Current.executed_by = FluxoExecucao.new(fluxo: Fluxo.new(nome: 'Esfriou 30 dias'))
      # execução não salva não vira GlobalID no job do evento; aqui só importa o motivo
      allow(Rails.configuration.dispatcher).to receive(:dispatch)
      lead.update!(lead_stage: perdido)
      expect(lead.reload.lost_reason).to eq('Automação: Esfriou 30 dias')
    end

    it 'job sem pessoa grava Automação: sistema' do
      lead.update!(lead_stage: perdido)
      expect(lead.reload.lost_reason).to eq('Automação: sistema')
    end

    it 'sair de Perdido limpa o motivo e voltar exige outro' do
      lead.update!(lead_stage: perdido, lost_reason: 'Honorário')
      Current.user = human
      lead.update!(lead_stage: account.lead_stages.order(:position).first)
      expect(lead.update(lead_stage: perdido)).to be(false)
    end
  end

  describe 'prioridade na escala da conversa' do
    it 'usa a mesma escala da conversa' do
      expect(described_class.priorities).to eq('low' => 0, 'medium' => 1, 'high' => 2, 'urgent' => 3)
      expect(described_class.priorities).to eq(Conversation.priorities)
    end

    it 'valor fora da escala deixa o lead inválido, sem estourar' do
      expect { build(:lead, priority: 'altissima') }.not_to raise_error
      lead = build(:lead, priority: 'altissima')
      expect(lead).not_to be_valid
      expect(lead.errors[:priority]).to be_present
    end

    it 'vazio é válido (Sem prioridade)' do
      expect(build(:lead, priority: nil)).to be_valid
    end
  end
end
