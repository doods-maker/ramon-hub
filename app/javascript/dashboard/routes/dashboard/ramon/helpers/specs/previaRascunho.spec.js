import { describe, it, expect } from 'vitest';
import { cardsDoRascunho } from '../previaRascunho';

const tipos = c => c.map(x => x.tipo);

describe('cardsDoRascunho', () => {
  it('ordena capa, cards do conteudo e fechamento', () => {
    const cards = cardsDoRascunho({
      cards: ['texto', 'contraste', 'numeros'],
      fields: {
        fim_titulo: 'F',
        d_kicker: 'D',
        m_texto: 'M',
        t_titulo: 'T',
        capa_titulo: 'C',
      },
    });
    expect(tipos(cards)).toEqual([
      'capa',
      'texto',
      'contraste',
      'numeros',
      'fechamento',
    ]);
  });

  it('sem cards: texto, lista e contraste quando ha m_ ou v_', () => {
    const cards = cardsDoRascunho({
      fields: { v_texto: 'V', l_titulo: 'L', t_titulo: 'T' },
    });
    expect(tipos(cards)).toEqual(['texto', 'lista', 'contraste']);
  });

  it('sem cards e com d_: numeros no lugar do contraste', () => {
    const cards = cardsDoRascunho({
      fields: { d_num: '10', l_titulo: 'L', t_titulo: 'T' },
    });
    expect(tipos(cards)).toEqual(['texto', 'lista', 'numeros']);
  });

  it('contraste junta m_ e v_', () => {
    const [c] = cardsDoRascunho({
      cards: ['contraste'],
      fields: { m_texto: 'erro', v_texto: 'certo' },
    });
    expect(c.linhas.map(l => l.valor)).toEqual(['erro', 'certo']);
  });

  it('contraste: bloco m_ inteiro e depois o v_', () => {
    const [c] = cardsDoRascunho({
      cards: ['contraste'],
      fields: {
        v_base: 'base',
        v_texto: 'certo',
        m_texto: 'erro',
        v_rotulo: 'O CERTO',
        m_rotulo: 'ERRO COMUM',
      },
    });
    expect(c.linhas.map(l => l.valor)).toEqual([
      'ERRO COMUM',
      'erro',
      'O CERTO',
      'certo',
      'base',
    ]);
  });

  it('estatico vira 1 card', () => {
    const cards = cardsDoRascunho({
      fields: { est_titulo: 'E', est_corpo: 'x' },
    });
    expect(tipos(cards)).toEqual(['estatico']);
  });

  it('tira *_marca e vazios; itens em ordem numerica', () => {
    const [c] = cardsDoRascunho({
      fields: {
        capa_marca: 'x',
        capa_sub: ' ',
        l_item10: 'j',
        l_item2: 'b',
        l_item1: 'a',
        l_titulo: 'T',
        l_nota: 'n',
      },
    });
    expect(c.linhas.map(l => l.valor)).toEqual(['T', 'a', 'b', 'j', 'n']);
    expect(c.linhas.map(l => l.papel)).toEqual([
      'titulo',
      'item',
      'item',
      'item',
      'nota',
    ]);
  });

  it('papel e ordem: kicker, titulo, texto', () => {
    const [c] = cardsDoRascunho({
      fields: { capa_sub: 'S', capa_titulo: 'T', capa_categoria: 'K' },
    });
    expect(c.linhas.map(l => l.papel)).toEqual(['kicker', 'titulo', 'texto']);
  });

  it('prefixo desconhecido vai para outros, no fim', () => {
    const cards = cardsDoRascunho({
      fields: { zz_x: 'Z', capa_titulo: 'C' },
    });
    expect(tipos(cards)).toEqual(['capa', 'outros']);
  });

  it('sem conteudo devolve lista vazia', () => {
    expect(cardsDoRascunho(undefined)).toEqual([]);
  });
});
