require 'rails_helper'

RSpec.describe Ramon::Notas do
  let(:account) { create(:account) }
  let!(:eduardo) { create(:user, account: account, name: 'Eduardo Schlata', display_name: 'Eduardo Schlata', email: 'eduardo@example.com') }
  let!(:tamires) { create(:user, account: account, name: 'Tamíres Souza', display_name: 'Tamíres Souza', email: 'tamires@example.com') }
  let(:peca) { create(:peca, account: account, gancho: 'Quem tem direito') }
  let(:slot) { create(:conteudo_slot, account: account, formato: 'reel', tema: 'Perícia', inicio: Time.utc(2027, 1, 10, 2, 0)) }

  def avisos(uma, outra) = Ramon::Equipe.conversa_1a1(account, uma, outra).messages.pluck(:content)

  before { Ramon::Equipe.sincronizar(account, criar: true) }

  around { |example| with_modified_env(FRONTEND_URL: 'https://hub.test') { example.run } }

  it 'nota do hub guarda autor_nome e origem hub', :aggregate_failures do
    nota = described_class.criar(peca, texto: 'Trocar a capa', autor: eduardo)

    expect(nota).to have_attributes(autor_nome: eduardo.available_name, origem: 'hub', user_id: eduardo.id, peca_id: peca.id)
  end

  it '@Tamires avisa no 1:1 da Equipe com gancho e link do planner' do
    described_class.criar(peca, texto: 'Ver @Tamires', autor: eduardo)

    expect(avisos(eduardo, tamires)).to eq(
      ["💬 Nota na peça «Quem tem direito»: Ver @Tamires — https://hub.test/app/accounts/#{account.id}/ramon/marketing/planner?peca=#{peca.id}"]
    )
  end

  it 'casa sem acento e sem caixa' do
    described_class.criar(peca, texto: '@tamires e @TAMIRES', autor: eduardo)
    described_class.criar(peca, texto: '@tamíres', autor: eduardo)

    expect(avisos(eduardo, tamires).size).to eq(2)
  end

  it 'e-mail não é menção' do
    described_class.criar(peca, texto: 'escreve para a@tamires.com', autor: eduardo)

    expect(avisos(eduardo, tamires)).to be_empty
  end

  it 'não avisa o próprio autor' do
    described_class.criar(peca, texto: 'lembrete @eduardo', autor: eduardo)

    expect(Message.where(content: 'lembrete @eduardo')).to be_empty
    expect(avisos(eduardo, tamires)).to be_empty
  end

  it 'nota pelo link não menciona ninguém', :aggregate_failures do
    nota = described_class.criar(peca, texto: '@Tamires olha', autor: { nome: 'Ramon', origem: 'link' })

    expect(nota).to have_attributes(origem: 'link', autor_nome: 'Ramon', user_id: nil)
    expect(avisos(eduardo, tamires)).to be_empty
  end

  it 'sem caixa Equipe grava e não avisa' do
    Inbox.where(account_id: account.id, equipe: true).destroy_all

    expect { described_class.criar(peca, texto: '@Tamires oi', autor: eduardo) }.to change(PecaNota, :count).by(1)
  end

  it 'nota no roteiro do slot usa o tema e ?slot= com o dia de São Paulo' do
    described_class.criar(slot, texto: '@Tamires roteiro', autor: eduardo)

    expect(avisos(eduardo, tamires)).to eq(
      ["💬 Nota no roteiro «Perícia»: @Tamires roteiro — https://hub.test/app/accounts/#{account.id}/ramon/marketing/planner" \
       "?slot=#{slot.id}&dia=2027-01-09"]
    )
  end

  it 'texto vazio levanta RecordInvalid' do
    expect { described_class.criar(peca, texto: ' ', autor: eduardo) }.to raise_error(ActiveRecord::RecordInvalid)
  end
end
