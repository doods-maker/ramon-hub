import { mount } from '@vue/test-utils';
import AtalhosHub from '../AtalhosHub.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

// GL-16: os atalhos das telas do hub aparecem na lista de atalhos (seção "Hub").
const linhas = () =>
  mount(AtalhosHub)
    .findAll('[data-testid="atalho-hub"]')
    .map(l => ({
      nome: l.find('h5').text(),
      teclas: l.findAll('kbd').map(k => k.text()),
    }));

describe('AtalhosHub.vue', () => {
  it('título da seção é "Hub"', () => {
    expect(mount(AtalhosHub).find('h4').text()).toBe(
      'RAMON.ATALHOS_HUB.TITULO'
    );
  });

  it('lista as teclas que as telas do hub escutam de verdade', () => {
    expect(linhas()).toEqual(
      expect.arrayContaining([
        { nome: 'RAMON.ATALHOS_HUB.BUSCA', teclas: ['Ctrl', 'K'] },
        { nome: 'RAMON.ATALHOS_HUB.FUNIL_NAVEGAR', teclas: ['J', 'K'] },
        { nome: 'RAMON.ATALHOS_HUB.FUNIL_FICHA', teclas: ['E'] },
        { nome: 'RAMON.ATALHOS_HUB.FUNIL_CONVERSA', teclas: ['C'] },
        { nome: 'RAMON.ATALHOS_HUB.ESTEIRA_CONVERSA', teclas: ['C'] },
        { nome: 'RAMON.ATALHOS_HUB.ESTEIRA_FEITO', teclas: ['F'] },
        { nome: 'RAMON.ATALHOS_HUB.ESTEIRA_ADIAR', teclas: ['A'] },
        {
          nome: 'RAMON.ATALHOS_HUB.ESTEIRA_PULAR',
          teclas: ['RAMON.ESTEIRA.KEY.SKIP'],
        },
        {
          nome: 'RAMON.ATALHOS_HUB.ESTEIRA_SAIR',
          teclas: ['RAMON.ESTEIRA.KEY.EXIT'],
        },
        { nome: 'RAMON.ATALHOS_HUB.CENTRO_FEITO', teclas: ['F'] },
        {
          nome: 'RAMON.ATALHOS_HUB.CENTRO_PULAR',
          teclas: ['RAMON.ESTEIRA.KEY.SKIP'],
        },
        { nome: 'RAMON.ATALHOS_HUB.LISTA_BUSCAR', teclas: ['/'] },
      ])
    );
  });
});
