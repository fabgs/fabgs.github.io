/**
 * Sprites en pixel art de los márgenes: el cohete, su llama, el paracaídas,
 * el astronauta, los asteroides (uno, con una rosa), el platillo, la nave,
 * el satélite, la vaca, el CanSat y los bichos de la bandada. Cada sprite
 * son filas de caracteres, un carácter por píxel; `.` es transparente y el
 * resto, un color de COLORS. Al final, las letras de los rótulos.
 */
export type Sprite = string[];

const COLORS: Record<string, string> = {
  w: '#f4f1ea', // blanco del fuselaje y del traje
  s: '#bdbccb', // su sombra
  r: '#e3211b', // el rojo del sitio
  d: '#a3151b', // rojo en sombra
  b: '#58c6ff', // ventanilla y visera
  g: '#6f7389', // tobera y cuerdas
  y: '#ffe07a', // llama, centro
  o: '#ff8a3c', // llama, borde
  a: '#d8c7a8', // roca, luz
  m: '#9a8571', // roca
  k: '#5c4c48', // roca, sombra
  G: '#7be04a', // el gato alienígena
  N: '#3f9a3a', // su sombra
  E: '#12301c', // sus ojos
  P: '#ff9ab0', // su nariz
  C: '#a9def5', // cristal de la cúpula
  S: '#d9dbe8', // metal del platillo
  D: '#7a7f99', // metal en sombra
  U: '#4a4e66', // panza del platillo
  B: '#3b6fd0', // paneles solares
  x: '#2b2733', // manchas, cuernos y pezuñas de la vaca
  L: '#f2fff9', // cuerpo de los bichos de la bandada
  T: '#58d6c0', // sus alas
};

/** El cohete, morro arriba */
export const ROCKET: Sprite = [
  '..r..',
  '.rrd.',
  '.wws.',
  '.wbs.',
  '.wws.',
  '.wws.',
  'rwwsd',
  'rwwsd',
  'r.g.d',
];

/** Dos fotogramas de llama, que cuelgan de la tobera */
export const FLAME: Sprite[] = [
  ['oyo', 'oyo', '.o.'],
  ['oyo', '.y.', '...'],
];

/** Paracaídas, con sus cuerdas hacia el morro */
export const PARACHUTE: Sprite = [
  '..rwrwr..',
  '.rrwrwrr.',
  'rrrwrwrrr',
  'g...g...g',
  '.g..g..g.',
];

/** Astronauta en dos posturas, para que «trabaje» */
export const ASTRONAUT: Sprite[] = [
  ['.www.', '.bbw.', 'swwws', '.wws.', '.w.s.'],
  ['.www.', '.bbw.', '.wws.', 'swwws', '.w.s.'],
];

/** Asteroides, de mayor a menor; los últimos son los trozos */
export const ASTEROIDS: Sprite[] = [
  ['.aam.', 'aammk', 'ammmk', 'mmkmk', '.mkk.'],
  ['.am.', 'ammk', 'mmkk', '.mk.'],
  ['.am', 'amk', 'mk.'],
  ['am', 'mk'],
  ['m'],
];

/** Un asteroide pequeño con una rosa: guiño a «El principito» */
export const ROSE_ROCK: Sprite = [
  '....rr...',
  '...rPrd..',
  '...rrdd..',
  '....dd...',
  '....N.G..',
  '..G.NG...',
  '...GN....',
  '..aaamm..',
  '.aammmmk.',
  'aamkmmmkk',
  'ammmmkmmk',
  '.mmkmmkk.',
  '..mkkkk..',
];

/** Platillo volante con un gato alienígena asomado a la cúpula: las orejas le salen por arriba */
export const UFO: Sprite = [
  '....G.......G....',
  '...GGG.....GGG...',
  '...GPGCCCCCGPG...',
  '..CGGGGGGGGGGGC..',
  '..CGwEGGGGGwEGC..',
  '..CGEEGGPGGEEGC..',
  '..CNGGGNGNGGGNC..',
  '.SSSSSSSSSSSSSSS.',
  'SSySDySDySDySDySD',
  '.DDDDDDDDDDDDDDD.',
  '....UUUUUUUUU....',
];

/** Satélite con sus paneles solares */
export const SATELLITE: Sprite = ['BB.S.BB', 'BBSSSBB', 'BB.D.BB'];

/** Una nave de caza, de lado y con el morro a la derecha: ala en delta y dos motores */
export const FIGHTER: Sprite = [
  '.DD......',
  'yDSS.....',
  '.DSSSSb..',
  '.rrSSSSSw',
  '.DSSSSb..',
  'yDSS.....',
  '.DD......',
];

/** La vaca que se lleva el platillo */
export const COW: Sprite = [
  '.....x.',
  'wwxwwww',
  'wxxwwwP',
  'wwwwxw.',
  'x..x.x.',
];

/** El paracaídas pequeño del CanSat, con sus cuerdas */
export const SMALL_CHUTE: Sprite = ['.rwr.', 'rrwrr', 'g...g', '.g.g.'];

/** El CanSat: un satélite del tamaño de una lata de refresco, con su franja roja */
export const CAN: Sprite = ['SSS', 'rrd', 'SSD', 'DDD'];

/** Un bicho de la bandada, con las alas arriba y abajo */
export const CRITTER: Sprite[] = [
  ['T.T', '.L.'],
  ['.L.', 'T.T'],
];

/** Colores de la roca, para los trozos sueltos */
export const ROCK = [COLORS.a, COLORS.m, COLORS.k];
/** Colores del escape del motor */
export const EXHAUST = [COLORS.y, COLORS.o, COLORS.s];

/**
 * Gira un sprite alrededor de su centro sin salirse de la rejilla: el
 * resultado vuelve a ser pixel art, con píxeles enteros y los mismos colores.
 * Cada píxel del resultado mira qué tiene debajo en el original en varios
 * puntos y se queda con el color que más se repite, si lo cubre lo bastante.
 * Devuelve un cuadrado en el que cabe cualquier giro. `angle`, en radianes,
 * en el sentido de las agujas del reloj.
 */
export function rotate(rows: Sprite, angle: number): Sprite {
  const w = rows[0].length;
  const h = rows.length;
  // Del mismo tipo (par o impar) que el original, para que sin giro salga idéntico
  let size = Math.ceil(Math.hypot(w, h));
  if ((size - w) % 2) size++;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const N = 4;
  const out: Sprite = [];
  for (let j = 0; j < size; j++) {
    let row = '';
    for (let i = 0; i < size; i++) {
      const seen: Record<string, number> = {};
      let best = '.';
      let covered = 0;
      for (let v = 0; v < N; v++) {
        for (let u = 0; u < N; u++) {
          const dx = i + (u + 0.5) / N - size / 2;
          const dy = j + (v + 0.5) / N - size / 2;
          const c = rows[Math.floor(-sin * dx + cos * dy + h / 2)]?.[Math.floor(cos * dx + sin * dy + w / 2)];
          if (!c || c === '.') continue;
          covered++;
          seen[c] = (seen[c] ?? 0) + 1;
          if (best === '.' || seen[c] > seen[best]) best = c;
        }
      }
      row += covered >= N * N * 0.45 ? best : '.';
    }
    out.push(row);
  }
  return out;
}

/** Estira o encoge un sprite a `w` × `h` píxeles, sin mezclar colores */
export function resize(rows: Sprite, w: number, h: number): Sprite {
  return Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => rows[Math.floor(((y + 0.5) * rows.length) / h)][Math.floor(((x + 0.5) * rows[0].length) / w)]).join(''),
  );
}

/** Pinta un sprite en un lienzo de su tamaño, un píxel del lienzo por carácter */
export function bake(rows: Sprite, flip = false): HTMLCanvasElement {
  if (flip) rows = rows.map((row) => [...row].reverse().join(''));
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  const ctx = canvas.getContext('2d')!;
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (!COLORS[c]) return;
      ctx.fillStyle = COLORS[c];
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  return canvas;
}

/**
 * Letras de 3 × 5 píxeles para los rótulos: de cada una, sus cinco filas de
 * arriba abajo. Las tildes y diéresis se pintan aparte, encima (`drawText`).
 */
const FONT: Record<string, string> = {
  A: '.#. #.# ### #.# #.#',
  B: '##. #.# ##. #.# ##.',
  C: '.## #.. #.. #.. .##',
  D: '##. #.# #.# #.# ##.',
  E: '### #.. ##. #.. ###',
  F: '### #.. ##. #.. #..',
  G: '.## #.. #.# #.# .##',
  H: '#.# #.# ### #.# #.#',
  I: '### .#. .#. .#. ###',
  J: '..# ..# ..# #.# .#.',
  K: '#.# #.# ##. #.# #.#',
  L: '#.. #.. #.. #.. ###',
  M: '#.# ### ### #.# #.#',
  N: '##. #.# #.# #.# #.#',
  O: '.#. #.# #.# #.# .#.',
  P: '##. #.# ##. #.. #..',
  Q: '.#. #.# #.# ### .##',
  R: '##. #.# ##. #.# #.#',
  S: '.## #.. .#. ..# ##.',
  T: '### .#. .#. .#. .#.',
  U: '#.# #.# #.# #.# ###',
  V: '#.# #.# #.# #.# .#.',
  W: '#.# #.# ### ### #.#',
  X: '#.# #.# .#. #.# #.#',
  Y: '#.# #.# .#. .#. .#.',
  Z: '### ..# .#. #.. ###',
  0: '### #.# #.# #.# ###',
  1: '.#. ##. .#. .#. ###',
  2: '##. ..# .#. #.. ###',
  3: '##. ..# .#. ..# ##.',
  4: '#.# #.# ### ..# ..#',
  5: '### #.. ##. ..# ##.',
  6: '.## #.. ### #.# ###',
  7: '### ..# .#. .#. .#.',
  8: '### #.# ### #.# ###',
  9: '### #.# ### ..# ##.',
  '-': '... ... ### ... ...',
  '.': '... ... ... ... .#.',
  '!': '.#. .#. .#. ... .#.',
};

/** Lo que mide un rótulo, en píxeles */
export function textWidth(text: string) {
  let width = 0;
  for (const letter of text.normalize('NFC')) width += letter === ' ' ? 3 : 4;
  return Math.max(0, width - 1);
}

/**
 * Escribe un rótulo en mayúsculas con la esquina de arriba a la izquierda de
 * las letras en (x, y). Las tildes ocupan dos filas más por encima.
 */
export function drawText(c: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  c.fillStyle = color;
  for (const letter of text.normalize('NFC')) {
    if (letter === ' ') {
      x += 3;
      continue;
    }
    const [base, mark] = letter.normalize('NFD');
    const rows = FONT[base]?.split(' ') ?? [];
    rows.forEach((row, j) => [...row].forEach((dot, i) => dot === '#' && c.fillRect(x + i, y + j, 1, 1)));
    // Tilde, diéresis y la virgulilla de la eñe
    if (mark === '\u0301') c.fillRect(x + 1, y - 2, 1, 1);
    else if (mark === '\u0308') {
      c.fillRect(x, y - 2, 1, 1);
      c.fillRect(x + 2, y - 2, 1, 1);
    } else if (mark === '\u0303') c.fillRect(x, y - 2, 3, 1);
    x += 4;
  }
}
