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

  it('lista as teclas que as telas do hub escutam, lidas das chaves de tecla das telas', () => {
    const T = 'RAMON.ATALHOS_HUB.';
    const E = 'RAMON.ESTEIRA.KEY.';
    const K = 'RAMON.KANBAN.TECLA.';
    expect(linhas()).toEqual([
      { nome: `${T}BUSCA`, teclas: [`${T}TECLA.CTRL`, `${T}TECLA.K`] },
      { nome: `${T}LISTA_BUSCAR`, teclas: ['RAMON.LISTA.ATALHO_BUSCA'] },
      { nome: `${T}FUNIL_NAVEGAR`, teclas: [`${K}PROXIMO`, `${K}ANTERIOR`] },
      { nome: `${T}FUNIL_FICHA`, teclas: [`${K}FICHA`] },
      { nome: `${T}FUNIL_CONVERSA`, teclas: [`${K}CONVERSA`] },
      { nome: `${T}ESTEIRA_CONVERSA`, teclas: [`${E}OPEN`] },
      { nome: `${T}ESTEIRA_FEITO`, teclas: [`${E}DONE`] },
      { nome: `${T}ESTEIRA_ADIAR`, teclas: [`${E}SNOOZE`] },
      { nome: `${T}ESTEIRA_PULAR`, teclas: [`${E}SKIP`] },
      { nome: `${T}ESTEIRA_SAIR`, teclas: [`${E}EXIT`] },
      { nome: `${T}CENTRO_FEITO`, teclas: [`${E}DONE`] },
      { nome: `${T}CENTRO_PULAR`, teclas: [`${E}SKIP`] },
    ]);
  });
});
