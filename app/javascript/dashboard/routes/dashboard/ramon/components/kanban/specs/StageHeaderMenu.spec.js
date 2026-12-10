import { mount } from '@vue/test-utils';
import StageHeaderMenu from '../StageHeaderMenu.vue';

const stage = {
  id: 1,
  name: 'Novo',
  color: '#fff',
  is_won: false,
  is_lost: false,
};

const stub = (props = {}) =>
  mount(StageHeaderMenu, {
    props: { stage, editable: true, ...props },
    // o menu é teleportado pro body; o stub o mantém no wrapper p/ os finds
    global: { mocks: { $t: k => k }, stubs: { teleport: true } },
  });

describe('StageHeaderMenu', () => {
  it('"Recolher coluna" é o 1º item e emite collapse', async () => {
    const wrapper = stub();
    await wrapper.find('[data-testid="stage-menu-toggle"]').trigger('click');
    const itens = wrapper.findAll('[data-testid="stage-menu"] button');
    expect(itens[0].attributes('data-testid')).toBe('stage-collapse-toggle');
    await itens[0].trigger('click');
    expect(wrapper.emitted().collapse).toHaveLength(1);
    expect(wrapper.find('[data-testid="stage-menu"]').exists()).toBe(false);
  });

  it('sem editable só aparece "Recolher coluna"', async () => {
    const wrapper = stub({ editable: false });
    await wrapper.find('[data-testid="stage-menu-toggle"]').trigger('click');
    expect(wrapper.find('[data-testid="stage-collapse-toggle"]').exists()).toBe(
      true
    );
    [
      'stage-rename',
      'stage-client-name',
      'stage-type-normal',
      'stage-type-won',
      'stage-type-lost',
      'stage-remove',
      'stage-color',
    ].forEach(id =>
      expect(wrapper.find(`[data-testid="${id}"]`).exists()).toBe(false)
    );
  });

  it('emite remove com a etapa ao clicar em remover', async () => {
    const wrapper = stub();
    await wrapper.find('[data-testid="stage-menu-toggle"]').trigger('click');
    await wrapper.find('[data-testid="stage-remove"]').trigger('click');
    expect(wrapper.emitted().remove[0]).toEqual([stage]);
  });

  it('emite setType ao escolher ganho', async () => {
    const wrapper = stub();
    await wrapper.find('[data-testid="stage-menu-toggle"]').trigger('click');
    await wrapper.find('[data-testid="stage-type-won"]').trigger('click');
    expect(wrapper.emitted().setType[0]).toEqual(['won']);
  });
  it('trava remover na etapa das automações', async () => {
    const wrapper = stub({ stage: { ...stage, automacao: true } });
    await wrapper.find('[data-testid="stage-menu-toggle"]').trigger('click');
    // focável (aria-disabled), em vermelho, com o motivo escrito no próprio item
    const remove = wrapper.find('[data-testid="stage-remove"]');
    expect(remove.attributes('disabled')).toBeUndefined();
    expect(remove.attributes('aria-disabled')).toBe('true');
    expect(remove.classes()).not.toContain('disabled:opacity-50');
    expect(remove.classes().join(' ')).toContain('--ramon-perigo-texto');
    const motivo = remove.find('[data-testid="stage-remove-locked"]');
    expect(motivo.exists()).toBe(true);
    expect(remove.attributes('aria-describedby')).toBe(motivo.attributes('id'));
    await remove.trigger('click');
    expect(wrapper.emitted().remove).toBeUndefined();
  });
  it('emite setClientName com o nome para o cliente (vazio = null)', async () => {
    const wrapper = stub({ stage: { ...stage, nome_cliente: 'Antigo' } });
    await wrapper.find('[data-testid="stage-menu-toggle"]').trigger('click');
    await wrapper.find('[data-testid="stage-client-name"]').trigger('click');
    await wrapper
      .find('[data-testid="stage-client-name-input"]')
      .setValue('  Proposta em análise ');
    await wrapper
      .find('[data-testid="stage-client-name-confirm"]')
      .trigger('click');
    expect(wrapper.emitted().setClientName[0]).toEqual(['Proposta em análise']);

    await wrapper.find('[data-testid="stage-menu-toggle"]').trigger('click');
    await wrapper.find('[data-testid="stage-client-name"]').trigger('click');
    await wrapper.find('[data-testid="stage-client-name-input"]').setValue('');
    await wrapper
      .find('[data-testid="stage-client-name-confirm"]')
      .trigger('click');
    expect(wrapper.emitted().setClientName[1]).toEqual([null]);
  });
});
