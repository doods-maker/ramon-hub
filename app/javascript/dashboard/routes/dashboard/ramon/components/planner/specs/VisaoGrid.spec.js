import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import VisaoGrid from '../VisaoGrid.vue';

vi.mock('vue-i18n', () => ({
  useI18n: () => ({
    t: (key, args) => (args ? `${key}:${JSON.stringify(args)}` : key),
  }),
}));

const dias = [
  {
    data: '2026-12-09',
    slots: [
      {
        peca: {
          id: 3,
          status: 'agendado',
          capa: 'c3.jpg',
          permalink: null,
          agendado_para: '2026-12-09T15:00:00Z',
          gancho: 'Planejada',
        },
      },
    ],
    avulsas: [],
  },
  {
    data: '2026-12-01',
    slots: [],
    avulsas: [
      {
        id: 1,
        status: 'publicado',
        capa: 'c1.jpg',
        permalink: 'https://ig.com/p/1',
        agendado_para: '2026-12-01T15:00:00Z',
        gancho: 'Publicada',
      },
    ],
  },
];

describe('VisaoGrid', () => {
  // "Hoje" fixo em 08/12/2026 (antes da peça planejada de 09/12, depois da publicada de 01/12): sem isso o
  // spec dependia do dia em que roda e quebrava a partir de 10/12.
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-08T12:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('planejada tracejada, publicada com capa e link; clicar abre a peça', async () => {
    const w = mount(VisaoGrid, { props: { dias } });
    const [plan, pub] = w.findAll('[data-testid="grid-peca"]');
    expect(plan.classes()).toContain('border-dashed');
    expect(plan.text()).toContain('RAMON.PLANNER.GRID.PLANEJADA');
    expect(pub.find('img').attributes('src')).toBe('c1.jpg');
    const link = w.get('[data-testid="grid-link"]');
    expect(link.attributes()).toMatchObject({
      href: 'https://ig.com/p/1',
      target: '_blank',
      rel: 'noopener noreferrer',
    });
    await plan.trigger('click');
    expect(w.emitted('abrir')[0][0]).toEqual({ tipo: 'peca', id: 3 });
  });

  it('rascunho mostra gancho e opções; horário vazio abre o horário', async () => {
    const futuro = [
      {
        data: '2026-12-10',
        slots: [
          {
            id: 20,
            inicio: '2026-12-10T15:00:00Z',
            formato: 'carrossel',
            peca: {
              id: 7,
              status: 'rascunho',
              formato: 'carrossel',
              gancho: 'Gancho 1',
            },
            opcoes: [{ id: 7 }, { id: 8 }, { id: 9 }],
          },
          {
            id: 21,
            inicio: '2026-12-10T15:00:00Z',
            formato: 'reel',
            tema: 'BPC',
            peca: null,
            opcoes: [],
          },
        ],
        avulsas: [],
      },
    ];
    const w = mount(VisaoGrid, { props: { dias: futuro, hoje: '2026-12-08' } });
    const peca = w.get('[data-testid="grid-peca"]');
    expect(peca.text()).toContain('Gancho 1');
    expect(peca.text()).toContain('RAMON.PLANNER.GRID.OPCOES:{"n":3}');
    const slot = w.get('[data-testid="grid-slot"]');
    expect(slot.text()).toContain('BPC');
    await slot.trigger('click');
    expect(w.emitted('abrir')[0][0]).toEqual({ tipo: 'slot', id: 21 });
  });

  it('post real abre o Instagram e mostra os números; sem token, faixa', () => {
    const instagram = {
      conectado: true,
      posts: [
        {
          id: 'm1',
          permalink: 'https://www.instagram.com/p/x/',
          capa: 'x.jpg',
          quando: '2026-12-02T15:00:00+0000',
          curtidas: 12,
          alcance: 611,
          salvamentos: null,
          leads: 3,
          seguidores_dia: 7,
        },
      ],
    };
    const w = mount(VisaoGrid, { props: { dias: [], instagram } });
    const post = w.get('[data-testid="grid-post"]');
    expect(post.attributes()).toMatchObject({
      href: 'https://www.instagram.com/p/x/',
      target: '_blank',
    });
    expect(post.text()).toContain('02/12');
    const nums = w.get('[data-testid="grid-numeros"]').text();
    expect(nums).toContain('12');
    expect(nums).toContain('611');
    expect(nums).not.toContain('GRID.SALVOS');
    expect(nums).toContain('GRID.LEADS');
    expect(nums).toContain('3');
    expect(nums).toContain('GRID.SEGUIDORES');
    expect(nums).toContain('+7');
    const semLead = mount(VisaoGrid, {
      props: {
        dias: [],
        instagram: {
          conectado: true,
          posts: [{ ...instagram.posts[0], leads: 0, seguidores_dia: null }],
        },
      },
    });
    const numsSemLead = semLead.get('[data-testid="grid-numeros"]').text();
    expect(numsSemLead).not.toContain('GRID.LEADS');
    expect(numsSemLead).not.toContain('GRID.SEGUIDORES');
    const perdeu = mount(VisaoGrid, {
      props: {
        dias: [],
        instagram: {
          conectado: true,
          posts: [{ ...instagram.posts[0], seguidores_dia: -2 }],
        },
      },
    });
    expect(perdeu.get('[data-testid="grid-numeros"]').text()).toContain('-2');
    expect(w.find('[data-testid="grid-faixa"]').exists()).toBe(false);

    const sem = mount(VisaoGrid, {
      props: { dias: [], instagram: { conectado: false, posts: [] } },
    });
    expect(sem.get('[data-testid="grid-faixa"]').text()).toBe(
      'RAMON.PLANNER.GRID.NAO_CONECTADO'
    );
  });

  it('sem peças mostra o aviso', () => {
    const w = mount(VisaoGrid, { props: { dias: [] } });
    expect(w.text()).toContain('RAMON.PLANNER.GRID.VAZIO');
  });
});
