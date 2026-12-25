import { mount } from '@vue/test-utils';
import DecisaoHoje from '../DecisaoHoje.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const id = nome => `[data-testid="${nome}"]`;
const montar = props =>
  mount(DecisaoHoje, {
    props,
    global: { stubs: { NightCopilot: true } },
  });
const pecas = [
  {
    advbox_post_id: 8,
    cliente_nome: 'MARIA',
    situacao: 'Pronta',
    peca: 'Inicial — Maria.docx',
  },
  {
    advbox_post_id: 9,
    cliente_nome: 'DIEGO',
    situacao: 'Parou por falta de laudo',
    peca: null,
  },
];

describe('DecisaoHoje.vue', () => {
  it('uma linha por tipo que tem algo; abre e fecha ali mesmo', async () => {
    const wrapper = montar({ contratos: [{ id: 1, name: 'Ana' }], pecas });
    expect(wrapper.find(id('decisao-sugestoes')).exists()).toBe(false);
    await wrapper.find(id('decisao-contratos')).trigger('click');
    await wrapper.find(id('decisao-contrato')).trigger('click');
    expect(wrapper.emitted('abrir')).toEqual([[1]]);
    await wrapper.find(id('decisao-contratos')).trigger('click');
    expect(wrapper.find(id('decisao-contrato')).exists()).toBe(false);
  });

  it('peça pronta tem busca no Drive; caso parado não', async () => {
    const wrapper = montar({ pecas });
    await wrapper.find(id('decisao-pecas')).trigger('click');
    const linhas = wrapper.findAll(id('decisao-peca'));
    expect(linhas[0].find('a').attributes('href')).toContain(
      encodeURIComponent('Inicial — Maria.docx')
    );
    expect(linhas[1].find('a').exists()).toBe(false);
  });

  it('nada para decidir: vazio; fonte fora do ar: aviso, nunca o vazio', async () => {
    const wrapper = montar({});
    expect(wrapper.find(id('decisao-vazia')).exists()).toBe(true);
    await wrapper.setProps({ falhas: ['contratos'] });
    expect(wrapper.find(id('decisao-vazia')).exists()).toBe(false);
    await wrapper.find(id('aviso-falha-tentar')).trigger('click');
    expect(wrapper.emitted('tentar')).toEqual([['contratos']]);
  });
});
