require 'rails_helper'

RSpec.describe Ramon::MemoriaTemas do
  let(:account) { create(:account) }
  let(:entregue) { { data: '2026-12-01', formato: 'carrossel', tese: 'auxilio-acidente', texto: 'Quem tem direito' } }

  describe '.registrar' do
    it 'grava entregues e fila; reenviar não duplica (idempotente)', :aggregate_failures do
      args = { entregues: [entregue], fila_add: ['Tema solto', { texto: 'Com fato', tese: 'ir', status: 'pronto-para-pauta' }], origem: 'rotina' }
      expect(described_class.registrar(account, **args)).to include(gravados: 3, removidos: 0)
      expect(described_class.registrar(account, **args)).to include(gravados: 0, removidos: 0)
      expect(account.conteudo_temas.count).to eq 3
      expect(account.conteudo_temas.fila.find_by(texto: 'Tema solto')).to have_attributes(status: 'aguardando-fato', origem: 'rotina')
    end

    it 'entregue existente só completa formato e origem quando vazios', :aggregate_failures do
      tema = create(:conteudo_tema, :entregue, account: account, data: Date.new(2026, 12, 1), tese: 'auxilio-acidente',
                                               texto: 'Quem tem direito', formato: nil, origem: 'notion')
      described_class.registrar(account, entregues: [entregue.merge(formato: 'reel')], origem: 'rotina')
      expect(tema.reload).to have_attributes(formato: 'reel', origem: 'notion')
      described_class.registrar(account, entregues: [entregue.merge(formato: 'estatico')], origem: 'rotina')
      expect(tema.reload.formato).to eq 'reel'
    end

    it 'fila existente atualiza o status' do
      tema = create(:conteudo_tema, account: account, texto: 'Tema', tese: nil, status: 'aguardando-fato')
      described_class.registrar(account, fila_add: [{ texto: 'Tema', status: 'pronto-para-pauta' }], origem: 'rotina')
      expect(tema.reload.status).to eq 'pronto-para-pauta'
    end

    it 'remove só fila da própria conta; inexistente ou de outra conta é ignorado', :aggregate_failures do
      minha = create(:conteudo_tema, account: account)
      entregue_db = create(:conteudo_tema, :entregue, account: account)
      alheia = create(:conteudo_tema)
      resultado = described_class.registrar(account, fila_remove: [minha.id, entregue_db.id, alheia.id, 0], origem: 'rotina')
      expect(resultado).to include(gravados: 0, removidos: 1)
      expect(ConteudoTema.where(id: [entregue_db.id, alheia.id]).count).to eq 2
    end

    it 'valida antes de gravar: nada é gravado e o erro é claro', :aggregate_failures do
      expect { described_class.registrar(account, fila_add: ['Bom'], entregues: [entregue.merge(data: '01/12/2026')], origem: 'rotina') }
        .to raise_error(described_class::Erro, /Data inválida/)
      expect { described_class.registrar(account, fila_add: ['Bom', { texto: 'Ruim', status: 'xis' }], origem: 'rotina') }
        .to raise_error(described_class::Erro, /Status/)
      expect { described_class.registrar(account, entregues: [entregue.merge(texto: '')], origem: 'rotina') }
        .to raise_error(described_class::Erro, /Texto/)
      expect(account.conteudo_temas.count).to eq 0
    end
  end

  describe '.consulta' do
    it 'devolve entregues dos últimos 60 dias (BRT), recentes primeiro, e a fila inteira', :aggregate_failures do
      # 03/12 01:00 UTC ainda é 02/12 em Brasília: hoje = 2026-12-02, corte = 2026-10-03
      travel_to(Time.utc(2026, 12, 3, 1, 0)) do
        antigo = create(:conteudo_tema, :entregue, account: account, data: Date.new(2026, 10, 2))
        limite = create(:conteudo_tema, :entregue, account: account, data: Date.new(2026, 10, 3))
        recente = create(:conteudo_tema, :entregue, account: account, data: Date.new(2026, 12, 1))
        fila1 = create(:conteudo_tema, account: account)
        fila2 = create(:conteudo_tema, account: account)
        create(:conteudo_tema, :entregue)
        resultado = described_class.consulta(account)
        expect(resultado[:entregues].pluck(:id)).to eq [recente.id, limite.id]
        expect(resultado[:entregues].pluck(:id)).not_to include(antigo.id)
        expect(resultado[:fila].pluck(:id)).to eq [fila2.id, fila1.id]
        expect(resultado[:entregues].first).to include(id: recente.id, tipo: 'entregue', data: Date.new(2026, 12, 1), formato: 'carrossel',
                                                       origem: 'hub')
        expect(described_class.consulta(account, dias: 1)[:entregues].pluck(:id)).to eq [recente.id]
      end
    end
  end
end
