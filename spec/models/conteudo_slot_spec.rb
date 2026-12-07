require 'rails_helper'

RSpec.describe ConteudoSlot do
  it 'valida formato, início e horário único por formato' do
    slot = create(:conteudo_slot)

    expect(build(:conteudo_slot, formato: 'story')).not_to be_valid
    expect(build(:conteudo_slot, inicio: nil)).not_to be_valid
    expect(build(:conteudo_slot, account: slot.account, inicio: slot.inicio, formato: slot.formato)).not_to be_valid
    expect(build(:conteudo_slot, account: slot.account, inicio: slot.inicio, formato: 'reel')).to be_valid
  end

  it 'reel? vale para reel e trial_reel' do
    expect(build(:conteudo_slot, formato: 'reel')).to be_reel
    expect(build(:conteudo_slot, formato: 'trial_reel')).to be_reel
    expect(build(:conteudo_slot, formato: 'estatico')).not_to be_reel
  end

  it 'com_trabalho? vale para editado à mão, com roteiro ou gravado' do
    expect(build(:conteudo_slot)).not_to be_com_trabalho
    expect(build(:conteudo_slot, editado_em: Time.current)).to be_com_trabalho
    expect(build(:conteudo_slot, roteiro: 'Fala')).to be_com_trabalho
    expect(build(:conteudo_slot, gravado: true)).to be_com_trabalho
  end

  it 'métodos de revisão: título, link do planner e nunca fechado', :aggregate_failures do
    slot = create(:conteudo_slot, tema: 'Tema X', inicio: Time.utc(2026, 12, 7, 1, 0))

    expect(slot.titulo_revisao).to eq 'Tema X'
    expect(slot.revisao_fechada?).to be false
    expect(slot.link_planner).to end_with("/app/accounts/#{slot.account_id}/ramon/marketing/planner?slot=#{slot.id}&dia=2026-12-06")
  end

  it 'apagar o slot solta a peça' do
    slot = create(:conteudo_slot)
    peca = create(:peca, account: slot.account, slot: slot)

    slot.destroy!

    expect(peca.reload.slot_id).to be_nil
  end
end
