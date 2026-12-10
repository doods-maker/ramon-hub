import fs from 'node:fs';
import path from 'node:path';

// 7.5 (Padrões Astryx, "Texto", GL-12): nas telas do fork o tamanho de letra é só da escala
// 11 · 12 · 13 · 14 · 16 · 24. Este spec barra `text-[Npx]`, `[font-size:Npx]`, `fontSize` em
// :style e os tamanhos do Tailwind que caem fora da escala (text-lg = 18, text-xl = 20,
// text-3xl+ = 30+). Comentário não conta.
const ESCALA = ['11', '12', '13', '14', '16', '24'];

// Pastas do fork: as nossas (ramon/, captain/) e a pasta do core onde moram as bolhas do fio
// (components-next/message/, registrada no docs/FORK-PONTOS-DE-REGISTRO.md).
const PASTAS = [
  'routes/dashboard/ramon',
  'routes/dashboard/captain',
  'components-next/message',
];

// Exceções documentadas em docs/regras-de-design.md (Texto). Arquivo inteiro = a regra não vale
// ali; [tamanho, quantas] = só aquele tamanho, naquela quantidade (uma a mais quebra o spec).
const EXCECOES = {
  // a letra do avatar é % do lado (×0,36 pessoa / ×0,42 integração)
  'routes/dashboard/ramon/components/AvatarIniciais.vue': 'tudo',
  // placar da TV da recepção, lido a metros de distância
  'routes/dashboard/ramon/pages/TvBoard.vue': 'tudo',
  // a capa prevista do post é a miniatura da arte (a letra acompanha o tamanho da capa)
  'routes/dashboard/ramon/components/planner/CapaPrevista.vue': 'tudo',
  // contador do sino
  'routes/dashboard/ramon/components/SinoNotificacoes.vue': [['10', 1]],
  // ROTULO_TRILHO e MONOGRAMA_LATERAL
  'routes/dashboard/ramon/helpers/ui.js': [['10', 2]],
  // chip de áudio nativo do Chatwoot (não editamos o arquivo)
  'components-next/message/chips/Audio.vue': [['10', 1]],
};

const RAIZ = path.resolve(process.cwd(), 'app/javascript/dashboard');
const fontes = [];
const andar = dir =>
  fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
    const p = path.join(dir, e.name);
    // fixtures = dado de exemplo (HTML de e-mail), não tela
    if (e.isDirectory()) {
      if (e.name !== 'fixtures') andar(p);
    } else if (/\.(vue|js)$/.test(e.name) && !/\.spec\./.test(e.name))
      fontes.push(p);
  });
PASTAS.forEach(d => andar(path.join(RAIZ, d)));
const nome = p => path.relative(RAIZ, p).replace(/\\/g, '/');

// Comentários fora: <!-- … -->, /* … */ e // até o fim da linha (sem pegar o // de uma URL).
const semComentarios = texto =>
  texto
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`\w])\/\/.*$/gm, '$1');

const TAILWIND_FORA = {
  lg: '18',
  xl: '20',
  '3xl': '30',
  '4xl': '36',
  '5xl': '48',
  '6xl': '60',
  '7xl': '72',
  '8xl': '96',
  '9xl': '128',
};
const tamanhos = texto => {
  const codigo = semComentarios(texto);
  const achar = re => [...codigo.matchAll(re)].map(m => m[1]);
  return [
    ...achar(/text-\[(\d+(?:\.\d+)?)px\]/g),
    ...achar(/\[font-size:(\d+(?:\.\d+)?)px\]/g),
    ...achar(/(?<!\[)font-?[sS]ize['"]?\s*:\s*['"`]?(\d+(?:\.\d+)?)/g),
    ...achar(/(?<![\w-])text-(lg|xl|[3-9]xl)(?![\w-])/g).map(
      t => TAILWIND_FORA[t]
    ),
  ];
};

describe('escala de texto (7.5, GL-12)', () => {
  it('a varredura pega as telas do fork', () => {
    expect(fontes.length).toBeGreaterThan(300);
    expect(fontes.some(p => nome(p).startsWith('components-next/'))).toBe(true);
  });

  it('acha todo jeito de dar tamanho e ignora comentário', () => {
    expect(tamanhos('class="text-[15px] text-6xl [font-size:9px]"')).toEqual([
      '15',
      '9',
      '60',
    ]);
    expect(tamanhos(':style="{ fontSize: \'17px\' }"')).toEqual(['17']);
    expect(
      tamanhos('// era text-[12.5px]\n/* text-xl */ <!-- text-lg -->')
    ).toEqual([]);
    expect(tamanhos('[font-size:inherit]')).toEqual([]);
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
