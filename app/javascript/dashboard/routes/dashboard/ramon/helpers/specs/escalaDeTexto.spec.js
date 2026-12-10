import fs from 'node:fs';
import path from 'node:path';

// 7.5 (Padrões Astryx, "Texto", GL-12): nas telas do fork (ramon/ e captain/) o tamanho de letra
// é só da escala 11 · 12 · 13 · 14 · 16 · 24. Este spec barra `text-[Npx]` fora da lista e os
// tamanhos do Tailwind que caem fora dela (text-lg = 18, text-xl = 20, text-3xl+ = 30+).
const ESCALA = ['11', '12', '13', '14', '16', '24'];

// Exceções documentadas em docs/regras-de-design.md (Texto). Arquivo inteiro = a regra não vale
// ali; [tamanho, quantas] = só aquele tamanho, naquela quantidade (uma a mais quebra o spec).
const EXCECOES = {
  // a letra do avatar é % do lado (×0,36 pessoa / ×0,42 integração)
  'ramon/components/AvatarIniciais.vue': 'tudo',
  // placar da TV da recepção, lido a metros de distância
  'ramon/pages/TvBoard.vue': 'tudo',
  // a capa prevista do post é a miniatura da arte (a letra acompanha o tamanho da capa)
  'ramon/components/planner/CapaPrevista.vue': 'tudo',
  // contador do sino
  'ramon/components/SinoNotificacoes.vue': [['10', 1]],
  // ROTULO_TRILHO e MONOGRAMA_LATERAL
  'ramon/helpers/ui.js': [['10', 2]],
};

const RAIZ = path.resolve(
  process.cwd(),
  'app/javascript/dashboard/routes/dashboard'
);
const fontes = [];
const andar = dir =>
  fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) andar(p);
    else if (/\.(vue|js)$/.test(e.name) && !/\.spec\./.test(e.name))
      fontes.push(p);
  });
['ramon', 'captain'].forEach(d => andar(path.join(RAIZ, d)));
const nome = p => path.relative(RAIZ, p).replace(/\\/g, '/');

const TAILWIND_FORA = {
  lg: '18',
  xl: '20',
  '3xl': '30',
  '4xl': '36',
  '5xl': '48',
};
const tamanhos = texto => [
  ...[...texto.matchAll(/text-\[(\d+(?:\.\d+)?)px\]/g)].map(m => m[1]),
  ...[...texto.matchAll(/(?<![\w-])text-(lg|xl|[3-9]xl)(?![\w-])/g)].map(
    m => TAILWIND_FORA[m[1]] || m[1]
  ),
];

describe('escala de texto (7.5, GL-12)', () => {
  it('a varredura pega as telas do fork', () => {
    expect(fontes.length).toBeGreaterThan(300);
  });

  it('nenhum tamanho de letra fora de 11 · 12 · 13 · 14 · 16 · 24, além das exceções', () => {
    const achados = fontes.flatMap(p => {
      const excecao = EXCECOES[nome(p)];
      if (excecao === 'tudo') return [];
      const fora = tamanhos(fs.readFileSync(p, 'utf8')).filter(
        t => !ESCALA.includes(t)
      );
      const permitido = Object.fromEntries(excecao || []);
      const conta = {};
      fora.forEach(t => {
        conta[t] = (conta[t] || 0) + 1;
      });
      return Object.entries(conta)
        .filter(([t, n]) => n > (permitido[t] || 0))
        .map(([t, n]) => `${nome(p)}: ${t}px ×${n}`);
    });
    expect(achados).toEqual([]);
  });

  it('as exceções continuam existindo (lista sem entrada morta)', () => {
    Object.keys(EXCECOES).forEach(arquivo =>
      expect(fs.existsSync(path.join(RAIZ, arquivo))).toBe(true)
    );
  });
});
