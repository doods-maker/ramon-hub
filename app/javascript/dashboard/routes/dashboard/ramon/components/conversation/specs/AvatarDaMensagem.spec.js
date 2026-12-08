import { mount } from '@vue/test-utils';
import AvatarDaMensagem from '../AvatarDaMensagem.vue';
import AvatarIniciais from '../../AvatarIniciais.vue';
import Avatar from 'next/avatar/Avatar.vue';

const montar = props =>
  mount(AvatarDaMensagem, {
    props,
    global: { mocks: { $t: k => k } },
  });
const iniciais = w => w.findComponent(AvatarIniciais);

describe('AvatarDaMensagem', () => {
  it('IA: o quadrado petróleo do kit, 28, anunciado como IA', () => {
    const w = montar({ tipo: 'ia' });
    expect(iniciais(w).props()).toMatchObject({ tipo: 'ia', tamanho: 28 });
    expect(iniciais(w).attributes('aria-label')).toBe('RAMON.FIO.IA');
  });
  it('anuncia o avatar uma vez só (sem role duplo na raiz)', () => {
    const w = montar({ tipo: 'ia' });
    expect(w.attributes('role')).toBeUndefined();
    expect(w.attributes('aria-label')).toBeUndefined();
  });
  it('IA no rastro: 16', () => {
    expect(iniciais(montar({ tipo: 'ia', tamanho: 16 })).props('tamanho')).toBe(
      16
    );
  });
  it('pessoa sem foto: iniciais pastel redondas', () => {
    expect(
      iniciais(montar({ tipo: 'pessoa', nome: 'Larissa Prado' })).props()
    ).toMatchObject({ tipo: 'pessoa', nome: 'Larissa Prado' });
  });
  it('contato é pessoa no avatar (redondo), nunca IA', () => {
    expect(
      iniciais(montar({ tipo: 'contato', nome: 'Valdir Rosa' })).props('tipo')
    ).toBe('pessoa');
  });
  it('com foto usa a foto, redonda, anunciada pelo nome', () => {
    const w = montar({
      tipo: 'pessoa',
      nome: 'Larissa Prado',
      foto: 'https://x.invalid/f.png',
    });
    expect(iniciais(w).exists()).toBe(false);
    expect(w.findComponent(Avatar).props()).toMatchObject({
      size: 28,
      roundedFull: true,
    });
    expect(w.attributes('role')).toBe('img');
    expect(w.attributes('aria-label')).toBe('Larissa Prado');
  });
  it('foto que não carrega: iniciais pastel do kit, não as do Avatar nativo', async () => {
    const w = montar({
      tipo: 'contato',
      nome: 'Valdir Rosa',
      foto: 'https://x.invalid/quebrada.png',
    });
    await w.find('img').trigger('error');
    expect(w.findComponent(Avatar).exists()).toBe(false);
    expect(iniciais(w).props()).toMatchObject({
      tipo: 'pessoa',
      nome: 'Valdir Rosa',
    });
    await w.setProps({ foto: 'https://x.invalid/outra.png' });
    expect(w.findComponent(Avatar).exists()).toBe(true);
  });
  it('contato com selo do WhatsApp de 12 e anel do fio, no canto', () => {
    const selo = montar({
      tipo: 'contato',
      nome: 'Valdir Rosa',
      selo: true,
    }).find('[data-testid="selo-whatsapp"]');
    expect(selo.classes()).toEqual(
      expect.arrayContaining([
        'size-3',
        'rounded-full',
        'bg-n-whats',
        'ring-2',
        'ring-n-surface-1',
        'absolute',
        '-right-0.5',
        '-bottom-0.5',
      ])
    );
  });
  it('sem selo quando a caixa não é WhatsApp', () => {
    expect(
      montar({ tipo: 'contato', nome: 'Valdir Rosa' })
        .find('[data-testid="selo-whatsapp"]')
        .exists()
    ).toBe(false);
  });
  it('nome vazio não quebra', () => {
    expect(() => montar({ tipo: 'contato', nome: '' })).not.toThrow();
  });
});
