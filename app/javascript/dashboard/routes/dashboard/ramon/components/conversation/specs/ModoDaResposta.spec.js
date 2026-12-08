import { mount } from '@vue/test-utils';
import { REPLY_EDITOR_MODES } from 'dashboard/components/widgets/WootWriter/constants';
import ModoDaResposta from '../ModoDaResposta.vue';

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: k => k }) }));

describe('ModoDaResposta.vue', () => {
  it('Responder pressionado por padrão; clicar em Nota privada emite escolher(NOTE)', async () => {
    const w = mount(ModoDaResposta, {
      props: { mode: REPLY_EDITOR_MODES.REPLY },
    });
    const [responder, nota] = w.findAll('button');
    expect(responder.attributes('aria-pressed')).toBe('true');
    expect(nota.attributes('aria-pressed')).toBe('false');
    expect(nota.text()).toBe('RAMON.NOTA_PRIVADA_ROTULO');
    await nota.trigger('click');
    expect(w.emitted('escolher')[0]).toEqual([REPLY_EDITOR_MODES.NOTE]);
  });

  it('clicar em Responder emite escolher(REPLY)', async () => {
    const w = mount(ModoDaResposta, {
      props: { mode: REPLY_EDITOR_MODES.NOTE },
    });
    await w.findAll('button')[0].trigger('click');
    expect(w.emitted('escolher')[0]).toEqual([REPLY_EDITOR_MODES.REPLY]);
  });

  it('na Nota: trilho âmbar e os dois rótulos em slate-12', () => {
    const w = mount(ModoDaResposta, {
      props: { mode: REPLY_EDITOR_MODES.NOTE },
    });
    expect(w.find('[data-testid="caixa-modo"]').classes()).toContain(
      'bg-[rgb(var(--ramon-atencao-texto)/0.10)]'
    );
    w.findAll('button').forEach(b =>
      expect(b.classes()).toContain('text-n-slate-12')
    );
  });

  it('janela fechada (isReplyRestricted): Nota pressionada e Responder desabilitado', () => {
    const w = mount(ModoDaResposta, {
      props: { mode: REPLY_EDITOR_MODES.REPLY, isReplyRestricted: true },
    });
    const [responder, nota] = w.findAll('button');
    expect(responder.attributes('disabled')).toBeDefined();
    expect(nota.attributes('aria-pressed')).toBe('true');
  });

  it('disabled (copiloto ou gravação): os dois desabilitados', () => {
    const w = mount(ModoDaResposta, {
      props: { mode: REPLY_EDITOR_MODES.REPLY, disabled: true },
    });
    w.findAll('button').forEach(b =>
      expect(b.attributes('disabled')).toBeDefined()
    );
  });
});
