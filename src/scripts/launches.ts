/**
 * Lanzamientos en los márgenes (solo en pantallas anchas, donde se ve el campo
 * de cuadrados de MarginField). De vez en cuando, un astronauta en pixel art
 * monta un cohete encima de un cuadrado y se aparta; el cohete despega con su
 * llama y su humo, abre el paracaídas en el apogeo y baja planeando hasta otro
 * cuadrado del mismo margen. El siguiente lanzamiento sale de ahí, y tras unos
 * saltos cambia al otro margen. Guiño a Lucentum, el cohete del club de
 * cohetería de MultitecUA, que se recuperó con paracaídas.
 *
 * Con «reducir movimiento» activado no se lanza nada. Con ?cohetes en la URL
 * los lanzamientos van seguidos, para verlos sin esperar.
 */

/** Un sprite: filas de caracteres. k = tinta, r = rojo, p = papel, . = vacío */
type Sprite = string[];

/** Píxeles de pantalla por píxel del sprite */
const PX = 2;

const COLORS: Record<string, string> = {
  k: 'var(--ink)',
  r: 'var(--red)',
  p: 'var(--paper)',
};

const ROCKET: Sprite = [
  '..r..',
  '.rrr.',
  '.kkk.',
  '.kpk.',
  '.kkk.',
  '.kkk.',
  '.kkk.',
  'rkkkr',
  'rkkkr',
  'r.k.r',
];

const FLAME: [Sprite, Sprite] = [
  ['.r.', 'rrr', '.r.'],
  ['rrr', '.r.', '.r.'],
];

/** Astronauta: casco con visera y dos posturas para «trabajar» */
const ASTRONAUT: [Sprite, Sprite] = [
  ['.kkkk.', 'kppkkk', 'kkkkkk', '.kkkk.', 'kkkkkk', '.kkkk.', '.k..k.', '.k..k.'],
  ['.kkkk.', 'kppkkk', 'kkkkkk', 'k.kk.k', '.kkkk.', '.kkkk.', '.k..k.', 'k....k'],
];

const PARACHUTE: Sprite = [
  '..rrrrr..',
  '.rrrrrrrr',
  'rrrrrrrrr',
  'k...k...k',
  '.k..k..k.',
  '..k.k.k..',
];

const NS = 'http://www.w3.org/2000/svg';

const widthOf = (s: Sprite) => s[0].length * PX;
const heightOf = (s: Sprite) => s.length * PX;

/** Dibuja un sprite como SVG de rectángulos, nítido y sin eventos de ratón */
function draw(rows: Sprite): SVGSVGElement {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', String(widthOf(rows)));
  svg.setAttribute('height', String(heightOf(rows)));
  svg.setAttribute('viewBox', `0 0 ${rows[0].length} ${rows.length}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.display = 'block';
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (!COLORS[c]) return;
      const rect = document.createElementNS(NS, 'rect');
      rect.setAttribute('x', String(x));
      rect.setAttribute('y', String(y));
      rect.setAttribute('width', '1');
      rect.setAttribute('height', '1');
      rect.style.fill = COLORS[c];
      svg.append(rect);
    }),
  );
  return svg;
}

/** Un elemento colocado a mano, que no se lleva clics ni lo leen los lectores */
function layer(): HTMLDivElement {
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  Object.assign(el.style, { position: 'absolute', pointerEvents: 'none' });
  return el;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const rand = ([min, max]: [number, number]) => min + Math.random() * (max - min);
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/**
 * El cohete con sus piezas: paracaídas encima (oculto), el cuerpo y la llama
 * debajo (oculta). Mide lo que el cuerpo; el resto sobresale.
 */
function makeRocket() {
  const group = layer();
  Object.assign(group.style, { width: `${widthOf(ROCKET)}px`, height: `${heightOf(ROCKET)}px` });

  const body = draw(ROCKET);

  const chute = draw(PARACHUTE);
  Object.assign(chute.style, {
    position: 'absolute',
    left: `${(widthOf(ROCKET) - widthOf(PARACHUTE)) / 2}px`,
    bottom: '100%',
    opacity: '0',
    transformOrigin: '50% 100%',
  });

  const flames = FLAME.map((f) => {
    const svg = draw(f);
    Object.assign(svg.style, {
      position: 'absolute',
      left: `${(widthOf(ROCKET) - widthOf(f)) / 2}px`,
      top: '100%',
      visibility: 'hidden',
    });
    return svg;
  });

  group.append(chute, body, ...flames);
  return { group, chute, flames };
}

/** Posición de un elemento respecto al margen (field), que es position: fixed */
function within(field: HTMLElement, el: Element) {
  const f = field.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { left: r.left - f.left, top: r.top - f.top, width: r.width, height: r.height };
}

/** Una bocanada de humo que se deshace */
function puff(field: HTMLElement, x: number, y: number) {
  const p = layer();
  const size = PX * 2;
  Object.assign(p.style, {
    left: `${x - size / 2 + (Math.random() - 0.5) * 4}px`,
    top: `${y}px`,
    width: `${size}px`,
    height: `${size}px`,
    background: 'var(--ink-faint)',
  });
  field.append(p);
  p.animate(
    [
      { opacity: 0.8, transform: 'scale(1)' },
      { opacity: 0, transform: `translate(${(Math.random() - 0.5) * 10}px, 8px) scale(2.5)` },
    ],
    { duration: 900, easing: 'ease-out' },
  ).finished.then(() => p.remove());
}

/** Un lanzamiento completo, de un cuadrado a otro del mismo margen */
async function launch(field: HTMLElement, from: HTMLElement, to: HTMLElement) {
  const rocketW = widthOf(ROCKET);
  const rocketH = heightOf(ROCKET);

  // 1. En el cuadrado de salida aparecen el cohete y el astronauta. Van dentro
  //    del cuadrado para moverse con su deriva.
  const { group, chute, flames } = makeRocket();
  const astronautW = widthOf(ASTRONAUT[0]);
  const gap = PX * 2;
  // Si cabe, el cohete va centrado y el astronauta a su izquierda; en los
  // cuadrados pequeños, cada uno en un extremo para que los dos pisen suelo
  const roomy = from.offsetWidth >= rocketW + 2 * (astronautW + gap);
  const rocketLeft = roomy ? Math.round(from.offsetWidth / 2 - rocketW / 2) : from.offsetWidth - rocketW;
  const astronautLeft = roomy ? rocketLeft - astronautW - gap : 0;
  Object.assign(group.style, { left: `${rocketLeft}px`, bottom: '100%' });

  const astronaut = layer();
  const poses = ASTRONAUT.map(draw);
  poses[1].style.display = 'none';
  astronaut.append(...poses);
  Object.assign(astronaut.style, { left: `${astronautLeft}px`, bottom: '100%' });

  from.append(group, astronaut);
  await Promise.all(
    [group, astronaut].map((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 }).finished),
  );

  // 2. Lo monta: alterna las dos posturas
  for (let i = 0; i < 6; i++) {
    poses[0].style.display = i % 2 ? 'block' : 'none';
    poses[1].style.display = i % 2 ? 'none' : 'block';
    await wait(260);
  }
  poses[0].style.display = 'block';
  poses[1].style.display = 'none';

  // 3. Se aparta
  await astronaut.animate(
    [
      { opacity: 1, transform: 'translateX(0)' },
      { opacity: 0, transform: `translateX(-${PX * 6}px)` },
    ],
    { duration: 600, easing: 'ease-in', fill: 'forwards' },
  ).finished;
  astronaut.remove();

  // 4. Encendido: la llama parpadea
  let frame = 0;
  const flicker = setInterval(() => {
    flames.forEach((f, i) => (f.style.visibility = i === frame % 2 ? 'visible' : 'hidden'));
    frame++;
  }, 90);
  await wait(700);

  // 5. Despegue: el cohete pasa al margen, en la misma posición, y sube
  //    frenando hasta el apogeo, un poco inclinado hacia el destino
  const start = within(field, group);
  from.removeChild(group);
  Object.assign(group.style, { left: `${start.left}px`, top: `${start.top}px`, bottom: 'auto' });
  field.append(group);

  const target = within(field, to);
  const endLeft = target.left + target.width / 2 - rocketW / 2;
  const header = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
  const apexTop = Math.max(header + heightOf(PARACHUTE) + 12, Math.min(start.top, target.top - rocketH) - rand([110, 180]));
  const apex = { x: (endLeft - start.left) * 0.45, y: apexTop - start.top };
  const tilt = Math.sign(apex.x) * 12;

  const smoke = setInterval(() => {
    const r = within(field, group);
    puff(field, r.left + r.width / 2, r.top + r.height);
  }, 80);
  await group.animate(
    [
      { transform: 'translate(0, 0) rotate(0deg)' },
      { transform: `translate(${apex.x * 0.3}px, ${apex.y * 0.55}px) rotate(${tilt}deg)`, offset: 0.4 },
      { transform: `translate(${apex.x}px, ${apex.y}px) rotate(${tilt / 2}deg)` },
    ],
    { duration: 1600, easing: 'cubic-bezier(0.25, 0.8, 0.35, 1)', fill: 'forwards' },
  ).finished;
  clearInterval(smoke);
  clearInterval(flicker);
  flames.forEach((f) => (f.style.visibility = 'hidden'));

  // 6. Apogeo: se abre el paracaídas
  chute.style.opacity = '1';
  await chute.animate([{ transform: 'scale(0.2)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], {
    duration: 350,
    easing: 'ease-out',
  }).finished;

  // 7. Descenso planeando hasta el cuadrado de destino (su posición de ahora,
  //    que con la deriva se ha movido un poco), balanceándose
  const landing = within(field, to);
  const land = {
    x: landing.left + landing.width / 2 - rocketW / 2 - start.left,
    y: landing.top - rocketH - start.top,
  };
  const sway = group.animate(
    [{ rotate: `${tilt / 2}deg` }, { rotate: '-7deg' }, { rotate: '6deg' }, { rotate: '-4deg' }, { rotate: '0deg' }],
    { duration: 3800, easing: 'ease-in-out' },
  );
  await group.animate(
    [
      { transform: `translate(${apex.x}px, ${apex.y}px)` },
      { transform: `translate(${land.x}px, ${land.y}px)` },
    ],
    { duration: 3800, easing: 'cubic-bezier(0.45, 0, 0.55, 1)', fill: 'forwards' },
  ).finished;
  sway.cancel();

  // 8. Aterrizaje: el paracaídas se pliega, el cohete se queda un momento y se va
  await chute.animate([{ opacity: 1, transform: 'scaleY(1)' }, { opacity: 0, transform: 'scaleY(0.2)' }], {
    duration: 400,
    fill: 'forwards',
  }).finished;
  await wait(900);
  await group.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' }).finished;
  group.remove();
}

/** Programa los lanzamientos: de vez en cuando, nunca seguidos (salvo con ?cohetes) */
export function startLaunches() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const preview = new URLSearchParams(location.search).has('cohetes');
  const firstDelay: [number, number] = preview ? [800, 1200] : [20_000, 35_000];
  const between: [number, number] = preview ? [1_500, 2_500] : [40_000, 80_000];
  /** Saltos seguidos en un margen antes de pasar al otro */
  const HOPS = 3;

  let side: 'left' | 'right' = Math.random() < 0.5 ? 'left' : 'right';
  let from: HTMLElement | null = null;
  let hops = 0;
  let flying = false;

  const schedule = (range: [number, number]) => setTimeout(run, rand(range));

  async function run() {
    const field = document.querySelector<HTMLElement>(`.field.${side}`);
    // Solo con la pestaña a la vista y con el margen en pantalla
    if (flying || document.hidden || !field || getComputedStyle(field).display === 'none') {
      return schedule(between);
    }

    // La puerta del libro de visitas no hace de plataforma
    const squares = [...field.querySelectorAll<HTMLElement>('.sq:not(.door)')];
    if (squares.length < 2) return schedule(between);

    if (!from || !squares.includes(from)) from = pick(squares);
    const to = pick(squares.filter((s) => s !== from));

    flying = true;
    try {
      await launch(field, from, to);
    } catch {
      // Si algo falla (se cerró la página, se redimensionó...), se sigue sin más
    }
    flying = false;

    from = to;
    if (++hops >= HOPS) {
      hops = 0;
      side = side === 'left' ? 'right' : 'left';
      from = null;
    }
    schedule(between);
  }

  schedule(firstDelay);
}
