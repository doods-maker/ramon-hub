import { flushPromises, mount } from '@vue/test-utils';
import { ref } from 'vue';
import { useCommandBar } from '@chatwoot/jumpbar';
import BarraDeComandos from '../BarraDeComandos.vue';

const leads = vi.hoisted(() => ({
  comandosDeLead: vi.fn(),
  buscarLeads: vi.fn(),
  garantirLeads: vi.fn(),
}));
vi.mock('dashboard/modules/command-bar/CommandBar.vue', () => ({
  default: { props: ['isPaywalled'], template: '<div />' },
}));
vi.mock('../../composables/useComandosDaIntranet', () => ({
  useComandosDaIntranet: () => ({
    comandosDaIntranet: ref([{ id: 'funil', title: 'Funil', run: vi.fn() }]),
  }),
}));
vi.mock('../../composables/useComandosDeLead', () => ({
  useComandosDeLead: () => leads,
}));

describe('BarraDeComandos', () => {
  const bar = useCommandBar();
  const ids = () => bar.visible.value.map(item => item.id);
  let wrapper;

  beforeEach(() => {
    leads.comandosDeLead.mockReturnValue([
      { id: 'lead', title: 'Ana Fictícia', page: true },
    ]);
    leads.garantirLeads.mockResolvedValue();
  });
  afterEach(() => {
    bar.close();
    wrapper.unmount();
  });

  it('Ctrl+K traz as telas da Intranet e os leads', async () => {
    wrapper = mount(BarraDeComandos);
    bar.open();
    expect(ids()).toEqual(['funil', 'lead']);
  });

  it('leads que chegam com o palette aberto aparecem sem digitar nada', async () => {
    leads.comandosDeLead.mockReturnValue([]);
    leads.garantirLeads.mockImplementation(async () => {
      leads.comandosDeLead.mockReturnValue([{ id: 'novo', title: 'Novo' }]);
    });
    wrapper = mount(BarraDeComandos);
    bar.open();
    await flushPromises();
    expect(ids()).toEqual(['funil', 'novo']);
  });

  it('conta bloqueada: nada do escritório', () => {
    wrapper = mount(BarraDeComandos, { props: { isPaywalled: true } });
    bar.open();
    expect(ids()).toEqual([]);
  });
});
