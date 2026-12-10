require 'rails_helper'

# IA-10: o histórico de todas as automações da conta numa tela só — "o que o hub fez sozinho hoje?" e
# "o que falhou?" — com filtro de status, fluxo e período, sem os ensaios. Só admin, como as execuções por fluxo.
RSpec.describe 'Ramon Automacoes Execucoes API', type: :request do
  let(:account) { create(:account) }
  let(:admin) { create(:user, account: account, role: :administrator) }
  let(:url) { "/api/v1/accounts/#{account.id}/ramon_automacoes_execucoes" }
  let(:grafo) { grafo_linear({ 'tipo' => 'manual' }, ['nota_privada', { 'texto' => 'oi' }]) }
  let(:reunioes) { fluxo_publicado(account, grafo, nome: 'Lembrete de reunião') }
  let(:cadencia) { fluxo_publicado(account, grafo, nome: 'Cadência') }

  def execucao(fluxo, status: 'concluida', ensaio: false, **attrs)
    fluxo.execucoes.create!(account: account, alvo: create(:lead, account: account, name: 'Lead Ficticio'),
                            status: status, ensaio: ensaio, **attrs)
  end

  def lista(**params)
    get url, params: params, headers: admin.create_new_auth_token
    response.parsed_body
  end

  it 'junta as execucoes de todos os fluxos, mais nova primeiro, com o nome do fluxo e sem ensaio', :aggregate_failures do
    antiga = execucao(reunioes, created_at: 2.hours.ago)
    nova = execucao(cadencia, status: 'falhou', erro: 'ADVBOX fora do ar')
    execucao(cadencia, ensaio: true)

    body = lista

    expect(response).to have_http_status(:success)
    expect(body['payload'].pluck('id')).to eq([nova.id, antiga.id])
    expect(body['payload'].first).to include('fluxo_id' => cadencia.id, 'fluxo_nome' => 'Cadência', 'status' => 'falhou',
                                             'erro' => 'ADVBOX fora do ar', 'alvo_nome' => 'Lead Ficticio')
    expect(body['fluxos']).to contain_exactly({ 'id' => reunioes.id, 'nome' => 'Lembrete de reunião' },
                                              { 'id' => cadencia.id, 'nome' => 'Cadência' })
    expect(body['mais']).to be(false)
  end

  it 'filtra por status, fluxo e periodo (24h conta pela ultima atividade, como o "Falharam 24h")', :aggregate_failures do
    falhou_hoje = execucao(cadencia, status: 'falhou')
    execucao(cadencia, status: 'falhou', created_at: 3.days.ago, updated_at: 3.days.ago)
    execucao(reunioes, status: 'falhou')
    execucao(cadencia, status: 'concluida')

    expect(lista(status: 'falhou', fluxo_id: cadencia.id, periodo: '24h')['payload'].pluck('id')).to eq([falhou_hoje.id])
  end

  it 'pagina com antes_de' do
    primeira = execucao(reunioes, created_at: 1.hour.ago)
    segunda = execucao(reunioes)

    expect(lista(antes_de: segunda.id)['payload'].pluck('id')).to eq([primeira.id])
  end

  it 'nao vaza execucao de outra conta' do
    outra = create(:account)
    execucao(reunioes)
    fluxo_publicado(outra, grafo).execucoes.create!(account: outra, alvo: create(:lead, account: outra), status: 'concluida')

    expect(lista['payload'].size).to eq(1)
  end

  it 'agente nao ve' do
    get url, headers: create(:user, account: account, role: :agent).create_new_auth_token

    expect(response).to have_http_status(:unauthorized)
  end
end
