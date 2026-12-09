require 'rails_helper'

# GL-17: o fluxo "SLA da 1ª resposta" no calendário único (Ramon::Expediente, seg–sex 07h–21h).
RSpec.describe Ramon::Fluxos::SlaNoExpediente do
  def described_class = Ramon::Fluxos::SlaNoExpediente

  let(:account) { create(:account) }
  let(:antigo) do
    { 'campo' => 'status', 'operador' => 'em_horario_comercial', 'valor' => '', 'dias' => (0..6).to_a, 'inicio' => 7, 'fim' => 21 }
  end
  # O desenho publicado antes do GL-17: SLA da caixa, Se 7h–21h todo dia, escalada de 60 min corridos.
  let(:grafo_antigo) do
    grafo_linear({ 'tipo' => 'conversa_criada' }, ['esperar', { 'desde' => 'conversa', 'prazo' => 'sla_caixa' }],
                 ['se', { 'juncao' => 'e', 'condicoes' => [antigo] }],
                 ['esperar', { 'desde' => 'conversa', 'quantidade' => 60, 'unidade' => 'minutos' }],
                 ['avisar_sino', { 'para' => 'gestores', 'texto' => 'Lead aguardando 1ª resposta há 60 min: {nome_completo}' }])
  end
  let!(:fluxo) { fluxo_publicado(account, grafo_antigo, sistema_chave: 'sla_primeira_resposta', modo: 'normal') }

  def publicados = fluxo.reload.versao_publicada.grafo['nos'].index_by { |n| n['id'] }

  it 'o fluxo criado pelo semear já nasce no expediente (nada a republicar)' do
    fluxo.destroy!
    Ramon::Fluxos::Migracao.semear(account, 'sla')

    expect(described_class.republicar!(account)[:status]).to eq(:ja_no_expediente)
  end

  it 'republica no expediente: esperas, Se, escalada max(60, SLA + 15) e o sino com {escalada_minutos}', :aggregate_failures do
    expect(described_class.republicar!(account)[:status]).to eq(:republicado)

    nos = publicados
    expect(nos['p1']['config']).to include('calendario' => 'expediente', 'prazo' => 'sla_caixa')
    expect(nos['p2']['config']['condicoes']).to eq([{ 'campo' => 'status', 'operador' => 'em_horario_comercial', 'valor' => '',
                                                      'calendario' => 'expediente' }])
    expect(nos['p3']['config']).to include('calendario' => 'expediente', 'prazo' => 'escalada_caixa')
    expect(nos['p3']['config']).not_to have_key('quantidade')
    expect(nos['p4']['config']['texto']).to eq('Lead aguardando 1ª resposta há {escalada_minutos} min: {nome_completo}')
  end

  it 'é idempotente: rodar duas vezes cria uma versão só', :aggregate_failures do
    antes = fluxo.versoes.count

    described_class.republicar!(account)
    segunda = described_class.republicar!(account)

    expect(segunda[:status]).to eq(:ja_no_expediente)
    expect(fluxo.versoes.count).to eq(antes + 1)
  end

  describe 'rascunho com edições não publicadas' do
    let(:editado) { grafo_antigo.merge('nos' => grafo_antigo['nos'].map { |n| n.merge('posicao' => { 'x' => 9, 'y' => 9 }) }) }

    before { fluxo.update!(rascunho: editado) }

    it 'para sem mexer em nada', :aggregate_failures do
      antes = fluxo.versoes.count

      expect(described_class.republicar!(account)[:status]).to eq(:rascunho_editado)
      expect(fluxo.versoes.count).to eq(antes)
      expect(fluxo.reload.rascunho).to eq(editado)
    end

    it 'com forcar: guarda o rascunho numa versão não publicada e republica a versão em vigor', :aggregate_failures do
      resultado = described_class.republicar!(account, forcar: true)

      expect(resultado[:status]).to eq(:republicado)
      expect(resultado[:guardado].grafo).to eq(editado)
      expect(fluxo.reload.versao_publicada.numero).to eq(resultado[:guardado].numero + 1)
      expect(publicados['p1']['posicao']).to eq('x' => 0, 'y' => 0)
    end
  end
end
