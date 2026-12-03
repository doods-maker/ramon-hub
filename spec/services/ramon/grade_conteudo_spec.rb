require 'rails_helper'

RSpec.describe Ramon::GradeConteudo do
  let(:account) { create(:account) }
  let(:fuso) { Time.find_zone('America/Sao_Paulo') }

  it 'quarta 10h sugere quarta 12h' do
    expect(described_class.proximo_horario(account, fuso.local(2026, 10, 7, 10))).to eq fuso.local(2026, 10, 7, 12)
  end

  it 'pula slot ocupado' do
    create(:peca, account: account, status: 'agendado', agendado_para: fuso.local(2026, 10, 7, 12))
    expect(described_class.proximo_horario(account, fuso.local(2026, 10, 7, 10))).to eq fuso.local(2026, 10, 8, 12)
  end

  it 'sexta 9h sugere sexta 12h' do
    expect(described_class.proximo_horario(account, fuso.local(2026, 10, 9, 9))).to eq fuso.local(2026, 10, 9, 12)
  end

  it 'sexta 13h sugere segunda 12h' do
    expect(described_class.proximo_horario(account, fuso.local(2026, 10, 9, 13))).to eq fuso.local(2026, 10, 12, 12)
  end

  it 'exatamente 12h já não serve' do
    expect(described_class.proximo_horario(account, fuso.local(2026, 10, 7, 12))).to eq fuso.local(2026, 10, 8, 12)
  end

  describe '.sugestao' do
    let(:agora) { fuso.local(2026, 10, 7, 10) }

    it 'usa o horário do slot da peça' do
      slot = create(:conteudo_slot, account: account, inicio: fuso.local(2026, 10, 20, 18))
      peca = create(:peca, account: account, slot: slot)
      expect(described_class.sugestao(peca, agora)).to eq slot.inicio
    end

    it 'sem slot, usa o próximo horário livre do formato' do
      create(:conteudo_slot, account: account, formato: 'reel', inicio: fuso.local(2026, 10, 9, 9))
      livre = create(:conteudo_slot, account: account, formato: 'carrossel', inicio: fuso.local(2026, 10, 10, 9))
      expect(described_class.sugestao(create(:peca, account: account), agora)).to eq livre.inicio
    end

    it 'trial reel procura slot trial_reel' do
      create(:conteudo_slot, account: account, formato: 'reel', inicio: fuso.local(2026, 10, 9, 9))
      trial = create(:conteudo_slot, account: account, formato: 'trial_reel', inicio: fuso.local(2026, 10, 10, 9))
      peca = create(:peca, :reel, account: account, trial: true)
      expect(described_class.sugestao(peca, agora)).to eq trial.inicio
    end

    it 'slot da peça já ocupado por outra peça cai no próximo livre do formato' do
      ocupado = create(:conteudo_slot, account: account, inicio: fuso.local(2026, 10, 9, 9))
      livre = create(:conteudo_slot, account: account, inicio: fuso.local(2026, 10, 10, 9))
      create(:peca, account: account, status: 'agendado', agendado_para: ocupado.inicio)
      peca = create(:peca, account: account, slot: ocupado)
      expect(described_class.sugestao(peca, agora)).to eq livre.inicio
    end

    it 'sem Calendário, cai na grade seg–sex' do
      expect(described_class.sugestao(create(:peca, account: account), agora)).to eq fuso.local(2026, 10, 7, 12)
    end
  end
end
