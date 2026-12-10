import fs from 'node:fs';
import path from 'node:path';
import { mount } from '@vue/test-utils';
import MessageStatus from '../MessageStatus.vue';
import { MESSAGE_STATUS } from '../constants';

// 7.8 (antigo CV-01): o ✓/✓✓ de enviada e entregue tem cor própria, legível
// na bolha verde também no escuro (slate-10 dava 2,6:1 sobre #005c4b).
const luz = rgb =>
  rgb
    .map(v => v / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((soma, v, i) => soma + v * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const scss = fs.readFileSync(
  path.resolve(
    process.cwd(),
    'app/javascript/dashboard/assets/scss/_ramon-brand.scss'
  ),
  'utf8'
);
const tokens = nome =>
  [...scss.matchAll(new RegExp(`${nome}: (\\d+) (\\d+) (\\d+);`, 'g'))].map(m =>
    m.slice(1).map(Number)
  );

const icone = status =>
  mount(MessageStatus, { props: { status } }).find('[class*="size-[14px]"]');

describe('MessageStatus (fora da Equipe)', () => {
  it.each([MESSAGE_STATUS.SENT, MESSAGE_STATUS.DELIVERED])(
    '%s usa --ramon-status-msg',
    status => {
      expect(icone(status).classes().join(' ')).toContain('--ramon-status-msg');
    }
  );

  it('lida segue no --ramon-lido', () => {
    expect(icone(MESSAGE_STATUS.READ).classes().join(' ')).toContain(
      '--ramon-lido'
    );
  });

  it('--ramon-status-msg e --ramon-lido têm 3:1 sobre a bolha verde nos dois temas', () => {
    const [bolhaClara, bolhaEscura] = tokens('--ramon-enviada');
    ['--ramon-status-msg', '--ramon-lido'].forEach(nome => {
      const [claro, escuro] = tokens(nome);
      expect(contraste(claro, bolhaClara)).toBeGreaterThanOrEqual(3);
      expect(contraste(escuro, bolhaEscura)).toBeGreaterThanOrEqual(3);
    });
  });
});
