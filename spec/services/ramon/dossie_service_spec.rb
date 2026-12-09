require 'rails_helper'

RSpec.describe Ramon::DossieService do
  let(:account) { create(:account) }
  let(:stage) { account.lead_stages.order(:position).first }

  describe '#perform' do
    it 'compila pessoa e origem com atribuição' do
      contact = create(:contact, account: account, name: 'Maria', phone_number: '+5548999990000',
                                 data_nascimento: 30.years.ago.to_date,
                                 custom_attributes: { 'consent_marketing' => true },
                                 additional_attributes: { 'city' => 'Tubarão' })
      lead = create(:lead, account: account, lead_stage: stage, contact: contact,
                           source: 'anuncio-meta-auxilio', value: 25_000,
                           custom_attributes: { 'utm' => { 'utm_campaign' => 'aux-acidente' } })

      payload = described_class.new(lead: lead).perform

      expect(payload[:pessoa]).to include(lead_name: lead.name, idade: 30, cidade: 'Tubarão',
                                          consent_marketing: true, value: 25_000.0)
      expect(payload[:origem]).to include(channel: 'meta_ads', channel_label: 'Meta Ads', indicacao: false)
      expect(payload[:origem][:utm]).to eq('utm_campaign' => 'aux-acidente')
    end

    it 'marca indicação quando o canal derivado é indicacao' do
      lead = create(:lead, account: account, lead_stage: stage, source: 'indicacao-cliente')
      expect(described_class.new(lead: lead).perform[:origem][:indicacao]).to be true
    end

    it 'monta a tese com honorário formatado e objeções do playbook' do
      thesis = create(:thesis, account: account, honorario_percentual: 30, honorario_n_mensalidades: 3,
                               honorario_na_tabela: true)
      create(:thesis_item, thesis: thesis, section: 'objecao', title: 'É caro', content: 'Só paga se ganhar.')
      lead = create(:lead, account: account, lead_stage: stage, thesis: thesis)

      tese = described_class.new(lead: lead).perform[:tese]

      expect(tese[:name]).to eq(thesis.name)
      expect(tese[:honorario_text]).to eq('30% dos atrasados + 3 benefícios (cada um de pelo menos 1 salário mínimo)')
      expect(tese[:objecoes]).to eq([{ title: 'É caro', content: 'Só paga se ganhar.' }])
    end

    it 'formata percentual fracionado com vírgula e omite mensalidades zeradas' do
      thesis = create(:thesis, account: account, honorario_percentual: 12.5, honorario_n_mensalidades: 0,
                               honorario_na_tabela: true)
      lead = create(:lead, account: account, lead_stage: stage, thesis: thesis)
      expect(described_class.new(lead: lead).perform[:tese][:honorario_text]).to eq('12,5% dos atrasados')
    end

    it 'expõe a última triagem concluída com viabilidade (registro histórico)' do
      lead = create(:lead, account: account, lead_stage: stage)
      lead.lead_triages.create!(account: account, status: 'done', viability: 'alta')
      last = lead.lead_triages.create!(account: account, status: 'done', viability: 'media', result: 'indício de nexo')

      triagem = described_class.new(lead: lead).perform[:triagem]

      expect(triagem[:id]).to eq(last.id)
      expect(triagem).not_to have_key(:awaiting_human)
      expect(triagem[:result]).to eq('indício de nexo')
    end

    it 'esconde a triagem (recurso aposentado) quando a última não concluiu com viabilidade' do
      lead = create(:lead, account: account, lead_stage: stage)
      lead.lead_triages.create!(account: account, status: 'done', viability: 'alta')
      lead.lead_triages.create!(account: account, status: 'done', result: 'sem conclusão')

      expect(described_class.new(lead: lead).perform[:triagem]).to be_nil
    end

    it 'mescla atividades e notas na timeline' do
      lead = create(:lead, account: account, lead_stage: stage)
      lead.lead_notes.create!(account: account, body: 'Cliente vai pensar')

      timeline = described_class.new(lead: lead).perform[:timeline]

      expect(timeline.map { |item| item[:type] }).to include('activity', 'note')
      note = timeline.find { |item| item[:type] == 'note' }
      expect(note[:body]).to eq('Cliente vai pensar')
    end

    it 'devolve o histórico completo, mais recente primeiro (a ficha pagina)' do
      lead = create(:lead, account: account, lead_stage: stage)
      12.times do |i|
        travel_to((i + 1).minutes.from_now) do
          lead.lead_activities.create!(account: account, kind: 'stage_changed', to_value: "Etapa #{i}")
        end
      end

      timeline = described_class.new(lead: lead).perform[:timeline]

      expect(timeline.size).to eq(lead.lead_activities.count)
      expect(timeline.map { |item| item[:created_at] }).to eq(timeline.map { |item| item[:created_at] }.sort.reverse)
      expect(timeline.first[:to_value]).to eq('Etapa 11')
    end

    it 'lista tarefas abertas e documentos faltantes do checklist' do
      thesis = create(:thesis, account: account)
      received = create(:thesis_item, thesis: thesis, section: 'documento', title: 'CNIS')
      create(:thesis_item, thesis: thesis, section: 'documento', title: 'Laudo')
      lead = create(:lead, account: account, lead_stage: stage, thesis: thesis,
                           custom_attributes: { 'doc_status' => { received.id.to_s => 'recebido' } })
      create(:lead_task, account: account, lead: lead, title: 'Confirmar reunião')
      done = create(:lead_task, account: account, lead: lead, title: 'Já feita')
      done.update!(completed_at: Time.current)

      pendencias = described_class.new(lead: lead).perform[:pendencias]

      expect(pendencias[:tasks].map { |task| task[:title] }).to eq(['Confirmar reunião'])
      expect(pendencias[:docs_missing]).to eq([{ title: 'Laudo', status: 'pendente' }])
    end

    it 'não quebra em lead sem contato, tese ou triagem' do
      lead = create(:lead, account: account, lead_stage: stage)

      payload = described_class.new(lead: lead).perform

      expect(payload[:triagem]).to be_nil
      expect(payload[:tese]).to be_nil
      expect(payload[:pessoa][:idade]).to be_nil
      expect(payload[:pendencias]).to eq(tasks: [], docs_missing: [])
    end

    # Validar o apto pelo Dossiê (CL-10): a situação do contrato e se QUEM PEDE pode validar.
    it 'traz o contrato apto e se a pessoa que pede pode validar', :aggregate_failures do
      admin = create(:user, account: account, role: :administrator)
      agente = create(:user, account: account, role: :agent)
      lead = create(:lead, account: account, lead_stage: stage)
      lead.update_columns(contrato_limpo_em: Ramon::ContratoApto::VALE_DESDE + 1.day, validacao_desde: Time.current) # rubocop:disable Rails/SkipsModelValidations

      expect(described_class.new(lead: lead, user: admin).perform[:apto])
        .to include(id: lead.id, apto_situacao: 'aguardando', assinatura_conferida: true, apto_pode_validar: true)
      expect(described_class.new(lead: lead, user: agente).perform[:apto]).to include(apto_pode_validar: false)
      expect(described_class.new(lead: lead).perform[:apto]).to include(apto_pode_validar: false)
    end
  end

  describe 'esteira, docs, calculos e reunioes (Ficha)' do
    # A conta já vem semeada com o funil padrão (Leads::SeedDefaultConfigService,
    # 8 etapas incl. 'Novo'/'Negociação') — usamos essas etapas em vez de criar
    # nomes novos, pra não colidir com a uniqueness de lead_stages#name.
    subject(:payload) { described_class.new(lead: lead).perform }

    let(:lead) { create(:lead, account: account, lead_stage: account.lead_stages.find_by!(name: 'Negociação')) }

    it 'monta a esteira ordenada com a etapa atual marcada' do
      esteira = payload[:esteira]
      expect(esteira.map { |e| e[:name] }).to eq(account.lead_stages.order(:position).pluck(:name))
      current = esteira.find { |e| e[:current] }
      expect(current[:name]).to eq('Negociação')
      expect(current[:entered_at]).to eq(lead.stage_entered_at)
    end

    it 'expõe probability e origem do valor estimado em pessoa' do
      lead.update!(custom_attributes: (lead.custom_attributes || {}).merge('valor_estimado' => { 'origem' => 'auto' }))
      expect(payload[:pessoa][:probability]).to eq(75)
      expect(payload[:pessoa][:valor_estimado_origem]).to eq('auto')
    end

    it 'lista calculos e reunioes recentes do lead, com o resumo da ata' do
      reuniao = Reuniao.create!(account: account, user: create(:user, account: account), lead: lead, titulo: 'Fechamento',
                                ata: "## Resumo\nCliente assina amanhã.")
      expect(payload[:reunioes].first).to include(id: reuniao.id, titulo: 'Fechamento', ata_resumo: 'Cliente assina amanhã.')
      expect(payload[:calculos]).to eq([])
    end

    it 'docs traz o checklist completo com status' do
      expect(payload[:docs]).to include(:received, :total, :itens)
    end

    it 'traz o bloco de passagem ao jurídico e o texto único de passagem' do
      expect(payload[:passagem]).to include(:contrato, :advbox, :drive_url, :cnis, :simulacao, :reuniao, :ficha_url)
      expect(payload[:passagem_texto]).to start_with("DOSSIÊ DE PASSAGEM — #{lead.name}")
    end
  end
end
