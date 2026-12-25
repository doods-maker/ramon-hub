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
    const H = 'RAMON.HOJE.TECLA.';
    const K = 'RAMON.KANBAN.TECLA.';
    expect(linhas()).toEqual([
      { nome: `${T}BUSCA`, teclas: [`${T}TECLA.CTRL`, `${T}TECLA.K`] },
      { nome: `${T}LISTA_BUSCAR`, teclas: ['RAMON.LISTA.ATALHO_BUSCA'] },
      { nome: `${T}FUNIL_NAVEGAR`, teclas: [`${K}PROXIMO`, `${K}ANTERIOR`] },
      { nome: `${T}FUNIL_FICHA`, teclas: [`${K}FICHA`] },
      { nome: `${T}FUNIL_CONVERSA`, teclas: [`${K}CONVERSA`] },
      { nome: `${T}HOJE_CONVERSA`, teclas: [`${H}ABRIR`] },
      { nome: `${T}HOJE_FEITO`, teclas: [`${H}FEITO`] },
      { nome: `${T}HOJE_LEMBRAR`, teclas: [`${H}LEMBRAR`] },
      { nome: `${T}HOJE_PROXIMA`, teclas: [`${H}PROXIMA`] },
    ]);
  });
});
