import { mount } from '@vue/test-utils';
import DigitandoNoFio from '../DigitandoNoFio.vue';
import AvatarDaMensagem from '../AvatarDaMensagem.vue';

const montar = (pessoa, extra = {}) =>
  mount(DigitandoNoFio, {
    props: { pessoa, rotulo: 'IA está digitando', ...extra },
    global: { mocks: { $t: k => k } },
  });
const pilula = w => w.find('[data-testid="digitando"]');

describe('DigitandoNoFio', () => {
  it('três pontos de 6 na pílula 56 × 36', () => {
    const w = montar({ id: 1, type: 'agent_bot', name: 'IA' });
    expect(pilula(w).classes()).toEqual(
      expect.arrayContaining(['w-14', 'h-9', 'rounded-full', 'gap-1'])
    );
    const pontos = w.findAll('[data-testid="digitando-ponto"]');
    expect(pontos).toHaveLength(3);
    expect(pontos[0].classes()).toEqual(
      expect.arrayContaining([
        'size-1.5',
        'rounded-full',
        'ramon-digitando-ponto',
      ])
    );
  });
  it('IA: à direita, no verde, avatar quadrado', () => {
    const w = montar({ id: 1, type: 'agent_bot', name: 'IA' });
    expect(w.classes()).toContain('justify-end');
    expect(pilula(w).classes()).toContain('bg-[rgb(var(--ramon-enviada))]');
    expect(w.findComponent(AvatarDaMensagem).props()).toMatchObject({
      tipo: 'ia',
      tamanho: 28,
    });
  });
  it('colega da equipe: à direita, avatar de pessoa', () => {
    const w = montar({ id: 5, type: 'user', name: 'Larissa Prado' });
    expect(w.classes()).toContain('justify-end');
    expect(w.findComponent(AvatarDaMensagem).props('tipo')).toBe('pessoa');
  });
  it('colega com selo=true não ganha selo do WhatsApp', () => {
    const w = montar(
      { id: 5, type: 'user', name: 'Larissa Prado' },
      { selo: true }
    );
    expect(w.findComponent(AvatarDaMensagem).props('selo')).toBe(false);
  });
  it('contato: à esquerda, na recebida com borda', () => {
    const w = montar(
      { id: 50, type: 'contact', name: 'Valdir Rosa' },
      { selo: true }
    );
    expect(w.classes()).toContain('justify-start');
    expect(pilula(w).classes()).toEqual(
      expect.arrayContaining(['bg-[rgb(var(--ramon-recebida))]', 'border'])
    );
    expect(w.findComponent(AvatarDaMensagem).props('selo')).toBe(true);
  });
  it('anuncia quem digita', () => {
    const w = montar({ id: 1, type: 'agent_bot', name: 'IA' });
    expect(pilula(w).attributes('role')).toBe('status');
    expect(pilula(w).attributes('aria-label')).toBe('IA está digitando');
  });
});
