import { mount } from '@vue/test-utils';
import MeuDiaAdvbox from '../MeuDiaAdvbox.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));
const push = vi.fn();
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }));
vi.mock('dashboard/composables/useAccount', () => ({
  useAccount: () => ({ accountScopedRoute: name => ({ name }) }),
}));

const payload = () => ({
  hoje: [
    {
      advbox_post_id: 1,
      tarefa: 'AUDIÊNCIA',
      cliente_nome: 'MARIA SILVA',
      data: '2026-11-09',
      prazo: '2026-11-12',
      local: 'Fórum',
      concluida: false,
    },
    {
      advbox_post_id: 2,
      tarefa: 'PERÍCIA',
      cliente_nome: 'JOÃO',
      data: '2026-11-09',
      prazo: null,
      local: null,
      concluida: true,
    },
  ],
  semana: [
    {
      advbox_post_id: 3,
      tarefa: 'PRAZO',
      cliente_nome: 'ANA',
      data: '2026-11-11',
      concluida: false,
    },
    {
      advbox_post_id: 4,
      tarefa: 'PERÍCIA',
      cliente_nome: 'BIA',
      data: '2026-11-11',
      concluida: false,
    },
    {
      advbox_post_id: 5,
      tarefa: 'PRAZO',
      cliente_nome: 'CAIO',
      data: '2026-11-13',
      concluida: false,
    },
  ],
});

const montar = (props = {}) =>
  mount(MeuDiaAdvbox, { props: { dados: payload(), ...props } });

describe('MeuDiaAdvbox.vue', () => {
  beforeEach(() => vi.clearAllMocks());

  it('hoje: tarefas do dia com cliente e prazo; concluída riscada', async () => {
    const wrapper = await montar();
    const linhas = wrapper.findAll('[data-testid="meu-dia-hoje"]');
    expect(linhas).toHaveLength(2);
    expect(linhas[0].text()).toContain('AUDIÊNCIA');
    expect(linhas[0].text()).toContain('MARIA SILVA');
    expect(linhas[0].find('[data-testid="meu-dia-prazo"]').exists()).toBe(true);
    expect(linhas[1].classes()).toContain('line-through');
  });

  it('próximos 7 dias agrupados por dia', async () => {
    const wrapper = await montar();
    const dias = wrapper.findAll('[data-testid="meu-dia-dia"]');
    expect(dias).toHaveLength(2);
    expect(dias[0].findAll('[data-testid="meu-dia-semana"]')).toHaveLength(2);
    expect(dias[1].text()).toContain('CAIO');
  });

  // HJ-15 (7.2): "nenhuma tarefa" só depois da resposta; ADVBOX fora não diz também "sem tarefas".
  it('carregando: esqueleto nos dois blocos, nunca "nenhuma tarefa"', () => {
    const wrapper = montar({
      dados: { hoje: [], semana: [] },
      carregando: true,
    });
    expect(wrapper.findAll('[data-testid="meu-dia-carregando"]')).toHaveLength(
      2
    );
    expect(wrapper.text()).not.toContain('RAMON.MEU_DIA.SEM_HOJE');
    expect(wrapper.text()).not.toContain('RAMON.MEU_DIA.SEM_SEMANA');
  });

  it('ADVBOX fora: um aviso com Tentar de novo, sem o "sem tarefas na semana" junto', async () => {
    const wrapper = montar({ dados: { hoje: [], semana: [] }, fora: true });
    expect(wrapper.text()).not.toContain('RAMON.MEU_DIA.SEM_SEMANA');
    await wrapper.find('[data-testid="aviso-falha-tentar"]').trigger('click');
    expect(wrapper.emitted('tentar')).toHaveLength(1);
  });

  it('concluída: riscada no cinza da escala, sem transparência', async () => {
    const wrapper = await montar();
    const feita = wrapper.findAll('[data-testid="meu-dia-hoje"]')[1];
    expect(feita.classes()).not.toContain('opacity-60');
    expect(feita.find('p').classes()).toContain('text-n-slate-10');
  });

  // 7.2: vazio completo (título + porquê + ação).
  it('sem tarefa hoje: o porquê e "Abrir a Agenda"', async () => {
    const wrapper = await montar({ dados: { hoje: [], semana: [] } });
    const vazio = wrapper.find('[data-testid="meu-dia-vazio"]');
    expect(vazio.text()).toContain('RAMON.MEU_DIA.SEM_HOJE_TEXTO');
    await vazio.find('button').trigger('click');
    expect(push).toHaveBeenCalledWith({ name: 'ramon_agenda' });
  });
});
