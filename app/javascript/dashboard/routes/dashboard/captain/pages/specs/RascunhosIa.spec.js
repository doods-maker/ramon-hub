import { ref } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import RamonIaRascunhosAPI from 'dashboard/api/ramonIaRascunhos';
import RascunhosIa from '../RascunhosIa.vue';

const push = vi.fn();
const admin = ref(true);
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({
    accountScopedRoute: (name, params, query) => ({ name, params, query }),
  }),
}));
vi.mock('dashboard/composables/useAdmin', () => ({
  useAdmin: () => ({ isAdmin: admin }),
}));
vi.mock('dashboard/composables/store', () => ({
  useStore: () => ({ dispatch: vi.fn() }),
}));
vi.mock('dashboard/api/ramonIaRascunhos', () => ({
  default: { list: vi.fn() },
}));

const ITEM = {
  nota_id: 10,
  desfecho: 'editado',
  conversation_id: 900,
  criado_em: 1765296000,
  conversa_display_id: 482,
  contato_nome: 'Cliente Fictício',
  assistant_id: 7,
  rascunho: 'Pode mandar o laudo',
  enviada: 'Pode mandar o laudo e a CTPS',
  fala_cliente: 'Quero saber do auxílio',
};

const montar = async (resposta = { data: { items: [ITEM] } }) => {
  RamonIaRascunhosAPI.list.mockReset();
  if (resposta instanceof Error)
    RamonIaRascunhosAPI.list.mockRejectedValue(resposta);
  else RamonIaRascunhosAPI.list.mockResolvedValue(resposta);
  const wrapper = mount(RascunhosIa, {
    props: { desfecho: 'editado', periodo: '7d' },
  });
  await flushPromises();
  return wrapper;
};

describe('RascunhosIa (IA-08)', () => {
  beforeEach(() => {
    push.mockClear();
    admin.value = true;
  });

  it('pede os rascunhos do desfecho e do período e mostra rascunho × enviado', async () => {
    const wrapper = await montar();
    expect(RamonIaRascunhosAPI.list).toHaveBeenCalledWith({
      desfecho: 'editado',
      periodo: '7d',
    });
    const linha = wrapper.get('[data-testid="rascunho-linha"]');
    expect(linha.text()).toContain('Cliente Fictício');
    expect(linha.text()).toContain('Pode mandar o laudo e a CTPS');
  });

  it('clicar na linha mostra o texto inteiro; "Quando" alinha à direita no cabeçalho e na célula', async () => {
    const wrapper = await montar();
    const linha = wrapper.get('[data-testid="rascunho-linha"]');
    expect(linha.find('.line-clamp-3').exists()).toBe(true);
    await linha.trigger('click');
    expect(linha.find('.line-clamp-3').exists()).toBe(false);
    expect(
      linha.get('[data-testid="rascunho-expandir"]').attributes('aria-expanded')
    ).toBe('true');
    expect(wrapper.get('th').classes()).toContain('text-right');
    expect(linha.get('td').classes()).toContain('text-right');
  });

  it('"Virar caso de teste" abre os Casos do assistente com o caso preenchido', async () => {
    const wrapper = await montar();
    await wrapper.get('[data-testid="rascunho-virar-caso"]').trigger('click');
    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'captain_assistants_casos_teste_index',
        params: { assistantId: 7 },
        state: {
          casoRascunho: expect.objectContaining({
            mensagens: [{ role: 'user', content: 'Quero saber do auxílio' }],
            conversation_id: 900,
          }),
        },
      })
    );
  });

  it('"Abrir conversa" abre a conversa pelo número; agente não vê "Virar caso"', async () => {
    admin.value = false;
    const wrapper = await montar();
    expect(wrapper.find('[data-testid="rascunho-virar-caso"]').exists()).toBe(
      false
    );
    await wrapper.get('[data-testid="rascunho-abrir"]').trigger('click');
    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'inbox_conversation',
        params: { conversation_id: 482 },
      })
    );
  });

  it('vazio só depois da resposta; erro com "Tentar de novo", nunca como vazio', async () => {
    const vazio = await montar({ data: { items: [] } });
    expect(vazio.find('[data-testid="rascunhos-vazio"]').exists()).toBe(true);

    const comErro = await montar(new Error('rede'));
    expect(comErro.find('[data-testid="aviso-falha"]').exists()).toBe(true);
    expect(comErro.find('[data-testid="rascunhos-vazio"]').exists()).toBe(
      false
    );
  });
});
