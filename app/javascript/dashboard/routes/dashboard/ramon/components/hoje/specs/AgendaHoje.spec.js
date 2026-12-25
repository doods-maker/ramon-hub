import { mount } from '@vue/test-utils';
import AgendaHoje from '../AgendaHoje.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const as = h => new Date(2026, 11, 28, h).toISOString();
const itens = [
  { id: 1, lead_id: 10, lead_name: 'Ana', due_at: as(9), completed_at: as(9) },
  { id: 2, lead_id: 11, lead_name: 'Bruno', due_at: as(14), title: 'Reunião' },
];
const agora = new Date(2026, 11, 28, 11).getTime();

describe('AgendaHoje.vue', () => {
  it('a linha do agora fica entre a que passou e a próxima', () => {
    const wrapper = mount(AgendaHoje, { props: { itens, agora } });
    const ordem = wrapper
      .findAll('[data-testid="agenda-item"], [data-testid="agenda-agora"]')
      .map(n => n.attributes('data-testid'));
    expect(ordem).toEqual(['agenda-item', 'agenda-agora', 'agenda-item']);
  });

  it('clicar abre o lead; vazio diz que não há reunião', async () => {
    const wrapper = mount(AgendaHoje, { props: { itens, agora } });
    await wrapper.findAll('[data-testid="agenda-item"]')[1].trigger('click');
    expect(wrapper.emitted('abrir')).toEqual([[11]]);
    await wrapper.setProps({ itens: [] });
    expect(wrapper.find('[data-testid="agenda-vazia"]').exists()).toBe(true);
  });
});
