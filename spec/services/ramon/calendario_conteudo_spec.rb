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

  it 're-subir mantém roteiro aprovado, gravado e o vínculo da peça' do
    slot = create(:conteudo_slot, account: account, inicio: Time.zone.parse('2026-12-12T12:00:00-03:00'), formato: 'reel', tema: 'Velho',
                                  roteiro: 'Fala', roteiro_aprovado: true, gravado: true, novidade: true)
    peca = create(:peca, account: account, slot: slot)

    expect(described_class.importar(account, plano(linha('2026-12-12T12:00:00-03:00', 'reel', 'Novo')))).to eq(1)

    expect(slot.reload).to have_attributes(tema: 'Novo', roteiro: 'Fala', roteiro_aprovado: true, gravado: true, novidade: true)
    expect(peca.reload.slot_id).to eq(slot.id)
    expect(ConteudoSlot.where(account: account).count).to eq(1)
  end

  it 'apagar horário com roteiro pede confirmação' do
    com_roteiro = create(:conteudo_slot, account: account, inicio: agora + 1.day, roteiro: 'Fala')
    gravado = create(:conteudo_slot, account: account, inicio: agora + 2.days, gravado: true)

    expect { described_class.importar(account, plano(linha('2026-12-20T12:00:00-03:00'))) }
      .to raise_error(described_class::PrecisaConfirmar) { |e| expect(e.editados).to eq(2) }
    expect(ConteudoSlot.where(id: [com_roteiro.id, gravado.id]).count).to eq(2)
  end

  it 'horário futuro com notas que sairia pede confirmação' do
    slot = create(:conteudo_slot, account: account, inicio: agora + 1.day)
    create(:peca_nota, peca: nil, slot: slot, account: account)

    expect { described_class.importar(account, plano(linha('2026-12-20T12:00:00-03:00'))) }
      .to raise_error(described_class::PrecisaConfirmar) { |e| expect(e.editados).to eq(1) }
    expect(ConteudoSlot.exists?(slot.id)).to be(true)
  end

  it 'horário futuro com peça ligada pelo slot_id que sairia pede confirmação', :aggregate_failures do
    slot = create(:conteudo_slot, account: account, inicio: agora + 1.day)
    peca = create(:peca, account: account, slot_id: slot.id, status: 'rascunho')

    expect { described_class.importar(account, plano(linha('2026-12-20T12:00:00-03:00'))) }
      .to raise_error(described_class::PrecisaConfirmar) { |e| expect(e.editados).to eq(1) }
    expect(ConteudoSlot.exists?(slot.id)).to be(true)
    expect(peca.reload.slot_id).to eq(slot.id)
  end

  it 'horário editado à mão cujo tema muda pede confirmação' do
    slot = create(:conteudo_slot, account: account, inicio: Time.zone.parse('2026-12-12T12:00:00-03:00'), tema: 'Meu tema',
                                  editado_em: Time.current)

    expect { described_class.importar(account, plano(linha('2026-12-12T12:00:00-03:00', 'carrossel', 'Do motor'))) }
      .to raise_error(described_class::PrecisaConfirmar) { |e| expect(e.editados).to eq(1) }
    expect(slot.reload.tema).to eq('Meu tema')

    expect(described_class.importar(account, plano(linha('2026-12-12T12:00:00-03:00', 'carrossel', 'Meu tema')))).to eq(1)
    expect(slot.reload.editado_em).to be_present
  end

  it 'confirmar segue' do
    editado = create(:conteudo_slot, account: account, inicio: Time.zone.parse('2026-12-12T12:00:00-03:00'), tema: 'Meu tema',
                                     editado_em: Time.current)
    com_roteiro = create(:conteudo_slot, account: account, inicio: agora + 1.day, roteiro: 'Fala')

    plano_novo = plano(linha('2026-12-12T12:00:00-03:00', 'carrossel', 'Do motor').merge(tese: 'bpc'), linha('2026-12-15T12:00:00-03:00'))
    expect(described_class.importar(account, plano_novo, confirmar: true)).to eq(2)

    expect(editado.reload).to have_attributes(tema: 'Do motor', tese: 'bpc', editado_em: nil)
    expect(ConteudoSlot.exists?(com_roteiro.id)).to be(false)
    expect(ConteudoSlot.where(account: account).count).to eq(2)
  end

  it 'horário sem offset é lido no fuso de São Paulo' do
    described_class.importar(account, plano(linha('2027-01-04T12:00:00')))

    inicio = ConteudoSlot.find_by!(account: account).inicio
    expect(inicio).to eq(Time.find_zone('America/Sao_Paulo').parse('2027-01-04 12:00'))
    expect(inicio.in_time_zone('America/Sao_Paulo').hour).to eq(12)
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

  describe 'plano com eventos' do
    def plano_com(eventos, slots = [linha('2026-12-12T12:00:00-03:00')]) = { slots: slots, eventos: eventos }.to_json

    it 'aceita objeto com slots e eventos', :aggregate_failures do
      expect(described_class.importar(account, plano_com([{ data: '2027-01-24', titulo: 'Dia do Aposentado', nota: 'Postar' }]))).to eq(1)

      expect(ConteudoEvento.find_by!(account: account)).to have_attributes(data: Date.new(2027, 1, 24), titulo: 'Dia do Aposentado', nota: 'Postar')
    end

    it 'eventos futuros fora do arquivo saem; passados ficam', :aggregate_failures do
      passado = create(:conteudo_evento, account: account, data: Date.new(2026, 12, 1))
      futuro = create(:conteudo_evento, account: account, data: Date.new(2026, 12, 20))
      mantido = create(:conteudo_evento, account: account, data: Date.new(2026, 12, 25), titulo: 'Natal', editado_em: 1.day.ago)

      described_class.importar(account, plano_com([{ data: '2026-12-25', titulo: 'Natal', nota: 'Nota nova' }]))

      expect(ConteudoEvento.exists?(passado.id)).to be(true)
      expect(ConteudoEvento.exists?(futuro.id)).to be(false)
      expect(mantido.reload).to have_attributes(nota: 'Nota nova')
      expect(mantido.editado_em).to be_present
    end

    it 'evento editado à mão que sairia pede confirmação junto com os slots', :aggregate_failures do
      editado = create(:conteudo_evento, account: account, data: Date.new(2026, 12, 20), editado_em: Time.current)
      create(:conteudo_slot, account: account, inicio: agora + 3.days, tema: 'Livre')

      expect { described_class.importar(account, plano_com([], [linha('2026-12-12T12:00:00-03:00')])) }
        .to raise_error(described_class::PrecisaConfirmar) { |e| expect(e.editados).to eq(1) }
      expect(ConteudoEvento.exists?(editado.id)).to be(true)

      described_class.importar(account, plano_com([]), confirmar: true)
      expect(ConteudoEvento.exists?(editado.id)).to be(false)
    end

    it 'lista pura não mexe nos eventos' do
      evento = create(:conteudo_evento, account: account, data: Date.new(2026, 12, 20))

      described_class.importar(account, plano(linha('2026-12-12T12:00:00-03:00')))

      expect(ConteudoEvento.exists?(evento.id)).to be(true)
    end

    it 'evento sem título ou com data inválida → Erro, nada gravado', :aggregate_failures do
      existente = create(:conteudo_evento, account: account, data: Date.new(2026, 12, 20))

      expect { described_class.importar(account, plano_com([{ data: '2027-01-24', titulo: ' ' }])) }
        .to raise_error(described_class::Erro, 'título do evento obrigatório')
      expect { described_class.importar(account, plano_com([{ data: '2027-13-40', titulo: 'X' }])) }
        .to raise_error(described_class::Erro, 'data inválida: 2027-13-40')
      expect(ConteudoEvento.where(account: account)).to contain_exactly(existente)
      expect(ConteudoSlot.where(account: account)).to be_empty
    end
  end

  it 'mes traz slots e só peças agendadas, publicadas ou com falha do mês, sem stories' do
    dentro = create(:conteudo_slot, account: account, inicio: Time.zone.parse('2026-12-31 23:00 -03:00'))
    create(:conteudo_slot, account: account, inicio: Time.zone.parse('2027-01-01 00:30 -03:00'))
    agendada = create(:peca, account: account, status: 'agendado', agendado_para: Time.zone.parse('2026-12-15 12:00 -03:00'))
    fora_do_hub = create(:peca, account: account, status: 'publicado', publicado_fora: true)
    falhou = create(:peca, account: account, status: 'falhou', agendado_para: Time.zone.parse('2026-12-16 12:00 -03:00'))
    create(:peca, account: account, status: 'rascunho')
    create(:peca, account: account, status: 'montado')
    create(:peca, account: account, status: 'reprovado')
    create(:peca, account: account, status: 'agendado', agendado_para: Time.zone.parse('2027-01-05 12:00 -03:00'))
    create(:peca, :story, mae: agendada, status: 'agendado', agendado_para: Time.zone.parse('2026-12-15 12:30 -03:00'))

    resultado = described_class.mes(account, 2026, 12)

    expect(resultado[:slots]).to eq([dentro])
    expect(resultado[:pecas]).to eq([fora_do_hub, agendada, falhou])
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

  it 'novidade vai para o próximo Reel futuro, não gravado e sem roteiro aprovado' do
    create(:conteudo_slot, account: account, inicio: agora - 1.day, formato: 'reel')
    create(:conteudo_slot, account: account, inicio: agora + 1.day, formato: 'reel', gravado: true)
    create(:conteudo_slot, account: account, inicio: agora + 2.days, formato: 'trial_reel')
    aprovado = create(:conteudo_slot, account: account, inicio: agora + 3.days, formato: 'reel', roteiro: 'Já aprovado', roteiro_aprovado: true)
    create(:conteudo_slot, account: account, inicio: agora + 4.days, formato: 'carrossel')
    alvo = create(:conteudo_slot, account: account, inicio: agora + 5.days, formato: 'reel')

    described_class.gravar_roteiro(account, tema: 'Notícia', roteiro: 'Roteiro', novidade: true)

    expect(alvo.reload).to have_attributes(roteiro: 'Roteiro', tema: 'Notícia', novidade: true, roteiro_aprovado: false)
    expect(aprovado.reload).to have_attributes(roteiro: 'Já aprovado', roteiro_aprovado: true)
  end

  it 'novidade não vai para trial reel' do
    trial = create(:conteudo_slot, account: account, inicio: agora + 1.day, formato: 'trial_reel')

    expect { described_class.gravar_roteiro(account, roteiro: 'x', novidade: true) }
      .to raise_error(described_class::Erro, 'Nenhum horário de Reel livre no Calendário.')
    expect(trial.reload.roteiro).to be_nil
  end

  it 'novidade sem Reel livre levanta Erro' do
    expect { described_class.gravar_roteiro(account, roteiro: 'x', novidade: true) }
      .to raise_error(described_class::Erro, 'Nenhum horário de Reel livre no Calendário.')
  end

  describe '.reservar_temas' do
    # Cada chamada num instante próprio (índice único inicio + formato).
    let(:contador) { [0] }

    def livre(**attrs)
      contador[0] += 1
      create(:conteudo_slot, account: account, inicio: agora + 3.days + contador[0].hours, tema: 'Pauta livre', **attrs)
    end

    it 'reserva tema e tese em "Pauta livre" sem marcar editado_em' do
      slot = livre

      resultado = described_class.reservar_temas(account, [{ slot_id: slot.id, tema: 'Quem tem direito', tese: 'auxilio-acidente' }])

      expect(resultado).to eq(reservados: 1, ignorados: 0)
      expect(slot.reload).to have_attributes(tema: 'Quem tem direito', tese: 'auxilio-acidente', editado_em: nil)
    end

    it 'aceita horário com tema vazio e chaves em texto' do
      slot = livre(tema: nil)

      resultado = described_class.reservar_temas(account, [{ 'slot_id' => slot.id, 'tema' => 'Novo' }])

      expect(resultado).to eq(reservados: 1, ignorados: 0)
      expect(slot.reload.tema).to eq 'Novo'
    end

    it 'ignora editado à mão, tema já definido, roteiro aprovado, gravado, passado e outra conta' do
      ignorados = [
        livre(editado_em: Time.current),
        create(:conteudo_slot, account: account, inicio: agora + 4.days, tema: 'Já definido'),
        livre(roteiro_aprovado: true),
        livre(gravado: true),
        create(:conteudo_slot, account: account, inicio: agora - 1.day, tema: 'Pauta livre'),
        create(:conteudo_slot, inicio: agora + 3.days, tema: 'Pauta livre')
      ]

      resultado = described_class.reservar_temas(account, ignorados.map { |s| { slot_id: s.id, tema: 'Reservado' } })

      expect(resultado).to eq(reservados: 0, ignorados: 6)
      expect(ignorados.map { |s| s.reload.tema }).not_to include('Reservado')
    end

    it 'tema vazio levanta Erro e não grava nada' do
      slot = livre

      expect { described_class.reservar_temas(account, [{ slot_id: slot.id, tema: 'Ok' }, { slot_id: livre.id, tema: ' ' }]) }
        .to raise_error(described_class::Erro, 'tema obrigatório')
      expect(slot.reload.tema).to eq 'Pauta livre'
    end
  end
end
