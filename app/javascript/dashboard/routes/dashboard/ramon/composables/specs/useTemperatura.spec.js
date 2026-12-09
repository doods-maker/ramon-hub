import { ref } from 'vue';
import { useTemperatura, temperaturaDoPainel } from '../useTemperatura';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

const msg = (type, minutesAgo, content = 'oi tudo bem por aí') => ({
  message_type: type, // 0 incoming, 1 outgoing
  created_at: Math.floor(Date.now() / 1000) - minutesAgo * 60,
  content,
  private: false,
});

describe('useTemperatura', () => {
  it('incoming recente (<60min) e ritmo curto → quente', () => {
    const { nivel } = useTemperatura(
      ref([msg(1, 90), msg(0, 30), msg(1, 20), msg(0, 10)])
    );
    expect(nivel.value).toBe('quente');
  });

  it('última incoming velha (>24h) → fria', () => {
    const { nivel } = useTemperatura(ref([msg(0, 60 * 30)]));
    expect(nivel.value).toBe('fria');
  });

  it('sinal "vou pensar" numa incoming recente rebaixa pra morna', () => {
    const { nivel } = useTemperatura(
      ref([msg(0, 10, 'vou pensar mais um pouco')])
    );
    expect(nivel.value).toBe('morna');
  });

  it('sem incoming → null (sem cartão)', () => {
    const { nivel } = useTemperatura(ref([msg(1, 10)]));
    expect(nivel.value).toBeNull();
  });
});

describe('temperaturaDoPainel (CV-11)', () => {
  const AGORA = Date.UTC(2026, 11, 9, 15, 0);
  const daIa = (em, motivo = 'Pediu um tempo') => ({
    temperatura: 'morno',
    custom_attributes: { temperatura: { nivel: 'morno', motivo, em } },
  });

  it('a da IA vence a conta local, com o motivo e sem data quando é recente', () => {
    expect(
      temperaturaDoPainel(daIa('2026-12-08T10:00:00Z'), 'quente', AGORA)
    ).toEqual({
      nivel: 'morno',
      fonte: 'ia',
      motivo: 'Pediu um tempo',
      avaliadaEm: null,
    });
  });

  it('avaliação da IA com mais de 7 dias diz a data (dd/mm)', () => {
    expect(
      temperaturaDoPainel(daIa('2026-11-20T15:00:00Z'), null, AGORA).avaliadaEm
    ).toBe('20/11');
  });

  it('sem a IA, a conta local fica de reserva, na mesma régua do Funil', () => {
    expect(temperaturaDoPainel({}, 'morna', AGORA)).toEqual({
      nivel: 'morno',
      fonte: 'local',
      motivo: '',
      avaliadaEm: null,
    });
    expect(temperaturaDoPainel({}, 'fria', AGORA).nivel).toBe('frio');
    expect(temperaturaDoPainel({}, null, AGORA)).toBeNull();
  });
});
