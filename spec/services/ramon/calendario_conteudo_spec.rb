require 'rails_helper'

RSpec.describe Ramon::CalendarioConteudo do
  let(:account) { create(:account) }
  let(:agora) { Time.zone.parse('2026-12-10 09:00 -03:00') }

  before { travel_to(agora) }

  def plano(*linhas) = linhas.to_json

  def linha(inicio, formato = 'carrossel', tema = 'Tema')
    { inicio: inicio, formato: formato, tema: tema }
  end

  it 'importar substitui os futuros e preserva o passado' do
    passado = create(:conteudo_slot, account: account, inicio: agora - 1.day)
    futuro = create(:conteudo_slot, account: account, inicio: agora + 1.day)

    expect(described_class.importar(account, plano(linha('2026-12-12T12:00:00-03:00', 'reel', 'Novo')))).to eq(1)

    expect(ConteudoSlot.exists?(passado.id)).to be(true)
    expect(ConteudoSlot.exists?(futuro.id)).to be(false)
    novo = ConteudoSlot.find_by!(account: account, formato: 'reel')
    expect(novo.tema).to eq('Novo')
    expect(novo.inicio).to eq(Time.zone.parse('2026-12-12T12:00:00-03:00'))
  end

  it 'importar ignora horário passado do arquivo' do
    expect(described_class.importar(account, plano(linha('2026-12-01T12:00:00-03:00'), linha('2026-12-11T12:00:00-03:00')))).to eq(1)
    expect(ConteudoSlot.where(account: account).count).to eq(1)
  end

  it 'importar com futuro editado à mão pede confirmação' do
    create(:conteudo_slot, account: account, inicio: agora + 1.day, editado_em: Time.current)
    create(:conteudo_slot, account: account, inicio: agora + 2.days, editado_em: Time.current)
    create(:conteudo_slot, account: account, inicio: agora + 3.days)

    expect { described_class.importar(account, plano(linha('2026-12-12T12:00:00-03:00'))) }
      .to raise_error(described_class::PrecisaConfirmar) { |e| expect(e.editados).to eq(2) }
    expect(ConteudoSlot.where(account: account).count).to eq(3)

    expect(described_class.importar(account, plano(linha('2026-12-12T12:00:00-03:00')), confirmar: true)).to eq(1)
    expect(ConteudoSlot.where(account: account).count).to eq(1)
  end

  it 'importar recusa formato inválido e o mesmo formato repetido no mesmo instante, sem apagar nada' do
    existente = create(:conteudo_slot, account: account, inicio: agora + 1.day)

    expect { described_class.importar(account, plano(linha('2026-12-12T12:00:00-03:00', 'story'))) }
      .to raise_error(described_class::Erro, /formato/)
    expect { described_class.importar(account, plano(linha('2026-12-12T12:00:00-03:00'), linha('2026-12-12T15:00:00Z'))) }
      .to raise_error(described_class::Erro, 'horário repetido no arquivo')
    expect { described_class.importar(account, 'não é json') }.to raise_error(described_class::Erro, 'arquivo não é JSON')
    expect(ConteudoSlot.exists?(existente.id)).to be(true)
  end

  it 'aceita formatos diferentes no mesmo instante' do
    expect(described_class.importar(account, plano(linha('2026-12-12T12:00:00-03:00'), linha('2026-12-12T12:00:00-03:00', 'reel')))).to eq(2)
  end

  it 'mes traz slots e peças do mês, sem reprovadas nem stories' do
    dentro = create(:conteudo_slot, account: account, inicio: Time.zone.parse('2026-12-31 23:00 -03:00'))
    create(:conteudo_slot, account: account, inicio: Time.zone.parse('2027-01-01 00:30 -03:00'))
    agendada = create(:peca, account: account, status: 'agendado', agendado_para: Time.zone.parse('2026-12-15 12:00 -03:00'))
    rascunho = create(:peca, account: account, status: 'rascunho')
    create(:peca, account: account, status: 'reprovado')
    create(:peca, account: account, status: 'agendado', agendado_para: Time.zone.parse('2027-01-05 12:00 -03:00'))
    create(:peca, :story, mae: agendada, agendado_para: Time.zone.parse('2026-12-15 12:30 -03:00'))

    resultado = described_class.mes(account, 2026, 12)

    expect(resultado[:slots]).to eq([dentro])
    expect(resultado[:pecas]).to contain_exactly(agendada, rascunho)
  end

  it 'proximo_livre pula horário com peça agendada' do
    ocupado = create(:conteudo_slot, account: account, inicio: agora + 1.day)
    livre = create(:conteudo_slot, account: account, inicio: agora + 2.days)
    create(:conteudo_slot, account: account, inicio: agora + 3.days, formato: 'reel')
    create(:peca, account: account, status: 'agendado', agendado_para: ocupado.inicio)

    expect(described_class.proximo_livre(account, 'carrossel')).to eq(livre)
    expect(described_class.proximo_livre(account, 'estatico')).to be_nil
  end

  it 'gravar_roteiro no slot zera a aprovação' do
    slot = create(:conteudo_slot, account: account, inicio: agora + 1.day, formato: 'reel', roteiro_aprovado: true)

    resultado = described_class.gravar_roteiro(account, slot_id: slot.id, tema: 'Outro', roteiro: 'Fala 1')

    expect(resultado).to eq(slot)
    expect(slot.reload).to have_attributes(roteiro: 'Fala 1', tema: 'Outro', roteiro_aprovado: false)
  end

  it 'novidade vai para o próximo Reel não gravado' do
    create(:conteudo_slot, account: account, inicio: agora + 1.day, formato: 'reel', gravado: true)
    create(:conteudo_slot, account: account, inicio: agora + 2.days, formato: 'carrossel')
    alvo = create(:conteudo_slot, account: account, inicio: agora + 3.days, formato: 'trial_reel')

    described_class.gravar_roteiro(account, tema: 'Notícia', roteiro: 'Roteiro', novidade: true)

    expect(alvo.reload).to have_attributes(roteiro: 'Roteiro', tema: 'Notícia', novidade: true, roteiro_aprovado: false)
  end

  it 'novidade sem Reel livre levanta Erro' do
    expect { described_class.gravar_roteiro(account, roteiro: 'x', novidade: true) }
      .to raise_error(described_class::Erro, 'Nenhum horário de Reel livre no Calendário.')
  end
end
