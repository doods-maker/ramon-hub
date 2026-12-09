require 'rails_helper'

RSpec.describe Ramon::Planner do
  let(:account) { create(:account) }
  let(:agora) { Time.zone.parse('2027-01-05 09:00 -03:00') }
  let(:resultado) { described_class.periodo(account, de: Date.new(2027, 1, 4), ate: Date.new(2027, 1, 10), agora: agora) }

  def slot(dia, formato = 'carrossel', hora: 12)
    create(:conteudo_slot, account: account, formato: formato, inicio: Time.find_zone(Ramon::GradeConteudo::FUSO).local(2027, 1, dia, hora))
  end

  def dia(numero) = resultado[:dias].find { |d| d[:data] == Date.new(2027, 1, numero) }

  def peca(**attrs) = create(:peca, account: account, **attrs)

  it 'dias cobrem de..ate inclusive, com fim de semana' do
    expect(resultado[:dias].pluck(:data)).to eq((Date.new(2027, 1, 4)..Date.new(2027, 1, 10)).to_a)
  end

  it 'slot sem peça vem vazio', :aggregate_failures do
    slot(5)
    s = dia(5)[:slots].first
    expect(s[:vazio]).to be(true)
    expect(s[:peca]).to be_nil
    expect(s).to include(formato: 'carrossel', tema: 'Auxílio-acidente', editado: false)
  end

  it 'peça pelo slot_id', :aggregate_failures do
    s = slot(5)
    p1 = peca(slot_id: s.id, status: 'rascunho')
    achado = dia(5)[:slots].first
    expect(achado[:peca][:id]).to eq(p1.id)
    expect(achado[:vazio]).to be(false)
  end

  it 'peça pelo horário exato e formato' do
    s = slot(5)
    p1 = peca(status: 'agendado', agendado_para: s.inicio)
    expect(dia(5)[:slots].first[:peca][:id]).to eq(p1.id)
  end

  it 'peça no mesmo dia e formato (publicada fora às 18h)' do
    slot(5)
    p1 = travel_to(Time.find_zone(Ramon::GradeConteudo::FUSO).local(2027, 1, 5, 18)) do
      peca(status: 'publicado', publicado_fora: true)
    end
    expect(dia(5)[:slots].first[:peca][:id]).to eq(p1.id)
  end

  it 'peça com data sem slot compatível vira avulsa', :aggregate_failures do
    slot(6)
    p1 = peca(tipo: 'estatico', status: 'agendado', agendado_para: Time.find_zone(Ramon::GradeConteudo::FUSO).local(2027, 1, 6, 12))
    expect(dia(6)[:avulsas].pluck(:id)).to eq([p1.id])
    expect(dia(6)[:slots].first[:vazio]).to be(true)
  end

  it 'reprovada deixa o slot vazio', :aggregate_failures do
    s = slot(5)
    peca(slot_id: s.id, status: 'reprovado')
    achado = dia(5)[:slots].first
    expect(achado[:peca]).to be_nil
    expect(achado[:vazio]).to be(true)
  end

  it 'uma peça aparece num slot só' do
    slot(7, hora: 12)
    slot(7, hora: 18)
    peca(status: 'publicado', agendado_para: Time.find_zone(Ramon::GradeConteudo::FUSO).local(2027, 1, 7, 15))
    aparicoes = dia(7)[:slots].count { |s| s[:peca] } + dia(7)[:avulsas].size
    expect(aparicoes).to eq(1)
  end

  it 'peça às 22h de Brasília fica no dia de Brasília', :aggregate_failures do
    slot(7, 'estatico')
    p1 = peca(tipo: 'estatico', status: 'agendado', agendado_para: Time.zone.parse('2027-01-06 22:00 -03:00'))
    expect(dia(6)[:avulsas].pluck(:id)).to eq([p1.id])
    expect(dia(7)[:avulsas]).to be_empty
    expect(dia(7)[:slots].first[:peca]).to be_nil
  end

  it 'sem_data: do quadro, sem slot e sem data, rascunho..montado', :aggregate_failures do
    solto = peca(status: 'rascunho')
    montado = peca(status: 'montado')
    reprovado = peca(status: 'reprovado')
    agendado = peca(status: 'agendado', agendado_para: agora + 1.day)
    com_slot = peca(status: 'rascunho', slot_id: slot(5).id)
    story = create(:peca, account: account, tipo: 'story', status: 'montado', mae: solto, slug: 'story-solto')
    ids = resultado[:sem_data].pluck(:id)
    expect(ids).to include(solto.id, montado.id)
    expect(ids).not_to include(reprovado.id, agendado.id, com_slot.id, story.id)
  end

  it 'segunda peça no mesmo horário não some: uma no slot, a outra em sem_data', :aggregate_failures do
    s = slot(5)
    a = peca(slot_id: s.id, status: 'aprovado')
    b = peca(slot_id: s.id, status: 'rascunho')
    expect(dia(5)[:slots].first[:peca][:id]).to eq(a.id)
    expect(resultado[:sem_data].pluck(:id)).to eq([b.id])
  end

  describe 'opções (até 3 rascunhos no mesmo horário)' do
    let(:s) { slot(5) }

    def cartao = dia(5)[:slots].first

    it 'três rascunhos ligados viram opções; a de menor id é a peça e nenhuma cai em sem_data', :aggregate_failures do
      ids = Array.new(3) { peca(slot_id: s.id, status: 'rascunho').id }
      expect(cartao[:opcoes].pluck(:id)).to eq(ids)
      expect(cartao[:peca][:id]).to eq(ids.first)
      expect(resultado[:sem_data].pluck(:id)).not_to include(*ids)
    end

    it 'um rascunho só não é opção', :aggregate_failures do
      a = peca(slot_id: s.id, status: 'rascunho')
      expect(cartao[:opcoes]).to eq([])
      expect(cartao[:peca][:id]).to eq(a.id)
    end

    it 'peça aprovada ligada vence; o rascunho não vira opção e cai em sem_data', :aggregate_failures do
      aprovada = peca(slot_id: s.id, status: 'aprovado')
      rascunho = peca(slot_id: s.id, status: 'rascunho')
      expect(cartao[:peca][:id]).to eq(aprovada.id)
      expect(cartao[:opcoes]).to eq([])
      expect(resultado[:sem_data].pluck(:id)).to eq([rascunho.id])
    end

    it 'reprovar opções até sobrar uma volta à peça normal', :aggregate_failures do
      a = peca(slot_id: s.id, status: 'rascunho')
      peca(slot_id: s.id, status: 'reprovado')
      peca(slot_id: s.id, status: 'reprovado')
      expect(cartao[:opcoes]).to eq([])
      expect(cartao[:peca][:id]).to eq(a.id)
    end

    it 'desvincular uma das três a joga em sem_data', :aggregate_failures do
      a, b, c = Array.new(3) { peca(slot_id: s.id, status: 'rascunho') }
      described_class.desvincular!(c)
      expect(cartao[:opcoes].pluck(:id)).to eq([a.id, b.id])
      expect(resultado[:sem_data].pluck(:id)).to eq([c.id])
    end

    it 'opcoes_do_slot: rascunhos por id; nenhuma quando há peça em outra etapa ligada', :aggregate_failures do
      a, b = Array.new(2) { peca(slot_id: s.id, status: 'rascunho') }
      expect(described_class.opcoes_do_slot(s.id)).to eq([a, b])
      peca(slot_id: s.id, status: 'aprovado')
      expect(described_class.opcoes_do_slot(s.id)).to be_empty
    end

    it 'opcoes_das_pecas agrupa 2+ rascunhos por horário e ignora horário com peça em outra etapa' do
      a, b = Array.new(2) { peca(slot_id: s.id, status: 'rascunho') }
      outro = slot(6)
      peca(slot_id: outro.id, status: 'montado')
      c, d = Array.new(2) { peca(slot_id: outro.id, status: 'rascunho') }
      solo = peca(slot_id: slot(7).id, status: 'rascunho')
      expect(described_class.opcoes_das_pecas([b, a, c, d, solo, peca(status: 'rascunho')])).to eq(s.id => [a, b])
    end
  end

  describe 'aceita_opcao?' do
    let(:s) { slot(5) }

    it 'horário vazio aceita' do
      expect(described_class.aceita_opcao?(s)).to be(true)
    end

    it 'aceita com 2 rascunhos e recusa com 3', :aggregate_failures do
      2.times { peca(slot_id: s.id, status: 'rascunho') }
      expect(described_class.aceita_opcao?(s)).to be(true)
      peca(slot_id: s.id, status: 'rascunho')
      expect(described_class.aceita_opcao?(s)).to be(false)
    end

    it 'recusa com peça aprovada ligada' do
      peca(slot_id: s.id, status: 'aprovado')
      expect(described_class.aceita_opcao?(s)).to be(false)
    end

    it 'recusa com peça aprovada ligada mais rascunho antigo' do
      peca(slot_id: s.id, status: 'aprovado')
      peca(slot_id: s.id, status: 'rascunho')
      expect(described_class.aceita_opcao?(s)).to be(false)
    end

    it 'recusa quando peça agendada do mesmo formato e dia casa sem slot_id' do
      peca(status: 'agendado', agendado_para: s.inicio)
      expect(described_class.aceita_opcao?(s)).to be(false)
    end
  end

  it 'ideias: fila com pronto-para-pauta primeiro' do
    aguardando = create(:conteudo_tema, account: account, status: 'aguardando-fato')
    pronta = create(:conteudo_tema, account: account, status: 'pronto-para-pauta')
    create(:conteudo_tema, :entregue, account: account)
    expect(resultado[:ideias].pluck(:id)).to eq([pronta.id, aguardando.id])
  end

  it 'eventos no dia' do
    create(:conteudo_evento, account: account, data: Date.new(2027, 1, 6), titulo: 'Dia de Reis', nota: 'post leve')
    expect(dia(6)[:eventos].pluck(:titulo, :nota)).to eq([['Dia de Reis', 'post leve']])
  end

  it 'notas e notas_novas no cartão da peça e do slot', :aggregate_failures do
    s = slot(5)
    p1 = peca(slot_id: s.id, status: 'rascunho', notas_lidas_em: 1.hour.ago)
    create(:peca_nota, peca: p1, user: nil, origem: 'link', created_at: 2.hours.ago)
    create(:peca_nota, peca: p1, user: nil, origem: 'link', created_at: 10.minutes.ago)
    create(:peca_nota, peca: p1, origem: 'hub', created_at: 5.minutes.ago)
    create(:peca_nota, peca: nil, slot: s, account: account, user: nil, origem: 'link')
    solta = peca(status: 'rascunho')

    cartao = dia(5)[:slots].first
    expect(cartao[:peca]).to include(notas: 3, notas_novas: 1)
    expect(cartao).to include(notas: 1, notas_novas: 1)
    expect(resultado[:sem_data].find { |h| h[:id] == solta.id }).to include(notas: 0, notas_novas: 0)
  end

  it 'versao conta as mudanças de legenda' do
    p1 = peca(status: 'rascunho')
    p1.update!(legenda: 'nova')
    expect(resultado[:sem_data].find { |h| h[:id] == p1.id }[:versao]).to eq 2
  end

  describe 'vincular!' do
    it 'aceita o horário vazio mesmo com peça do outro slot do mesmo formato no dia' do
      slot_a = slot(5, hora: 9)
      slot_b = slot(5, hora: 18)
      peca(status: 'agendado', agendado_para: slot_a.inicio)
      solta = peca(status: 'rascunho')
      described_class.vincular!(solta, slot_b)
      expect(solta.reload.slot_id).to eq(slot_b.id)
    end

    it 'recusa horário que já tem opções', :aggregate_failures do
      s = slot(5)
      2.times { peca(slot_id: s.id, status: 'rascunho') }
      solta = peca(status: 'rascunho')
      expect { described_class.vincular!(solta, s) }.to raise_error(described_class::Ocupado, 'Horário já tem opções.')
      expect(solta.reload.slot_id).to be_nil
    end
  end

  describe 'fila' do
    let(:fila) { resultado[:fila] }

    def coberto(numero, formato = 'carrossel', story: 'montado')
      s = slot(numero, formato)
      mae = peca(slot_id: s.id, status: 'montado', tipo: formato == 'estatico' ? 'estatico' : 'carrossel')
      create(:peca, account: account, tipo: 'story', status: story, mae: mae, slug: "story-#{mae.id}") if story
      s
    end

    def coberto_as(numero, hora)
      s = slot(numero, hora: hora)
      mae = peca(slot_id: s.id, status: 'montado')
      create(:peca, account: account, tipo: 'story', status: 'montado', mae: mae, slug: "story-#{mae.id}")
    end

    it 'conta dias cobertos seguidos e para no primeiro buraco' do
      [5, 6, 7].each { |n| coberto(n) }
      slot(8)
      expect(fila).to include(dias_cobertos: 3, ate: Date.new(2027, 1, 7), aviso: true)
    end

    it 'story faltando quebra a fila' do
      coberto(5, story: nil)
      expect(fila).to include(dias_cobertos: 0, ate: nil)
    end

    it 'trial reel e publicada fora não exigem story', :aggregate_failures do
      trial = slot(5, 'trial_reel')
      peca(tipo: 'reel', trial: true, slot_id: trial.id, status: 'montado')
      fora = slot(6)
      peca(slot_id: fora.id, status: 'publicado', publicado_fora: true)
      expect(fila).to include(dias_cobertos: 2, ate: Date.new(2027, 1, 6))
    end

    it 'aprovado e montando não cobrem', :aggregate_failures do
      %w[aprovado montando].each_with_index do |status, i|
        peca(slot_id: slot(5 + i).id, status: status)
      end
      expect(fila[:dias_cobertos]).to eq(0)
    end

    it 'dia sem slot é pulado' do
      coberto(5)
      coberto(7)
      expect(fila).to include(dias_cobertos: 2, ate: Date.new(2027, 1, 7))
    end

    context 'with hoje à tarde' do
      let(:agora) { Time.zone.parse('2027-01-05 13:00 -03:00') }

      it 'hoje com slot já passado é pulado' do
        slot(5, hora: 12)
        coberto(6)
        expect(fila[:dias_cobertos]).to eq(1)
      end
    end

    context 'with hoje com horário passado vazio' do
      let(:agora) { Time.zone.parse('2027-01-05 13:00 -03:00') }

      it 'hoje conta só os horários que ainda não passaram' do
        slot(5, hora: 9)
        coberto_as(5, 18)
        coberto(6)
        expect(fila[:dias_cobertos]).to eq(2)
      end
    end

    it 'sem_plano quando os próximos 10 dias úteis não têm slot' do
      expect(fila).to include(sem_plano: true, dias_cobertos: 0, proximo: nil)
    end

    it 'proximo = dia do 1º horário futuro, mesmo além dos 10 dias úteis' do
      slot(25)
      slot(28)
      expect(fila).to include(sem_plano: true, proximo: Date.new(2027, 1, 25))
    end

    it 'faltam conta vazios por formato nos 10 dias úteis' do
      slot(6)
      slot(14)
      slot(12, 'reel')
      slot(19)
      expect(fila).to include(faltam: { 'carrossel' => 2, 'reel' => 1 }, sem_plano: false)
    end

    it 'aviso some com 5 dias cobertos' do
      [5, 6, 7, 8, 11].each { |n| coberto(n) }
      expect(fila).to include(dias_cobertos: 5, aviso: false)
    end
  end
end
