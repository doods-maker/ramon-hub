require 'rails_helper'

RSpec.describe Ramon::NovaPeca do
  let(:account) { create(:account) }
  let(:base) { { slug: '01-nova', rodada: '2026-12-01', tipo: 'carrossel', gancho: 'Gancho', conteudo: { 'legenda' => 'L' } } }

  it 'cria carrossel em rascunho ligado ao slot', :aggregate_failures do
    slot = create(:conteudo_slot, account: account, inicio: 2.days.from_now)
    peca = described_class.criar(account, base.merge(slot_id: slot.id, tese: 'auxilio-acidente'))
    expect(peca).to be_persisted
    expect(peca).to have_attributes(status: 'rascunho', slot_id: slot.id, tese: 'auxilio-acidente', conteudo: { 'legenda' => 'L' })
  end

  it 'reel nasce montado com story', :aggregate_failures do
    dados = base.merge(tipo: 'reel', conteudo: nil, video_url: 'https://m/r.mp4', capa: 'https://m/c.jpg', trial: true,
                       story_imagem: 'https://m/s.jpg')
    peca = described_class.criar(account, dados)
    expect(peca).to have_attributes(status: 'montado', video_url: 'https://m/r.mp4', imagens: ['https://m/c.jpg'], trial: true)
    expect(peca.story).to have_attributes(status: 'montado', imagens: ['https://m/s.jpg'])
  end

  it 'slot de outra conta, reel incompleto e conteúdo vazio levantam Erro com o texto de hoje', :aggregate_failures do
    alheio = create(:conteudo_slot, account: create(:account), inicio: 2.days.from_now)
    expect { described_class.criar(account, base.merge(slot_id: alheio.id)) }
      .to raise_error(described_class::Erro, 'Horário do Calendário não encontrado.')
    expect { described_class.criar(account, base.merge(tipo: 'reel', video_url: 'x')) }
      .to raise_error(described_class::Erro, 'video_url e capa são obrigatórios no reel')
    expect { described_class.criar(account, base.merge(conteudo: {})) }
      .to raise_error(described_class::Erro, 'conteudo obrigatório')
  end
end
