import fs from 'node:fs';
import path from 'node:path';
import { BOTAO_PERIGO } from '../ui';

// GL-19: o vermelho do botão destrutivo do kit leva texto branco com 4,5:1
// nos dois temas (o token mora no _ramon-brand.scss, claro e escuro).
const luz = rgb =>
  rgb
    .map(v => v / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((soma, v, i) => soma + v * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

describe('BOTAO_PERIGO', () => {
  const scss = fs.readFileSync(
    path.resolve(
      process.cwd(),
      'app/javascript/dashboard/assets/scss/_ramon-brand.scss'
    ),
    'utf8'
  );

  it.each(['--ramon-perigo-botao', '--ramon-perigo-botao-hover'])(
    '%s tem 4,5:1 com o branco no claro e no escuro',
    token => {
      const valores = [
        ...scss.matchAll(new RegExp(`${token}: (\\d+) (\\d+) (\\d+);`, 'g')),
      ].map(m => m.slice(1).map(Number));
      expect(valores).toHaveLength(2);
      valores.forEach(rgb =>
        expect(contraste(rgb, [255, 255, 255])).toBeGreaterThanOrEqual(4.5)
      );
    }
  );

  it('a constante do kit usa o token', () => {
    expect(BOTAO_PERIGO).toContain('--ramon-perigo-botao');
  });
});
