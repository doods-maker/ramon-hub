require 'rails_helper'

# Rede de proteção da atualização do Chatwoot: quem vê o quê, por cada caminho que lista conversas.
# A regra é uma só (ADR 0004 e ADR 0011), mas o oficial mexe em cada caminho separadamente; por isso o cruzamento
# caminho × pessoa. Se um caminho deixar de passar pela regra, falha aqui, e não na tela de uma advogada.
RSpec.describe 'Acesso às conversas por papel' do # rubocop:disable RSpec/DescribeClass
  let(:account) { create(:account) }
  let(:escritorio) { create(:inbox, account: account, portaria_enabled: true) }
  let(:time) { create(:team, account: account) }

  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:recepcao) { create(:user, account: account, role: :agent) }
  let(:advogada) { create(:user, account: account, role: :agent) }
  let(:colega) { create(:user, account: account, role: :agent) }
  let(:estranha) { create(:user, account: account, role: :agent) }

  let(:da_advogada) { create(:conversation, account: account, inbox: escritorio, assignee: advogada) }
  let(:da_colega) { create(:conversation, account: account, inbox: escritorio, assignee: colega) }
  let(:do_time) { create(:conversation, account: account, inbox: escritorio, team: time) }
  let(:interna) do
    Ramon::Equipe.sincronizar(account, criar: true)
    Ramon::Equipe.conversa_1a1(account, colega, recepcao)
  end

  before do
    Current.account = account
    create(:inbox_member, user: recepcao, inbox: escritorio)
    create(:team_member, user: advogada, team: time)
    # Ser membro da caixa Equipe, sozinho, não dá acesso à conversa interna dos outros.
    create(:inbox_member, user: advogada, inbox: interna.inbox)
    [da_advogada, da_colega, do_time, interna].each { |conversa| conversa.update!(label_list: ['caso']) }
  end

  after { Current.reset }

  def pela_etiqueta(user)
    filtro = { attribute_key: 'labels', filter_operator: 'equal_to', values: ['caso'], query_operator: nil, custom_attribute_type: '' }
    Conversations::FilterService.new({ payload: [filtro.with_indifferent_access] }, user, account).perform
  end

  def pela_lista(user, **filtros)
    ConversationFinder.new(user, { status: 'all', assignee_type: 'all' }.merge(filtros)).perform
  end

  {
    'lista "Todas"' => ->(user) { pela_lista(user) },
    'caixa do escritório aberta' => ->(user) { pela_lista(user, inbox_id: escritorio.id) },
    'lista por etiqueta' => ->(user) { pela_lista(user, labels: ['caso']) },
    'busca avançada por etiqueta' => ->(user) { pela_etiqueta(user) }
  }.each do |caminho, listar|
    describe "na #{caminho}" do
      define_method(:resultado) { |user| instance_exec(user, &listar) }
      define_method(:vistas) { |user| resultado(user)[:conversations].to_a }

      it 'advogada de fora da caixa vê a atribuída a ela e a do time dela, e mais nenhuma', :aggregate_failures do
        expect(vistas(advogada)).to contain_exactly(da_advogada, do_time)
        expect(resultado(advogada)[:count][:all_count]).to eq(2)
      end

      it 'recepção, membro da caixa, vê todas as do escritório' do
        expect(vistas(recepcao)).to include(da_advogada, da_colega, do_time)
      end

      it 'administrador vê todas as do escritório' do
        expect(vistas(admin)).to include(da_advogada, da_colega, do_time)
      end

      it 'quem não tem vínculo não vê nada', :aggregate_failures do
        expect(vistas(estranha)).to be_empty
        expect(resultado(estranha)[:count][:all_count]).to eq(0)
      end
    end
  end

  it 'conversa interna da Equipe só abre para quem participa e para o administrador', :aggregate_failures do
    na_equipe = ->(user) { pela_lista(user, inbox_id: interna.inbox_id)[:conversations].to_a }

    expect(na_equipe.call(colega)).to include(interna)
    expect(na_equipe.call(admin)).to include(interna)
    expect(na_equipe.call(advogada)).not_to include(interna)
    expect(na_equipe.call(estranha)).not_to include(interna)
  end

  it 'conversa interna da Equipe não se mistura na lista "Todas", nem para quem participa', :aggregate_failures do
    [colega, admin, advogada].each { |user| expect(pela_lista(user)[:conversations].to_a).not_to include(interna) }
  end
end
