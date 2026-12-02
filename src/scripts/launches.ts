/**
 * Lanzamientos en los márgenes (solo en pantallas anchas, donde se ve el campo
 * de cuadrados de MarginField). De vez en cuando, un astronauta en pixel art
 * monta un cohete encima de un cuadrado y se aparta; el cohete despega con su
 * llama y su humo, abre el paracaídas en el apogeo y baja hasta otro cuadrado
 * del mismo margen. El siguiente lanzamiento sale de ahí o, al azar,
 * del otro margen. Guiño a Lucentum, el cohete del club de cohetería de
 * MultitecUA, que se recuperó con paracaídas.
 *
 * El vuelo sigue un modelo físico sencillo (empuje, gravedad, paracaídas con
 * velocidad terminal) que se calcula entero antes de despegar y se reproduce
 * como una sola animación: sin empalmes, sin temporizadores y sin leer
 * posiciones durante el vuelo, que es lo que da tirones.
 *
 * Con «reducir movimiento» activado no se lanza nada. Con ?cohetes en la URL
 * los lanzamientos van seguidos, para verlos sin esperar.
 */

// ---------- sprites ----------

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
  ['.r.', 'rrr', 'rrr', '.r.'],
  ['rrr', 'rrr', '.r.', '...'],
];

/** Astronauta: casco con visera y dos posturas para «trabajar» */
const ASTRONAUT: [Sprite, Sprite] = [
  ['.kkkk.', 'kppkkk', 'kkkkkk', '.kkkk.', 'kkkkkk', '.kkkk.', '.k..k.', '.k..k.'],
  ['.kkkk.', 'kppkkk', 'kkkkkk', 'k.kk.k', '.kkkk.', '.kkkk.', '.k..k.', 'k....k'],
];

const PARACHUTE: Sprite = [
  '..rrrrr..',
  '.rrrrrrr.',
  'rrrrrrrrr',
  'k...k...k',
  '.k..k..k.',
  '..k.k.k..',
];

const NS = 'http://www.w3.org/2000/svg';

const widthOf = (s: Sprite) => s[0].length * PX;
const heightOf = (s: Sprite) => s.length * PX;

const ROCKET_W = widthOf(ROCKET);
const ROCKET_H = heightOf(ROCKET);

/** Dibuja un sprite como SVG de rectángulos */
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
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const smooth = (u: number) => {
  const c = clamp(u, 0, 1);
  return c * c * (3 - 2 * c);
};
const DEG = 180 / Math.PI;

// ---------- el cohete ----------

/**
 * El cohete con sus piezas: paracaídas encima (oculto), el cuerpo y la llama
 * debajo (oculta). La caja mide lo que el cuerpo; el resto sobresale.
 */
function makeRocket() {
  const group = layer();
  Object.assign(group.style, { width: `${ROCKET_W}px`, height: `${ROCKET_H}px`, willChange: 'transform' });

  const chute = draw(PARACHUTE);
  Object.assign(chute.style, {
    position: 'absolute',
    left: `${(ROCKET_W - widthOf(PARACHUTE)) / 2}px`,
    bottom: '100%',
    opacity: '0',
    transformOrigin: '50% 100%',
  });

  // Dos fotogramas de llama superpuestos que se alternan
  const flame = layer();
  Object.assign(flame.style, { left: `${(ROCKET_W - widthOf(FLAME[0])) / 2}px`, top: '100%', opacity: '0' });
  const frames = FLAME.map((f) => draw(f));
  frames[1].style.position = 'absolute';
  frames[1].style.inset = '0';
  flame.append(...frames);
  const flicker = { duration: 150, iterations: Infinity };
  frames[0].animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], flicker);
  frames[1].animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1, offset: 0.5 }, { opacity: 1 }], flicker);

  group.append(chute, draw(ROCKET), flame);
  return { group, chute, flame };
}

// ---------- física del vuelo ----------

/** Aceleración del motor y gravedad, en px/s². Dan vuelos de 1 a 2 s de subida */
const THRUST = 900;
const GRAVITY = 500;

interface Pose {
  /** Desplazamiento desde la plataforma, en px (y hacia abajo) */
  x: number;
  y: number;
  /** Giro en grados; 0 = morro arriba, positivo = hacia la derecha */
  angle: number;
}

interface Flight {
  /** Duración total, en s */
  total: number;
  /** Fin del empuje y apogeo, en s desde el despegue */
  burnout: number;
  apogee: number;
  at(t: number): Pose;
}

/**
 * Calcula el vuelo desde la plataforma (0, 0) hasta aterrizar en (dx, dy),
 * pasando por un apogeo a `height` px por encima de la plataforma.
 *
 * 1. Empuje: acelera desde parado, un poco inclinado hacia el destino.
 * 2. Inercia: sin motor, la gravedad lo frena hasta el apogeo mientras sigue
 *    avanzando de lado, así que el morro va cayendo hacia la horizontal.
 * 3. Paracaídas: se abre en el apogeo; la caída tiende a una velocidad
 *    terminal, el impulso lateral se pierde y el viento lo lleva hasta el
 *    destino, con un balanceo de péndulo que se va amortiguando.
 */
function plan(dx: number, dy: number, height: number): Flight {
  // Subida: tiempo de empuje para que, con la inercia, llegue justo a `height`
  const tb = Math.sqrt(height / (THRUST / 2 + (THRUST * THRUST) / (2 * GRAVITY)));
  const vb = THRUST * tb;
  const tc = vb / GRAVITY;
  const apogee = tb + tc;

  // Velocidad lateral para llegar al apogeo a medio camino, sin inclinarse más de ~35°
  const vx = clamp((0.55 * dx) / (tb / 2 + tc), -0.7 * vb, 0.7 * vb);
  const apogeeX = vx * (tb / 2 + tc);

  // Bajada: velocidad terminal para tardar algo razonable en caer lo que haya
  const drop = dy + height;
  const tauY = 0.3;
  const td = clamp(drop / 100 + tauY, 0.9, 4.2);
  const terminal = drop / (td - tauY * (1 - Math.exp(-td / tauY)));
  const tauX = 0.45;
  const carried = (u: number) => vx * tauX * (1 - Math.exp(-u / tauX));
  const wind = dx - apogeeX - carried(td);

  // El morro sigue a la velocidad, con un suelo para que no vuelque de golpe
  // en el apogeo cuando casi no hay velocidad vertical
  const heading = (vxNow: number, vyUp: number) => Math.atan2(vxNow, Math.max(vyUp, 0) + 0.35 * Math.abs(vx) + 25) * DEG;
  const apogeeAngle = heading(vx, 0);

  return {
    total: apogee + td,
    burnout: tb,
    apogee,
    at(t) {
      if (t <= tb) {
        return { x: (vx / tb) * t * t * 0.5, y: -0.5 * THRUST * t * t, angle: heading((vx * t) / tb, THRUST * t) };
      }
      if (t <= apogee) {
        const c = t - tb;
        return {
          x: 0.5 * vx * tb + vx * c,
          y: -(0.5 * THRUST * tb * tb + vb * c - 0.5 * GRAVITY * c * c),
          angle: heading(vx, vb - GRAVITY * c),
        };
      }
      const u = Math.min(t - apogee, td);
      // Se endereza al abrirse el paracaídas y se queda balanceando; al llegar, recto
      const righting = apogeeAngle * Math.exp(-u / 0.25) * Math.cos((2 * Math.PI * u) / 0.9);
      const sway = 8 * (1 - Math.exp(-u / 0.3)) * Math.exp(-u / 2) * Math.sin((2 * Math.PI * u) / 1.5);
      const settle = 1 - smooth((u - (td - 0.5)) / 0.5);
      return {
        x: apogeeX + carried(u) + wind * smooth(u / td),
        y: -height + terminal * (u - tauY * (1 - Math.exp(-u / tauY))),
        angle: (righting + sway) * settle,
      };
    },
  };
}

// ---------- humo ----------

/** Una bocanada de humo que aparece en su momento (delay) y se deshace sola */
function puff(field: HTMLElement, x: number, y: number, delay: number, drift: [number, number]) {
  const p = layer();
  const size = PX * 2;
  Object.assign(p.style, {
    left: `${x - size / 2}px`,
    top: `${y - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    background: 'var(--ink-faint)',
    opacity: '0',
  });
  field.append(p);
  p.animate(
    [
      { opacity: 0, transform: 'translate(0, 0) scale(0.6)' },
      { opacity: 0.8, transform: 'translate(0, 0) scale(1)', offset: 0.1 },
      { opacity: 0, transform: `translate(${drift[0]}px, ${drift[1]}px) scale(2.8)` },
    ],
    { duration: rand([800, 1200]), delay, easing: 'ease-out', fill: 'both' },
  ).finished.then(() => p.remove());
}

// ---------- un lanzamiento ----------

/** Posición de un elemento respecto al margen (field), que es position: fixed */
function within(field: HTMLElement, el: Element) {
  const f = field.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { left: r.left - f.left, top: r.top - f.top, width: r.width, height: r.height };
}

/** Un lanzamiento completo, de un cuadrado a otro del mismo margen */
async function launch(field: HTMLElement, from: HTMLElement, to: HTMLElement) {
  // Los dos cuadrados dejan de derivar mientras dura: así la plataforma y el
  // punto de aterrizaje no se mueven y todo se puede calcular de antemano
  const pads = [from, to];
  pads.forEach((sq) => (sq.style.animationPlayState = 'paused'));
  /** Lo que hay en pantalla, para retirarlo si el lanzamiento se corta a medias */
  const onStage: Element[] = [];

  try {
    // 1. En el cuadrado de salida aparecen el cohete y el astronauta
    const { group, chute, flame } = makeRocket();
    onStage.push(group);
    const astronautW = widthOf(ASTRONAUT[0]);
    const gap = PX * 2;
    // Si cabe, el cohete va centrado y el astronauta a su izquierda; en los
    // cuadrados pequeños, cada uno en un extremo para que los dos pisen suelo
    const roomy = from.offsetWidth >= ROCKET_W + 2 * (astronautW + gap);
    const rocketLeft = roomy ? Math.round(from.offsetWidth / 2 - ROCKET_W / 2) : from.offsetWidth - ROCKET_W;
    const astronautLeft = roomy ? rocketLeft - astronautW - gap : 0;
    Object.assign(group.style, { left: `${rocketLeft}px`, bottom: '100%' });

    const astronaut = layer();
    onStage.push(astronaut);
    const poses = ASTRONAUT.map(draw);
    poses[1].style.display = 'none';
    astronaut.append(...poses);
    Object.assign(astronaut.style, { left: `${astronautLeft}px`, bottom: '100%' });

    from.append(group, astronaut);
    await Promise.all(
      [group, astronaut].map((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 }).finished),
    );

    // 2. Lo monta: alterna las dos posturas
    for (let i = 0; i < 6; i++) {
      poses[0].style.display = i % 2 ? 'block' : 'none';
      poses[1].style.display = i % 2 ? 'none' : 'block';
      await wait(240);
    }
    poses[0].style.display = 'block';
    poses[1].style.display = 'none';

    // 3. Se aparta a pasitos, como en un juego de 8 bits. Donde hay sitio se
    //    queda mirando el despegue; en los cuadrados pequeños se va antes
    const retreat = roomy ? Math.min(astronautLeft, PX * 6) : 0;
    if (retreat > 0) {
      await astronaut.animate([{ transform: 'translateX(0)' }, { transform: `translateX(-${retreat}px)` }], {
        duration: 450,
        easing: 'steps(3, end)',
        fill: 'forwards',
      }).finished;
    }
    const leave = astronaut.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 500,
      delay: retreat > 0 ? 1600 : 0,
      fill: 'forwards',
    });
    leave.finished.then(() => astronaut.remove());
    if (retreat === 0) await leave.finished;

    // 4. Encendido: la llama aparece un momento antes de soltar el cohete
    flame.style.opacity = '1';
    await wait(450);

    // 5. Vuelo. El cohete pasa del cuadrado al margen, en la misma posición,
    //    y todo lo demás se deja programado: trayectoria, llama, paracaídas y humo
    const start = within(field, group);
    const target = within(field, to);
    const landLeft = target.left + target.width / 2 - ROCKET_W / 2;
    const landTop = target.top - ROCKET_H;
    // Apogeo por encima de los dos cuadrados, sin meterse bajo la cabecera
    const ceiling = (document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0) + heightOf(PARACHUTE) + 8;
    const highest = Math.min(start.top, landTop);
    const apexTop = Math.min(Math.max(ceiling, highest - rand([90, 150])), highest - 20);
    const flight = plan(landLeft - start.left, landTop - start.top, start.top - apexTop);

    from.removeChild(group);
    Object.assign(group.style, { left: `${start.left}px`, top: `${start.top}px`, bottom: 'auto' });
    field.append(group);

    // Trayectoria: una muestra por fotograma, en una sola animación
    const samples = Math.ceil(flight.total * 60);
    const keyframes = Array.from({ length: samples + 1 }, (_, i) => {
      const p = flight.at((i / samples) * flight.total);
      return { transform: `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px) rotate(${p.angle.toFixed(2)}deg)` };
    });
    const flying = group.animate(keyframes, { duration: flight.total * 1000, easing: 'linear', fill: 'forwards' });

    // La llama se apaga al acabarse el motor
    const cut = flight.burnout / flight.total;
    flame.animate([{ opacity: 1 }, { opacity: 1, offset: cut }, { opacity: 0, offset: cut }, { opacity: 0 }], {
      duration: flight.total * 1000,
      fill: 'forwards',
    });

    // El paracaídas se abre de golpe en el apogeo
    chute.animate(
      [
        { opacity: 0, transform: 'scale(0.2)' },
        { opacity: 1, transform: 'scale(1.2)', offset: 0.6 },
        { opacity: 1, transform: 'scale(1)' },
      ],
      { duration: 300, delay: flight.apogee * 1000, easing: 'ease-out', fill: 'both' },
    );

    // Humo: una nube en la plataforma y la estela que deja la tobera mientras
    // dura el motor (y un poco más). Las posiciones salen de la trayectoria
    for (let i = 0; i < 5; i++) {
      puff(field, start.left + ROCKET_W / 2, start.top + ROCKET_H, i * 40, [rand([-16, 16]), rand([-2, 6])]);
    }
    for (let t = 0.04; t < flight.burnout + 0.2; t += 0.045) {
      const p = flight.at(t);
      const a = p.angle / DEG;
      const tailX = start.left + p.x + ROCKET_W / 2 - Math.sin(a) * (ROCKET_H / 2);
      const tailY = start.top + p.y + ROCKET_H / 2 + Math.cos(a) * (ROCKET_H / 2);
      puff(field, tailX, tailY, t * 1000, [rand([-5, 5]), rand([4, 12])]);
    }

    await flying.finished;

    // 6. Aterrizaje: el cohete pasa a ser del cuadrado de destino, en el mismo
    //    sitio, y los cuadrados vuelven a derivar con él encima
    flying.cancel();
    Object.assign(group.style, {
      left: `${to.offsetWidth / 2 - ROCKET_W / 2}px`,
      top: 'auto',
      bottom: '100%',
    });
    to.append(group);
    pads.forEach((sq) => (sq.style.animationPlayState = ''));

    await chute.animate(
      [
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: 'scale(1.1, 0.2)' },
      ],
      { duration: 450, easing: 'ease-in', fill: 'forwards' },
    ).finished;
    await wait(1100);
    await group.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' }).finished;
    group.remove();
  } catch (error) {
    onStage.forEach((el) => el.remove());
    throw error;
  } finally {
    pads.forEach((sq) => (sq.style.animationPlayState = ''));
  }
}

// ---------- cuándo se lanza ----------

/** Programa los lanzamientos: de vez en cuando, nunca seguidos (salvo con ?cohetes) */
export function startLaunches() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const preview = new URLSearchParams(location.search).has('cohetes');
  // En ms. El primero sale pronto, para que se vea, y luego pasa un rato
  // entre uno y otro, para que sea una sorpresa y no un adorno constante
  const firstDelay: [number, number] = preview ? [800, 1200] : [10_000, 20_000];
  const between: [number, number] = preview ? [1_500, 2_500] : [30_000, 60_000];
  /**
   * Probabilidad de que el siguiente lanzamiento sea en el otro margen. Sin un
   * número fijo de saltos por lado: a veces uno solo, a veces varios seguidos
   */
  const SWITCH_SIDE = 0.4;

  let side: 'left' | 'right' = Math.random() < 0.5 ? 'left' : 'right';
  let from: HTMLElement | null = null;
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

    // El siguiente sale de donde aterrizó este, salvo que toque cambiar de
    // margen: entonces empieza en un cuadrado cualquiera del otro lado
    from = to;
    if (Math.random() < SWITCH_SIDE) {
      side = side === 'left' ? 'right' : 'left';
      from = null;
    }
    schedule(between);
  }

  schedule(firstDelay);
}
