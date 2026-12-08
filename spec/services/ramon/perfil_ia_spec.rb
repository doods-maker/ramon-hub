require 'rails_helper'

RSpec.describe Ramon::PerfilIa do
  # No CI, um reload do Zeitwerk no meio da bateria apaga Ramon::PerfilIa::Gatilhos da classe que o RSpec guardou
  # (NameError em 5 exemplos quando este arquivo cai no mesmo lote do reload); buscar a classe na hora acha a recarregada.
  def described_class = Ramon::PerfilIa

  let(:account) { create(:account) }
  # etapas do seed (Leads::SeedDefaultConfigService) — Novo … Última chance, Fechado, Perdido
  let(:etapa) { ->(label) { account.lead_stages.find_by(label: label) } }
  let(:inbox) { create(:inbox, account: account) }
  let(:conversa) { create(:conversation, account: account, inbox: inbox) }
  let(:tese) { create(:thesis, account: account) }

  def gravar(alvos) = account.update!(settings: { 'ia_atendimento' => alvos })

  it 'sem nada gravado vale o INICIAL (igual a hoje)' do
    perfil = described_class.de(conversa)
    expect([perfil.origem, perfil.alvo, perfil.marcador]).to eq([:padrao, 'padrao', '_inicio'])
    expect(perfil.permissao('logistica')).to eq(:sozinha)
    expect(perfil.permissao('citar_honorario')).to eq(:rascunho)
  end

  it 'quem manda: tese (própria ou o padrão) → caixa só sem tese → padrão' do
    gravar('padrao' => { 'base' => 'cautelosa' }, 'caixas' => { inbox.id.to_s => { 'base' => 'acelerada' } },
           'teses' => { tese.id.to_s => { 'base' => 'equilibrada' } })
    lead = create(:lead, account: account, conversation: conversa)
    expect(described_class.de(conversa).base).to eq('acelerada')
    lead.update!(thesis: tese)
    expect(described_class.de(conversa).alvo).to eq("tese:#{tese.id}")
    account.update!(settings: account.settings.deep_merge('ia_atendimento' => { 'teses' => { tese.id.to_s => nil } }))
    expect(described_class.de(conversa.reload).alvo).to eq('padrao') # tese que segue o padrão não cai na caixa
  end

  it 'marcador em Proposta: na Assinatura a IA só rascunha; marcador na Assinatura: envia sozinha', :aggregate_failures do
    gravar('padrao' => { 'base' => 'cautelosa', 'marcador' => 'fase-negociacao' })
    expect(described_class.de(conversa).estado(etapa['fase-assinatura'])).to eq(:rascunho)
    gravar('padrao' => { 'base' => 'cautelosa', 'marcador' => 'fase-assinatura' })
    expect(described_class.de(conversa).estado(etapa['fase-assinatura'])).to eq(:sozinha)
  end

  it 'estado da Etapa pelo Marcador; Fechado = :fechado; Perdido e Pausa = :pausada' do
    gravar('padrao' => { 'base' => 'equilibrada' }) # marcador = Proposta
    perfil = described_class.de(conversa)
    expect(perfil.estado(etapa['fase-negociacao'])).to eq(:sozinha)
    expect(perfil.estado(etapa['fase-assinatura'])).to eq(:rascunho)
    expect(perfil.estado(account.lead_stages.find_by(is_won: true))).to eq(:fechado)
    expect(perfil.estado(account.lead_stages.find_by(is_lost: true))).to eq(:pausada)
    expect(perfil.estado(nil)).to eq(:sozinha) # sem lead/etapa = 1ª etapa aberta
    conversa.update!(custom_attributes: { 'ia_pausa' => 'pausada' })
    expect(described_class.de(conversa).estado(etapa['fase-novo'])).to eq(:pausada)
  end

  describe 'etapa conduzida pela IA (Documentos)' do
    let(:documentos) { Ramon::EtapasPosVenda.criar!(account).first }
    let(:juridico) { account.lead_stages.find_by!(label: Ramon::EtapaDeGanho::JURIDICO) }

    it 'com a chave ligada, Documentos envia sozinha; Fechado e Jurídico seguem :fechado; Perdido :pausada', :aggregate_failures do
      with_modified_env(RAMON_ETAPA_DOCUMENTOS: 'on') do
        perfil = described_class.de(conversa)
        expect(perfil.estado(documentos)).to eq(:sozinha)
        expect(perfil.estado(juridico)).to eq(:fechado)
        expect(perfil.estado(etapa['fase-fechado'])).to eq(:fechado)
        expect(perfil.estado(account.lead_stages.find_by(is_lost: true))).to eq(:pausada)
        expect(perfil.logistica_sai?(documentos)).to be(true)
      end
    end

    it 'a Pausa manual continua vencendo em Documentos' do
      conversa.update!(custom_attributes: { 'ia_pausa' => 'pausada' })
      with_modified_env(RAMON_ETAPA_DOCUMENTOS: 'on') do
        expect(described_class.de(conversa).estado(documentos)).to eq(:pausada)
      end
    end

    it 'Documentos sem lista gravada: os gatilhos dela, na ordem de GATILHOS; o pendente (irritado) fica fora do prompt' do
      lead = create(:lead, account: account, conversation: conversa)
      lead.update_columns(lead_stage_id: documentos.id) # rubocop:disable Rails/SkipsModelValidations
      gravar('padrao' => { 'base' => 'acelerada' })
      textos = with_modified_env(RAMON_ETAPA_DOCUMENTOS: 'on') { described_class.de(lead.reload).textos_dos_gatilhos }
      expect(textos).to eq(described_class::GATILHOS.values_at(*%w[pediu_pessoa juridica govbr_senha_recebida govbr_codigo
                                                                   govbr_sem_acesso sem_documento]).pluck('texto'))
    end

    it 'os gatilhos de Documentos não entram nas etapas abertas pelos perfis prontos' do
      gravar('padrao' => { 'base' => 'cautelosa' })
      lead = create(:lead, account: account, conversation: conversa, lead_stage: etapa['fase-qualificacao'])
      textos = with_modified_env(RAMON_ETAPA_DOCUMENTOS: 'on') { described_class.de(lead).textos_dos_gatilhos }
      expect(textos).not_to include(*described_class::GATILHOS.values_at(*described_class::Gatilhos::DOCUMENTOS).pluck('texto'))
    end

    it 'com a chave desligada, Documentos é pós-venda como hoje (:fechado)' do
      expect(described_class.de(conversa).estado(documentos)).to eq(:fechado)
    end
  end

  it 'lixo gravado cai na base; marcador desconhecido = _inicio' do
    gravar('padrao' => { 'base' => 'xablau', 'marcador' => 'fase-apagada', 'permissoes' => { 'logistica' => 'x' } })
    perfil = described_class.de(conversa)
    expect(perfil.base).to eq('cautelosa')
    expect(perfil.estado(etapa['fase-novo'])).to eq(:rascunho)
    expect(perfil.permissao('logistica')).to eq(:rascunho) # o da Cautelosa
  end

  it 'etapa sem label tem a chave "id-<id>" e serve de Marcador' do
    account.lead_stages.where('position >= 2').each { |s| s.update!(position: s.position + 1) }
    nova = create(:lead_stage, account: account, position: 2) # depois de Qualificação, sem label
    gravar('padrao' => { 'base' => 'cautelosa', 'marcador' => "id-#{nova.id}" })
    perfil = described_class.de(conversa)
    expect(described_class.chave_da_etapa(nova)).to eq("id-#{nova.id}")
    expect(perfil.estado(nova)).to eq(:sozinha)
    expect(perfil.estado(etapa['fase-negociacao'])).to eq(:rascunho)
  end

  it 'cfg salvo com marcador de etapa tirada (E3) é lido como Proposta', :aggregate_failures do
    gravar('padrao' => { 'base' => 'equilibrada', 'marcador' => 'fase-reuniao-agendada' })
    perfil = described_class.de(conversa)
    expect(perfil.marcador).to eq('fase-negociacao')
    expect(perfil.nome).to eq('Equilibrada')
    expect(perfil.estado(etapa['fase-negociacao'])).to eq(:sozinha)
  end

  it 'nunca tira as Tools da ação; direto? exige sozinha E Etapa antes do Marcador' do
    gravar('padrao' => { 'base' => 'cautelosa', 'marcador' => '_fim', 'permissoes' => { 'marcar_reuniao' => 's' } })
    lead = create(:lead, account: account, conversation: conversa, lead_stage: etapa['fase-qualificacao'])
    perfil = described_class.de(lead)
    expect(perfil.tools_bloqueadas).to contain_exactly('simular_honorario', 'preparar_contrato_zapsign')
    expect(perfil.direto?('marcar_reuniao')).to be(true)
    expect(perfil.direto?('mover_etapa')).to be(false)
  end

  describe '.decidir' do
    def d(perfil, **)
      described_class.decidir(perfil, etapa: etapa['fase-novo'], tools_usadas: [], logistica: nil, handoff: false,
                                      falhou: false, fora_do_horario: false, **)
    end
    let(:equilibrada) { gravar('padrao' => { 'base' => 'equilibrada' }) && described_class.de(conversa) }
    let(:inicial) { described_class.de(conversa) }

    it 'antes do Marcador sai; Tool de texto em rascunho segura a resposta toda' do
      expect(d(equilibrada)).to eq([:envia, 'antes_do_marcador'])
      expect(d(equilibrada, tools_usadas: ['simular_honorario'])).to eq([:rascunho, 'acao:citar_honorario'])
      expect(d(equilibrada, tools_usadas: ['mover_etapa'])).to eq([:envia, 'antes_do_marcador'])
    end

    it 'depois do Marcador: só logística, só com logistica sozinha, e Tool de texto é teto' do
      depois = etapa['fase-negociacao']
      expect(d(equilibrada, etapa: depois, logistica: true)).to eq([:envia, 'logistica'])
      expect(d(equilibrada, etapa: depois, logistica: nil)).to eq([:rascunho, 'depois_do_marcador'])
      expect(d(equilibrada, etapa: depois, logistica: true, tools_usadas: ['solicitar_documento']))
        .to eq([:rascunho, 'acao:pedir_documentos'])
    end

    it 'INICIAL = piloto limitado de hoje' do
      expect(d(inicial, logistica: true)).to eq([:envia, 'logistica'])
      expect(d(inicial, logistica: false)).to eq([:rascunho, 'depois_do_marcador'])
      expect(d(inicial, handoff: true, falhou: true)).to eq([:envia, 'handoff'])
      expect(d(inicial, logistica: true, fora_do_horario: true)).to eq([:envia, 'logistica'])
    end

    it 'pausa rascunho, Fechado, fora do horário em rascunho e falha de Tool viram rascunho' do
      conversa.update!(custom_attributes: { 'ia_pausa' => 'rascunho' })
      expect(d(described_class.de(conversa), handoff: true)).to eq([:rascunho, 'pausa'])
      conversa.update!(custom_attributes: {})
      expect(d(equilibrada, etapa: account.lead_stages.find_by(is_won: true))).to eq([:rascunho, 'fechado'])
      gravar('padrao' => { 'base' => 'cautelosa', 'marcador' => '_fim' })
      expect(d(described_class.de(conversa), fora_do_horario: true)).to eq([:rascunho, 'fora_do_horario'])
      expect(d(equilibrada, falhou: true)).to eq([:rascunho, 'ferramenta_falhou'])
    end
  end

  describe 'andamento do escritório (caixa portaria, meu_processo)' do
    let(:inbox) { create(:inbox, account: account, portaria_enabled: true) }
    let(:ganho) { account.lead_stages.find_by(is_won: true) }

    before { conversa.update!(additional_attributes: { Ramon::MenuEscritorio::CHAVE => 'meu_processo' }) }

    def turno(perfil, fora_do_horario: false)
      described_class.decidir(perfil, etapa: ganho, tools_usadas: [], logistica: nil, handoff: false, falhou: false,
                                      fora_do_horario: fora_do_horario)
    end

    it 'sai direto com lead ganho' do
      create(:lead, account: account, conversation: conversa, lead_stage: ganho)

      expect(turno(described_class.de(conversa.reload))).to eq([:envia, 'antes_do_marcador'])
    end

    it 'sai direto fora do horário mesmo com permissão rascunho' do
      gravar('padrao' => { 'permissoes' => { 'fora_do_horario' => 'r' } })

      expect(turno(described_class.de(conversa), fora_do_horario: true).first).to eq(:envia)
    end

    it 'pausa manual ainda segura' do
      conversa.update!(custom_attributes: { 'ia_pausa' => 'rascunho' })

      expect(turno(described_class.de(conversa))).to eq([:rascunho, 'pausa'])
    end
  end

  # O que o ResponseBuilderJob usa: a decisão do turno com a resposta do agente, o rastro e o carimbo.
  describe '#decidir_turno, #rastro e #carimbo' do
    before { gravar('padrao' => { 'base' => 'equilibrada' }) }

    it 'decide com a Etapa do início do turno, as Tools e a falha da resposta' do
      lead = create(:lead, account: account, conversation: conversa, lead_stage: etapa['fase-qualificacao'])
      perfil = described_class.de(conversa)
      lead.update!(lead_stage: etapa['fase-assinatura']) # o lead anda durante o turno
      expect(perfil.decidir_turno({ 'response' => 'oi' }, logistica: nil, handoff: false)).to eq([:envia, 'antes_do_marcador'])
      expect(perfil.decidir_turno({ 'tools_usadas' => ['simular_honorario'] }, logistica: nil, handoff: false))
        .to eq([:rascunho, 'acao:citar_honorario'])
      expect(perfil.decidir_turno({ 'ferramenta_falhou' => true }, logistica: nil, handoff: false)).to eq([:rascunho, 'ferramenta_falhou'])
      expect(perfil.decidir_turno(nil, logistica: nil, handoff: true)).to eq([:envia, 'handoff'])
    end

    it 'rastro e carimbo dizem de qual perfil, alvo e Etapa veio a mensagem' do
      create(:lead, account: account, conversation: conversa, lead_stage: etapa['fase-qualificacao'])
      perfil = described_class.de(conversa)
      expect(perfil.rastro(nil)).to eq('alvo' => 'padrao', 'etapa' => 'fase-qualificacao', 'handoff' => false)
      expect(perfil.carimbo(true)['ramon_piloto']).to include('perfil' => 'Equilibrada', 'alvo' => 'padrao',
                                                              'etapa' => 'fase-qualificacao', 'handoff' => true, 'em' => kind_of(String))
    end

    it 'sem lead, o rastro carimba a 1ª Etapa aberta (a mesma que a decisão usa)' do
      expect(described_class.de(conversa).rastro(false)).to include('etapa' => 'fase-novo')
    end
  end

  # Pausa da conversa pelo roteiro/Perdido: a 1ª de antes guardada vale até o restaurar (como o MODO_ANTES de hoje).
  describe '.pausar e .restaurar_pausa' do
    it 'guarda a de antes uma vez só; restaurar devolve e apaga a chave; sem nada guardado, nil' do
      expect(described_class.restaurar_pausa(conversa)).to be_nil
      described_class.pausar(conversa, 'rascunho')
      described_class.pausar(conversa, 'pausada')
      expect(conversa.reload.custom_attributes).to include('ia_pausa' => 'pausada', 'ia_pausa_antes_roteiro' => nil)

      expect(described_class.restaurar_pausa(conversa)).to be(true)
      expect(conversa.reload.custom_attributes).not_to have_key('ia_pausa')
      expect(conversa.custom_attributes).not_to have_key('ia_pausa_antes_roteiro')
    end

    it 'a Pausa de antes volta; pausar com nil tira a Pausa e ainda guarda a de antes' do
      conversa.update!(custom_attributes: { 'ia_pausa' => 'rascunho', 'outro' => 1 })
      described_class.pausar(conversa, nil)
      expect(conversa.reload.custom_attributes).to eq('outro' => 1, 'ia_pausa_antes_roteiro' => 'rascunho')

      described_class.restaurar_pausa(conversa)
      expect(conversa.reload.custom_attributes).to eq('outro' => 1, 'ia_pausa' => 'rascunho')
    end
  end

  describe '#textos_dos_gatilhos' do
    let(:textos) { described_class::GATILHOS.slice(*%w[pediu_pessoa juridica outra_area fora_do_tema honorario_de_novo nao_le]) }

    def perfil_em_qualificacao
      lead = create(:lead, account: account, conversation: conversa, lead_stage: etapa['fase-qualificacao'])
      described_class.de(lead)
    end

    it 'Cautelosa em Qualificação: os 6 textos aprovados, na ordem de GATILHOS (pendentes ficam de fora)' do
      gravar('padrao' => { 'base' => 'cautelosa' })
      expect(perfil_em_qualificacao.textos_dos_gatilhos).to eq(textos.values.pluck('texto'))
      expect(described_class::GATILHOS.except(*described_class::Gatilhos::DOCUMENTOS).values.pluck('texto').compact.size).to eq(6)
    end

    it 'Acelerada não tem honorario_de_novo nem nao_le' do
      gravar('padrao' => { 'base' => 'acelerada' })
      perfil = perfil_em_qualificacao
      quatro = described_class::GATILHOS.values_at('pediu_pessoa', 'juridica', 'outra_area', 'fora_do_tema')
      expect(perfil.textos_dos_gatilhos).to eq(quatro.pluck('texto'))
    end

    it 'lista da Etapa gravada no cfg manda; valor fora de GATILHOS cai; gatilho sem texto não vira linha' do
      gravar('padrao' => { 'base' => 'cautelosa', 'gatilhos' => { 'fase-qualificacao' => %w[xablau irritado juridica] } })
      expect(perfil_em_qualificacao.textos_dos_gatilhos).to eq([described_class::GATILHOS.dig('juridica', 'texto')])
    end

    it 'o seed do Atendimento não repete nas diretrizes os textos que viraram gatilho e mantém o resto da linha dividida' do
      yml = YAML.load_file(Rails.root.join('db/seeds/ramon/inteligencia/assistentes.yml'))
      diretrizes = yml['assistentes'].find { |a| a['name'] == 'Atendimento' }['response_guidelines']
      expect(diretrizes & described_class::GATILHOS.values.pluck('texto').compact).to be_empty
      expect(diretrizes.join).not_to include('falar com uma pessoa/advogado', 'decisão jurídica sobre o caso concreto')
      expect(diretrizes).to include(a_string_starting_with('Se o lead disser que quer contratar, siga a skill Fechar contrato'))
    end
  end

  describe '.textos_do_turno' do
    it 'Testar sem conversa: os gatilhos do padrão na 1ª Etapa aberta; com conversa, os do perfil dela' do
      gravar('padrao' => { 'base' => 'cautelosa', 'gatilhos' => { 'fase-novo' => %w[juridica] } },
             'teses' => { tese.id.to_s => { 'base' => 'cautelosa', 'gatilhos' => { 'fase-novo' => %w[pediu_pessoa] } } })
      expect(described_class.textos_do_turno(nil, account)).to eq([described_class::GATILHOS.dig('juridica', 'texto')])
      create(:lead, account: account, conversation: conversa, thesis: tese, lead_stage: etapa['fase-novo'])
      expect(described_class.textos_do_turno(conversa, account)).to eq([described_class::GATILHOS.dig('pediu_pessoa', 'texto')])
    end
  end

  describe '.com_ia?' do
    it 'caixa sem assistente não tem IA' do
      expect(described_class.com_ia?(inbox)).to be(false)
    end
  end

  # ResponseBuilderJob: Pausa ou Perdido não gasta LLM e a conversa pendente cai na fila humana.
  describe '#entregar_se_pausada!' do
    let(:conversa) { create(:conversation, account: account, inbox: inbox, status: :pending) }

    it 'pausada: abre a conversa (bot_handoff!) e devolve true; sem Pausa: false e segue pendente' do
      expect(described_class.de(conversa).entregar_se_pausada!).to be(false)
      expect(conversa.reload.status).to eq('pending')

      conversa.update!(custom_attributes: { 'ia_pausa' => 'pausada' })
      expect(described_class.de(conversa).entregar_se_pausada!).to be(true)
      expect(conversa.reload.status).to eq('open')
    end

    it 'lead em Perdido também entrega' do
      create(:lead, account: account, conversation: conversa, lead_stage: account.lead_stages.find_by(is_lost: true))
      expect(described_class.de(conversa).entregar_se_pausada!).to be(true)
      expect(conversa.reload.status).to eq('open')
    end
  end

  # Atraso da resposta e aviso de cota estourada (HookExecutionService) seguem a regra do envio de logística/handoff do job.
  describe '#logistica_sai_agora?' do
    it 'fora do horário com a permissão em rascunho, logística e handoff não saem sozinhos' do
      gravar('padrao' => { 'base' => 'cautelosa' }) # fora_do_horario 'r'; sem lead = antes do Marcador
      perfil = described_class.de(conversa)
      allow(Ramon::HorarioComercial).to receive(:aberto?).and_return(false)
      expect(perfil.decidir_turno(nil, logistica: true, handoff: true)).to eq([:rascunho, 'fora_do_horario'])
      expect(perfil.logistica_sai_agora?(handoff: true)).to be(false)
      expect(perfil.logistica_sai_agora?).to be(false)

      allow(Ramon::HorarioComercial).to receive(:aberto?).and_return(true)
      expect(perfil.logistica_sai_agora?(handoff: true)).to be(true)
      expect(perfil.logistica_sai_agora?).to be(true)
    end

    it 'INICIAL (fora do horário sozinha) sai mesmo de madrugada; Pausa rascunho nunca' do
      allow(Ramon::HorarioComercial).to receive(:aberto?).and_return(false)
      expect(described_class.de(conversa).logistica_sai_agora?(handoff: true)).to be(true)
      conversa.update!(custom_attributes: { 'ia_pausa' => 'rascunho' })
      expect(described_class.de(conversa).logistica_sai_agora?).to be(false)
    end
  end
end
