import { shallowMount } from '@vue/test-utils';
import FaqSuggestionCard from './FaqSuggestionCard.vue';

vi.mock('dashboard/composables/useAdmin', () => ({
  useAdmin: () => ({ isAdmin: { value: true, __v_isRef: true } }),
}));
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: key => key, locale: { value: 'pt_BR' } }),
}));

const montar = sugestao =>
  shallowMount(FaqSuggestionCard, {
    props: {
      suggestion: {
        id: 1,
        question: 'Atendem Joinville?',
        answer: 'Sim, online.',
        source_count: 1,
        updated_at: 1766600000,
        ...sugestao,
      },
    },
    global: {
      mocks: { $t: key => key },
      directives: { tooltip: () => {} },
      stubs: { CardLayout: { template: '<div><slot /></div>' } },
    },
  });

describe('FaqSuggestionCard (escritório)', () => {
  it('mostra antes e depois quando a sugestão troca uma resposta', () => {
    const texto = montar({
      current_response: { id: 9, answer: 'Não.' },
    }).text();

    expect(texto).toContain('UPDATE.CURRENT');
    expect(texto).toContain('Não.');
    expect(texto).toContain('Sim, online.');
  });

  it('resposta nova não fala em troca, e o motivo de revisar aparece', () => {
    const texto = montar({ review_reasons: ['valor', 'prazo'] }).text();

    expect(texto).not.toContain('UPDATE');
    expect(texto).toContain('REVIEW_REASON.valor');
    expect(texto).toContain('REVIEW_REASON.prazo');
  });
});
