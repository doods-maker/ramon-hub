require 'rails_helper'

RSpec.describe 'Ramon Registro de ações API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator, name: 'Ana Gestora') }
  let(:agente) { create(:user, account: account, role: :agent, name: 'Bruno SDR') }
  let(:url) { "/api/v1/accounts/#{account.id}/ramon_registro_acoes" }
  let(:qualificacao) { account.lead_stages.find_by(name: 'Qualificação') }
  let(:negociacao) { account.lead_stages.find_by(name: 'Negociação') }
  let(:contato) { create(:contact, account: account, name: 'Maria Souza') }
  let!(:lead) { create(:lead, account: account, name: 'Maria — auxílio-acidente', contact: contato, lead_stage: qualificacao) }

  def listar(params = {}, user = admin)
    get url, params: params, headers: user.create_new_auth_token, as: :json
    response.parsed_body
  end

  before do
    Audited.audit_class.as_user(admin) { lead.update!(lead_stage: negociacao) }
    Audited.audit_class.as_user(agente) { create(:conversation, account: account, contact: contato).update!(assignee: agente) }
    # com o enterprise, as caixas que a factory cria também entram na trilha; aqui só atrapalham
    Audited.audit_class.where(auditable_type: 'Inbox').delete_all
  end

  it 'gestor vê quem fez o quê, com nomes no lugar dos ids', :aggregate_failures do
    registros = listar['registros']
    linha = registros.find { |registro| registro['modelo'] == 'Lead' }

    expect(registros.pluck('tipo')).to include('lead', 'conversa')
    expect(linha['quem']).to eq('id' => admin.id, 'nome' => 'Ana Gestora')
    expect(linha['mudancas']['lead_stage_id']).to eq(%w[Qualificação Negociação])
    expect(linha['alvo']).to include('lead_id' => lead.id, 'contato_id' => contato.id)
    expect(registros.find { |registro| registro['modelo'] == 'Conversation' }['mudancas']).to eq('assignee_id' => [nil, 'Bruno SDR'])
  end

  it 'referência que não existe mais: rótulo legível por tipo, nunca "#id"', :aggregate_failures do
    Audited.audit_class.create!(auditable: lead, associated: account, action: 'update',
                                audited_changes: { 'lead_stage_id' => [999_999, negociacao.id], 'sdr_id' => [nil, 888_888] })

    linha = listar(tipo: 'lead')['registros'].find { |registro| registro['mudancas'].key?('sdr_id') }
    expect(linha['mudancas']['lead_stage_id']).to eq(['stage removed', 'Negociação'])
    expect(linha['mudancas']['sdr_id']).to eq([nil, 'person removed'])
    Ramon::RegistroAcoes::REFERENCIAS.values.uniq.product(%i[en pt_BR]).each do |modelo, locale|
      expect(I18n.t("ramon_registro.removido.#{modelo.underscore.tr('/', '_')}", locale: locale, raise: true)).to be_present
    end
  end

  it 'agente não vê o registro' do
    get url, headers: agente.create_new_auth_token, as: :json

    expect(response).to have_http_status(:unauthorized)
  end

  it 'filtra por tipo, pessoa, nome e período', :aggregate_failures do
    expect(listar(tipo: 'conversa')['registros'].pluck('modelo')).to eq(['Conversation'])
    expect(listar(user_id: agente.id)['registros'].pluck('modelo')).to eq(['Conversation'])
    expect(listar(q: 'souza')['total']).to eq(2)
    expect(listar(q: 'auxílio')['registros'].pluck('modelo')).to eq(['Lead'])
    expect(listar(desde: 1.day.from_now.to_date.iso8601)['total']).to eq(0)
    expect(listar(ate: 1.day.from_now.to_date.iso8601, q: 'souza')['total']).to eq(2)
  end

  it 'pagina de 50 em 50 e exporta tudo com todos=1', :aggregate_failures do
    50.times do
      Audited.audit_class.create!(auditable: lead, associated: account, action: 'update', audited_changes: { 'value' => %w[100.0 200.0] })
    end

    expect(listar(tipo: 'lead')['registros'].size).to eq(50)
    expect(listar(tipo: 'lead', page: 2)['registros'].size).to eq(1)
    expect(listar(tipo: 'lead')['total']).to eq(51)
    expect(listar(tipo: 'lead', todos: 1)['registros'].size).to eq(51)
  end

  it 'acesso: mostra a troca de papel e esconde a disponibilidade', :aggregate_failures do
    account_user = agente.account_users.first
    [{ 'role' => [0, 1] }, { 'availability' => [0, 1] }].each do |mudancas|
      Audited.audit_class.create!(auditable: account_user, associated: account, action: 'update', audited_changes: mudancas)
    end

    registros = listar(tipo: 'acesso')['registros']
    expect(registros.map { |registro| registro['mudancas'].keys }).to include(['role'])
    expect(registros.map { |registro| registro['mudancas'].keys }).not_to include(['availability'])
    expect(registros.find { |registro| registro['mudancas'].key?('role') }['alvo']).to eq('nome' => 'Bruno SDR')
  end

  it 'conversa: quem viu o CPF inteiro aparece com o cliente ADVBOX e sem mudanças', :aggregate_failures do
    conversa = create(:conversation, account: account, contact: contato)
    Current.user = agente
    allow(Ramon::AdvboxClient).to receive(:customer).with(9).and_return({ 'identification' => '11144477735' })
    Ramon::CpfDoCliente.revelar(conversa, 9)
    Current.reset

    linha = listar(tipo: 'conversa')['registros'].find { |registro| registro['acao'] == 'ver_cpf' }
    expect(linha).to include('modelo' => 'Conversation', 'comentario' => 'advbox_cliente:9', 'mudancas' => {},
                             'quem' => { 'id' => agente.id, 'nome' => 'Bruno SDR' })
    expect(linha['alvo']).to include('conversa' => conversa.display_id, 'nome' => 'Maria Souza')
  end

  it 'a anonimização continua funcionando e aparece com o contato já anonimizado', :aggregate_failures do
    delete "/api/v1/accounts/#{account.id}/contacts/#{contato.id}", headers: admin.create_new_auth_token, as: :json
    expect(response).to have_http_status(:ok)

    linha = listar(tipo: 'contato')['registros'].first
    expect(linha).to include('comentario' => 'anonimizado', 'quem' => { 'id' => admin.id, 'nome' => 'Ana Gestora' })
    expect(linha['alvo']).to eq('contato_id' => contato.id, 'nome' => "Titular anonimizado ##{contato.id}")
  end

  it 'tipo peticao: petição e arquivos do pacote, com nomes no lugar dos ids', :aggregate_failures do
    peticao = Audited.audit_class.as_user(admin) do
      account.peticoes.create!(criado_por: admin, responsavel: admin, inicial: true, tribunal: 'tjsc').tap do |p|
        p.update!(responsavel: agente)
        p.arquivos.create!(nome: 'Laudo.pdf', tipo: 'laudo_medico', posicao: 1, origem: 'upload', tamanho: 10).destroy!
      end
    end

    registros = listar(tipo: 'peticao')['registros']
    expect(registros.pluck('tipo').uniq).to eq(['peticao'])
    expect(registros.pluck('modelo', 'acao')).to contain_exactly(%w[Peticao create], %w[Peticao update], %w[PeticaoArquivo create],
                                                                 %w[PeticaoArquivo destroy])
    edicao = registros.find { |registro| registro['modelo'] == 'Peticao' && registro['acao'] == 'update' }
    expect(edicao['mudancas']).to eq('responsavel_id' => ['Ana Gestora', 'Bruno SDR'])
    expect(edicao['alvo']).to eq('nome' => "Petição ##{peticao.id}")
    expect(registros.find { |registro| registro['acao'] == 'destroy' }['alvo']).to eq('nome' => "Petição ##{peticao.id}", 'arquivo' => 'Laudo.pdf')
  end

  # No CI a Account não é auditada (enterprise/): as linhas vêm como o enterprise grava.
  it 'tipo ia: só as mudanças do Perfil da IA, com o que mudou em cada alvo', :aggregate_failures do
    tese = create(:thesis, account: account, name: 'BPC/LOAS')
    perfil = lambda do |valor|
      { 'ia_atendimento' => { 'teses' => { tese.id.to_s => { 'base' => 'cautelosa', 'permissoes' => { 'marcar_reuniao' => valor } } } } }
    end
    # a 3ª muda o settings mas não o que a IA faz (padrão gravado = o INICIAL, como a migração): sem frase, não aparece
    inicial = { 'ia_atendimento' => { 'padrao' => Ramon::PerfilIa::INICIAL } }
    [[perfil.call('r'), perfil.call('s')], [{ 'auto_resolve_after' => nil }, { 'auto_resolve_after' => 60 }], [{}, inicial]].each do |antes, depois|
      Audited.audit_class.create!(auditable: account, associated: account, action: 'update', user: admin,
                                  audited_changes: { 'settings' => [antes, depois] })
    end

    registros = listar(tipo: 'ia')['registros']
    expect(registros.size).to eq(1)
    expect(registros.first).to include('tipo' => 'ia', 'modelo' => 'Account', 'mudancas' => {}, 'alvo' => nil,
                                       'quem' => { 'id' => admin.id, 'nome' => 'Ana Gestora' })
    expect(registros.first['ia']).to eq([{ 'alvo' => "tese:#{tese.id}", 'nome_alvo' => 'BPC/LOAS', 'campo' => 'permissao',
                                           'acao_ou_etapa' => 'marcar_reuniao', 'de' => 'rascunho', 'para' => 'sozinha' }])
    expect(listar['registros'].count { |registro| registro['tipo'] == 'ia' }).to eq(1)
  end

  # No CI não há enterprise/: Inbox, Team, membros, Account e User não são auditados; as linhas vêm como o enterprise grava.
  describe 'tipo configuracao' do
    let(:inbox) { create(:inbox, account: account, name: 'Escritório') }
    let(:team) { create(:team, account: account, name: 'recepção') }

    def gravar(atributos)
      Audited.audit_class.create!({ associated: account, action: 'update' }.merge(atributos))
    end

    before do
      gravar(auditable: inbox, user: admin, audited_changes: { 'name' => %w[Antiga Escritório] })
      gravar(auditable_type: 'InboxMember', auditable_id: 999_001, action: 'destroy',
             audited_changes: { 'id' => 999_001, 'user_id' => agente.id, 'inbox_id' => inbox.id })
      gravar(auditable_type: 'TeamMember', auditable_id: 999_002, action: 'create', user: admin,
             audited_changes: { 'id' => 999_002, 'user_id' => agente.id, 'team_id' => team.id })
      gravar(auditable: account, user: admin, audited_changes: { 'settings' => [{}, { 'auto_resolve_after' => 60 }] })
      # job mexendo na conta (sem pessoa, fora das colunas de configuração): não é configuração
      gravar(auditable: account, audited_changes: { 'custom_attributes' => [{}, { 'contador' => 1 }] })
      # chave do settings sem rótulo (estado interno do fork), mesmo com pessoa: fora
      gravar(auditable: account, user: admin, audited_changes: { 'settings' => [{}, { 'estado_interno' => 1 }] })
      # caixa renomeada pelo sistema (ex.: reautorização do WhatsApp), sem pessoa: fora
      gravar(auditable: inbox, audited_changes: { 'name' => %w[Escritório Escritório2] })
      # chave da IA que passa de ausente para null: o SQL diz que é IA (uma fonte só), nunca configuração
      gravar(auditable: account, user: admin, audited_changes: { 'settings' => [{}, { 'ia_limites' => nil }] })
    end

    it 'caixas, times, quem entrou e saiu deles e a configuração da conta', :aggregate_failures do
      registros = listar(tipo: 'configuracao')['registros']
      por_modelo = registros.index_by { |registro| registro['modelo'] }

      expect(registros.pluck('tipo').uniq).to eq(['configuracao'])
      expect(registros.pluck('modelo', 'acao')).to contain_exactly(%w[Inbox update], %w[InboxMember destroy], %w[TeamMember create],
                                                                   %w[Account update])
      expect(por_modelo['Inbox']['alvo']).to eq('nome' => 'Escritório')
      expect(por_modelo['InboxMember']['alvo']).to eq('nome' => 'Bruno SDR', 'caixa' => 'Escritório')
      expect(por_modelo['TeamMember']['alvo']).to eq('nome' => 'Bruno SDR', 'time' => 'recepção')
      expect(por_modelo['Account']).to include('alvo' => nil, 'mudancas' => {}, 'campos' => ['auto_resolve_after'])
      expect(registros.pluck('modelo', 'objeto')).to include(%w[Inbox CAIXA], %w[InboxMember CAIXA_MEMBRO], %w[TeamMember TIME_MEMBRO])
    end

    it 'a tela recebe a lista de tipos do servidor' do
      expect(listar['tipos']).to eq(Ramon::RegistroAcoes::TIPOS.keys)
    end

    it 'a configuração da conta não entra como mudança da IA' do
      expect(listar(tipo: 'ia')['registros']).to be_empty
    end
  end

  it 'tipo entradas: quem entrou e saiu do hub, também no filtro por pessoa', :aggregate_failures do
    # o enterprise grava a entrada sem user_type: quem fez é a própria pessoa (o auditable)
    %w[sign_in sign_out].each do |acao|
      Audited.audit_class.create!(auditable: agente, associated: account, action: acao, user_id: agente.id)
    end

    registros = listar(tipo: 'entradas')['registros']
    expect(registros.pluck('tipo', 'modelo', 'acao')).to contain_exactly(%w[entradas User sign_in], %w[entradas User sign_out])
    expect(registros.pluck('quem').uniq).to eq([{ 'id' => agente.id, 'nome' => 'Bruno SDR' }])
    expect(registros.pluck('alvo').uniq).to eq([nil])
    expect(listar(user_id: agente.id)['registros'].pluck('modelo')).to include('User', 'Conversation')
  end

  it 'tipo ia: a troca de quem atende na etapa de ganho aparece com o nome da etapa (IA-06)', :aggregate_failures do
    ganho = account.lead_stages.find_by(is_won: true)
    ganho.update_column(:captain_assistant_id, 5) # rubocop:disable Rails/SkipsModelValidations
    Audited.audit_class.as_user(admin) { ganho.update!(captain_assistant_id: nil) }

    registro = listar(tipo: 'ia')['registros'].find { |r| r['modelo'] == 'LeadStage' }
    expect(registro).to include('tipo' => 'ia', 'acao' => 'update', 'alvo' => { 'nome' => ganho.name })
    expect(registro['mudancas']).to eq('captain_assistant_id' => ['assistant removed', nil])
  end

  # IA-02: apagar e restaurar skill ficam no Histórico da IA. Depende do enterprise (o CI FOSS remove a pasta).
  it 'tipo ia: skill apagada e restaurada aparecem com o nome da skill', :aggregate_failures, if: ChatwootApp.enterprise? do
    skill = create(:captain_scenario, account: account, assistant: create(:captain_assistant, account: account), title: 'Vou pensar')
    id = skill.id
    Audited.audit_class.as_user(admin) do
      skill.destroy!
      Captain::Scenario.restaurar!(id, 'account_id' => account.id, 'assistant_id' => skill.assistant_id)
    end

    registros = listar(tipo: 'ia')['registros'].select { |r| r['modelo'] == 'Captain::Scenario' }
    expect(registros.pluck('acao')).to eq(%w[restaurar destroy])
    expect(registros.map { |r| r['alvo'] }).to all(eq('nome' => 'Vou pensar'))
  end
end
