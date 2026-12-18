/**
 * Los planetas de los márgenes y cómo se pintan. Cada uno es una esfera en
 * pixel art: la textura (continentes, bandas, cráteres) se envuelve sobre la
 * esfera y gira con ella, y la luz, que viene de arriba a la izquierda, se
 * resuelve en cuatro tonos con tramado.
 *
 * La mayoría van solos; unos pocos tienen compañero (una luna, o un gemelo en
 * un planeta doble) y giran uno alrededor del otro. Van por dos carriles que
 * se cruzan: los grandes por el de fuera y los pequeños junto a la columna,
 * en sentido contrario. El movimiento lo pone la física
 * (src/scripts/space/flight.ts); aquí se dice cómo es cada uno, por qué
 * carril va y con qué empieza.
 */
import { DT, SEAT, orbitPair, type Body, type Lane } from './flight';
import { bayer, valueNoise } from './noise';

/** Cuatro tonos, de la zona iluminada a la sombra */
type Ramp = [string, string, string, string];

export interface PlanetSpec {
  /** Radio, en unidades del margen (ver `layout`) */
  size: number;
  /** rock: manchas · gas: bandas · ocean: continentes y casquetes · moon: cráteres */
  kind: 'rock' | 'gas' | 'ocean' | 'moon';
  ramp: Ramp;
  /** Colores de la segunda materia: manchas, bandas alternas, tierra, cráteres */
  alt: Ramp;
  /** Segundos por vuelta; negativo gira al revés */
  spin: number;
  ring?: { inner: number; outer: number; tilt: number; light: string; dark: string };
  /** La Luna: se pinta con la fase que tiene hoy la de verdad */
  moon?: boolean;
  /** Si tiene un satélite artificial en órbita */
  satellite?: boolean;
  /** El planeta con vacas: el que visita el platillo */
  home?: boolean;
  seed: number;
}

export interface SystemSpec {
  side: 'left' | 'right';
  /** Carril: 0, el de fuera, con los grandes; 1, el que pasa junto a la columna, con los pequeños */
  lane: 0 | 1;
  planet: PlanetSpec;
  /** Compañero, si lo tiene: una luna o un gemelo */
  mate?: PlanetSpec;
  /** Distancia entre los centros de los dos, en unidades del margen */
  gap?: number;
}

const ICE: Ramp = ['#ffffff', '#e6f1ff', '#b4c8e6', '#7c8fb4'];
type Colors = Pick<PlanetSpec, 'ramp' | 'alt'>;
const GREY: Colors = {
  ramp: ['#f4f1e6', '#bdbab0', '#817e7c', '#46444d'],
  alt: ['#d6d3c8', '#9a978f', '#66636a', '#3a3842'],
};
const RED: Colors = {
  ramp: ['#ff8a6a', '#e3211b', '#a3151b', '#571021'],
  alt: ['#ffb08a', '#c9391f', '#7d1a1c', '#40101f'],
};
const TEAL: Colors = {
  ramp: ['#d8fff5', '#7ee0d0', '#3a9ea6', '#1d5a72'],
  alt: ['#f0fffb', '#a8efe2', '#58b8bc', '#2a6f86'],
};
const VIOLET: Colors = {
  ramp: ['#e0e6ff', '#9aa8f0', '#5a64c0', '#2f3478'],
  alt: ['#f2f4ff', '#bcc6fa', '#7682d6', '#3c4390'],
};
const MOSS: Colors = {
  ramp: ['#d9f08a', '#8fc24a', '#4f8a3a', '#27503a'],
  alt: ['#f2e9a0', '#c9a54a', '#8a6a34', '#4f3a2c'],
};
const LAVA: Colors = {
  ramp: ['#ffd28a', '#ff8a3c', '#c4482a', '#6a2030'],
  alt: ['#ffe9b0', '#ffb05a', '#e0663a', '#8a2c34'],
};
const SAND: Colors = {
  ramp: ['#fff6dc', '#e6cf9a', '#a88f6a', '#5f4f48'],
  alt: ['#fffaf0', '#f0deb4', '#bda47c', '#6f5f56'],
};

/**
 * La composición de cada margen. Dentro de cada carril van por orden de
 * importancia: si el margen es pequeño y alguno no cabe, se quedan fuera los
 * últimos. El rojo del sitio sigue presente en un planeta de cada lado.
 */
export const SYSTEMS: SystemSpec[] = [
  {
    side: 'left', lane: 0, gap: 0.38,
    planet: {
      size: 0.125, kind: 'ocean', spin: 55, seed: 37, satellite: true, home: true,
      ramp: ['#7fdcff', '#2f8fe0', '#1f5cab', '#172f6b'],
      alt: ['#a8ec7c', '#3fae5a', '#27774c', '#17453f'],
    },
    mate: { size: 0.045, kind: 'moon', spin: -90, seed: 23, moon: true, ...GREY },
  },
  { side: 'left', lane: 0, planet: { size: 0.11, kind: 'rock', spin: 70, seed: 11, ...RED } },
  { side: 'left', lane: 0, planet: { size: 0.09, kind: 'rock', spin: -80, seed: 91, ...MOSS } },
  { side: 'left', lane: 1, planet: { size: 0.065, kind: 'rock', spin: -60, seed: 41, ...TEAL } },
  { side: 'left', lane: 1, planet: { size: 0.055, kind: 'moon', spin: 65, seed: 29, ...VIOLET } },
  { side: 'left', lane: 1, planet: { size: 0.046, kind: 'rock', spin: 40, seed: 13, ...LAVA } },

  {
    side: 'right', lane: 0, gap: 0.38,
    planet: {
      size: 0.135, kind: 'gas', spin: 60, seed: 71,
      ramp: ['#fff0b8', '#f2b95c', '#c4803c', '#74462c'],
      alt: ['#ffe2a0', '#dc9648', '#a86832', '#603826'],
      ring: { inner: 1.35, outer: 2.05, tilt: -0.38, light: '#f6dca8', dark: '#b98a58' },
    },
    mate: { size: 0.045, kind: 'moon', spin: 80, seed: 67, ...GREY },
  },
  {
    side: 'right', lane: 0,
    planet: {
      size: 0.1, kind: 'gas', spin: 45, seed: 53, satellite: true,
      ramp: ['#ffc0f2', '#d86ad6', '#8f3fb0', '#4c2476'],
      alt: ['#ffe0fa', '#f09ae6', '#a958c4', '#5b2c86'],
    },
  },
  {
    side: 'right', lane: 0, gap: 0.24,
    planet: { size: 0.08, kind: 'rock', spin: 50, seed: 17, ...LAVA },
    mate: { size: 0.055, kind: 'moon', spin: -70, seed: 59, ...SAND },
  },
  { side: 'right', lane: 1, planet: { size: 0.06, kind: 'rock', spin: -50, seed: 83, ...RED } },
  { side: 'right', lane: 1, planet: { size: 0.052, kind: 'rock', spin: 75, seed: 47, ...TEAL } },
  { side: 'right', lane: 1, planet: { size: 0.046, kind: 'moon', spin: -45, seed: 31, ...VIOLET } },
];

/** Hueco hasta el borde de fuera del margen y hasta el de dentro, donde muerden los dientes de la página */
const EDGE = 4;
const TEETH = 5;
/** Hueco entre los dos carriles y, a lo largo de un carril, entre un sistema y el siguiente */
const CLEAR = 5;
const APART = 12;
/** Entre los dos de una pareja cabe el cohete posado en cualquiera de ellos */
const BETWEEN = 2 * SEAT;
/** Tamaño del epiciclo, en píxeles a lo ancho: el mínimo en cada carril, con el que ya va a gusto y el máximo */
const SWING_MIN = [1, 1.5];
const SWING_EASY = [3, 4.5];
const SWING_MAX = 12;
/**
 * Velocidad a la que se cruzan los dos carriles, en px/s, y la parte que
 * pone el de fuera: los grandes van algo más despacio
 */
const CROSSING = 4.6;
const OUTER_SHARE = 0.45;
/** Achatamiento del anillo: se ve casi de canto */
const SQUASH = 0.3;

/** Lo que sobresale un planeta de su centro, a lo ancho y a lo alto: el radio, o el anillo si llega más lejos */
function reachOf(spec: PlanetSpec, r: number): [number, number] {
  if (!spec.ring) return [r, r];
  const far = r * spec.ring.outer;
  const cos = Math.cos(spec.ring.tilt);
  const sin = Math.sin(spec.ring.tilt);
  return [Math.max(r, far * Math.hypot(cos, SQUASH * sin)), Math.max(r, far * Math.hypot(sin, SQUASH * cos))];
}

/** Un sistema (un planeta, o una pareja) mientras se le busca sitio */
interface Slot {
  planet: PlanetSpec;
  mate?: PlanetSpec;
  lane: number;
  ra: number;
  rb: number;
  /** Distancia entre los dos de la pareja, y lo mínimo que puede ser */
  gap: number;
  minGap: number;
  /** Lo que ocupa desde su centro, a lo ancho y a lo alto */
  wide: number;
  tall: number;
  /** Tamaño de su epiciclo y distancia de su línea al borde de fuera del margen */
  swing: number;
  out: number;
}

/**
 * Coloca los planetas de un margen de `width` × `height` píxeles del dibujo,
 * del que no se ven los `top` de arriba (la cabecera). La unidad de medida es
 * el ancho del margen, con un tope para que en los muy anchos no crezcan de más.
 *
 * Van por dos carriles: el de fuera, con los sistemas grandes, y el de
 * dentro, con los pequeños, en sentido contrario. A lo ancho tienen que caber
 * los dos, así que en los márgenes estrechos las parejas se juntan y, si ni
 * así, se quedan sin compañero. Lo que sobra se reparte: primero para que los
 * epiciclos sean más amplios y después para que cada planeta vaya por su
 * propia línea dentro del carril. A lo largo, se reparten por la vuelta que
 * da el carril, con huecos desiguales.
 *
 * Con `random`, cada visita sale distinta: hacia dónde va cada carril, el
 * orden y los huecos, la línea de cada planeta, su epiciclo y el punto de la
 * órbita en el que empieza cada pareja. Devuelve los planetas ya en marcha,
 * cada uno con su descripción.
 */
export function layout(
  side: 'left' | 'right',
  width: number,
  height: number,
  top: number,
  random?: () => number,
): { spec: PlanetSpec; body: Body }[] {
  const unit = Math.min(width, 110);
  const radius = (spec: PlanetSpec) => Math.max(3, Math.round(spec.size * unit));

  const slots: Slot[] = [];
  for (const system of SYSTEMS) {
    if (system.side !== side) continue;
    const ra = radius(system.planet);
    const rb = system.mate ? radius(system.mate) : 0;
    // La pareja no se junta más que esto: ni tapa el cohete ni roza el anillo
    const minGap = Math.max(ra + BETWEEN, reachOf(system.planet, ra)[0] + 3) + rb;
    slots.push({
      planet: system.planet, mate: system.mate, lane: system.lane, ra, rb, minGap,
      gap: Math.max(minGap, (system.gap ?? 0) * unit),
      wide: 0, tall: 0, swing: 0, out: 0,
    });
  }
  const measure = (s: Slot) => {
    [s.wide, s.tall] = reachOf(s.planet, s.ra);
    if (!s.mate) return;
    // Con compañero, cada uno gira a la distancia del centro que le toca por su masa
    const ma = s.ra * s.ra;
    const mb = s.rb * s.rb;
    s.wide = s.tall = Math.max((s.gap * mb) / (ma + mb) + Math.max(s.wide, s.tall), (s.gap * ma) / (ma + mb) + s.rb);
  };
  slots.forEach(measure);

  // A lo ancho: el sistema más ancho de cada carril, con un epiciclo mínimo, y el hueco entre los dos
  const lanes = [0, 1].map((k) => slots.filter((s) => s.lane === k));
  const widest = (k: number) => lanes[k].reduce((w, s) => Math.max(w, s.wide), 0);
  const room = width - EDGE - TEETH;
  const needed = (swing = SWING_MIN) =>
    lanes.reduce(
      (sum, lane, k) => sum + (lane.length ? 2 * (widest(k) + swing[k]) : 0),
      lanes[0].length && lanes[1].length ? CLEAR : 0,
    );
  // Para que los epiciclos tengan algo de sitio, las parejas se juntan un poco, sin apretarse
  for (;;) {
    const s = lanes.flat().reduce((p, q) => (q.wide > p.wide ? q : p));
    if (needed(SWING_EASY) <= room || !s.mate || s.gap - 1 < s.minGap + 6) break;
    s.gap -= 1;
    measure(s);
  }
  let squeezed = false;
  while (needed() > room) {
    // Cede el más ancho: la pareja se junta; si no puede más, pierde al compañero; y si va solo, se queda fuera
    const s = lanes.flat().reduce((p, q) => (q.wide > p.wide ? q : p));
    if (s.mate && s.gap > s.minGap) s.gap = Math.max(s.minGap, s.gap - 1);
    else if (s.mate && s.planet.home && !squeezed) {
      // La Tierra no se queda sin Luna tan fácilmente: antes encogen un poco los del otro carril
      squeezed = true;
      const limit = Math.max(3, widest(1 - s.lane) - 1);
      for (const other of lanes[1 - s.lane]) {
        if (other.mate || other.ra <= limit) continue;
        other.ra = limit;
        measure(other);
      }
    } else if (s.mate) s.mate = undefined;
    else lanes[s.lane].splice(lanes[s.lane].indexOf(s), 1);
    measure(s);
    if (!lanes[0].length && !lanes[1].length) return [];
  }

  // Lo que sobra a lo ancho: para epiciclos más amplios, para separar algo los
  // carriles de los bordes y, lo demás, para ensanchar los carriles
  const both = lanes[0].length > 0 && lanes[1].length > 0;
  const spare = room - needed();
  const grow = [0, 0];
  grow[1] = lanes[1].length ? Math.min(SWING_MAX - SWING_MIN[1], (spare / 2) * (both ? 0.55 : 1)) : 0;
  grow[0] = lanes[0].length ? Math.min(SWING_MAX - SWING_MIN[0], spare / 2 - grow[1]) : 0;
  const rest = spare - 2 * (grow[0] + grow[1]);
  const gaps = both ? 3 : 2;
  const pad = Math.min(10, rest / gaps);
  const widen = (rest - gaps * pad) / (both ? 4 : 2);
  const half = [0, 1].map((k) => (lanes[k].length ? widest(k) + SWING_MIN[k] + grow[k] + widen : 0));
  // Distancia del centro de cada carril al borde de fuera
  const centre = [EDGE + pad + half[0], width - TEETH - pad - half[1]];

  // Los dos carriles son dos órbitas vecinas: se cruzan tanto más deprisa
  // cuanto más separadas están y más rápido gira el conjunto. De ahí sale el
  // ritmo de los epiciclos, entre unos límites para que ni mareen ni se queden parados
  const apart = centre[1] - centre[0];
  const omega = both ? Math.min(0.09, Math.max(0.03, CROSSING / (1.5 * apart))) : 0.06;
  const speeds = both ? [OUTER_SHARE * CROSSING, (1 - OUTER_SHARE) * CROSSING] : [2.1, 2.1];
  const down = random ? random() < 0.5 : true;
  const dirs: (1 | -1)[] = down ? [1, -1] : [-1, 1];
  // Hacia qué lado gira el epiciclo: sale de qué carril adelanta a cuál
  const hand = (side === 'left' ? 1 : -1) * dirs[0];

  const out: { spec: PlanetSpec; body: Body }[] = [];
  lanes.forEach((lane, k) => {
    if (!lane.length) return;
    for (const s of lane) {
      // Su epiciclo cabe en lo que le sobra de carril y no llega a pararlo; con el resto, se sale de la línea del centro
      const slack = half[k] - s.wide;
      s.swing = Math.min(SWING_MAX, slack, (0.35 * speeds[k]) / omega) * (random ? 0.55 + 0.45 * random() : 0.8);
      s.out = centre[k] + (slack - s.swing) * (random ? 2 * random() - 1 : 0);
    }

    // A lo largo: la vuelta mide lo que se ve más lo que ocupa el más alto, para
    // que quepa entero fuera de la vista. Cada uno necesita sitio para su
    // epiciclo, que a lo alto mide el doble. Si no caben, epiciclos más pequeños
    // y, si ni así, fuera el último
    let loop = 0;
    let used = 0;
    const fit = () => {
      loop = height - top + 2 * lane.reduce((t, s) => Math.max(t, s.tall), 0) + 8;
      used = lane.reduce((sum, s) => sum + 2 * (s.tall + 2 * s.swing) + APART, 0);
    };
    fit();
    while (used > loop) {
      if (lane.some((s) => s.swing > 2)) lane.forEach((s) => (s.swing *= 0.8));
      else if (lane.length > 1) lane.pop();
      else break;
      fit();
    }
    if (random) {
      for (let i = lane.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [lane[i], lane[j]] = [lane[j], lane[i]];
      }
    }
    const weights = lane.map(() => (random ? 0.15 + random() : 1));
    const total = weights.reduce((sum, w) => sum + w, 0);

    const dir = dirs[k];
    const info: Lane = {
      dir,
      speed: speeds[k],
      cos: Math.cos(omega * DT),
      sin: Math.sin(omega * DT),
      exit: dir > 0 ? height + 2 : top - 2,
      loop,
    };
    let at = (random ? random() : 0.35) * loop;
    lane.forEach((s, i) => {
      const reach = s.tall + 2 * s.swing;
      at += reach;
      // Contando desde la línea de salida hacia atrás, que es por donde vienen
      const y = info.exit - dir * (at % loop);
      at += reach + APART + ((loop - used) * weights[i]) / total;

      const phase = random ? random() * Math.PI * 2 : out.length * 1.7;
      const ec = Math.cos(phase);
      const es = Math.sin(phase);
      const swingX = s.swing * omega;
      const swingY = hand * 2 * s.swing * omega;
      const cx = (side === 'left' ? s.out : width - s.out) + s.swing * ec;
      const cy = y - hand * 2 * s.swing * es;
      const first = out.length;
      const a: Body = {
        x: cx, y: cy, vx: 0, vy: 0, r: s.ra, mate: s.mate ? first + 1 : -1,
        halo: Math.ceil(reachOf(s.planet, s.ra)[1]), lane: info, swingX, swingY, ec, es,
      };
      out.push({ spec: s.planet, body: a });
      const moving = [a];
      if (s.mate) {
        const b: Body = { x: cx, y: cy, vx: 0, vy: 0, r: s.rb, mate: first, halo: s.rb, lane: info, swingX: 0, swingY: 0, ec: 1, es: 0 };
        out.push({ spec: s.mate, body: b });
        orbitPair(a, b, cx, cy, s.gap, random ? random() * Math.PI * 2 : first * 2.3);
        moving.push(b);
      }
      // La velocidad del carril y la del punto del epiciclo en el que empieza
      for (const body of moving) {
        body.vx -= swingX * es;
        body.vy += dir * info.speed - swingY * ec;
      }
    });
  });
  return out;
}

/** Dirección de la luz, normalizada: de arriba a la izquierda y algo de frente */
const LIGHT = { x: -0.55, y: -0.6, z: 0.58 };

/** Celdas de ruido alrededor del ecuador: la textura se repite al dar la vuelta */
const WRAP = 10;

export interface PlanetBitmap {
  canvas: HTMLCanvasElement;
  /** Distancia del centro al borde del lienzo, en píxeles: el radio, o el anillo si lo hay */
  ext: number;
}

/** Lo que sobresale un planeta de su centro, contando el anillo */
export const extentOf = (spec: PlanetSpec, r: number) => (spec.ring ? Math.ceil(r * spec.ring.outer) + 1 : r + 1);

/** La cara de la Luna a la que no le da el sol: se adivina, como con la luz cenicienta */
const NIGHT = ['#2b2e4a', '#242742'];

/**
 * Crea el pintor de un planeta: devuelve su dibujo para un giro dado (en
 * radianes). Con `phase` (de 0 a 1: 0 nueva, 0,5 llena), la luz no viene de
 * arriba a la izquierda sino de donde le toca al sol para esa fase de la
 * Luna, vista desde el hemisferio norte: en creciente se ilumina por la derecha.
 */
export function planetPainter(spec: PlanetSpec, r: number, phase?: number): (rot: number) => PlanetBitmap {
  const noise = valueNoise(spec.seed, WRAP);
  const ext = extentOf(spec, r);
  const size = ext * 2 + 1;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  // Medio píxel de más para que los discos pequeños salgan redondos
  const rr = r + 0.4;
  const ring = spec.ring;
  const cosT = ring ? Math.cos(ring.tilt) : 1;
  const sinT = ring ? Math.sin(ring.tilt) : 0;
  const sunX = Math.sin((phase ?? 0) * 2 * Math.PI);
  const sunZ = -Math.cos((phase ?? 0) * 2 * Math.PI);

  /** Materia de la superficie en una longitud y latitud: la base o la alternativa */
  const material = (lon: number, lat: number): Ramp => {
    const u = (lon / (2 * Math.PI)) * WRAP;
    const v = (lat / Math.PI + 0.5) * 5;
    const n = noise(u, v);
    switch (spec.kind) {
      case 'gas': {
        // Bandas por latitud, onduladas para que se note el giro
        const band = Math.floor((lat / Math.PI + 0.5) * 6 + (n - 0.5) * 1.1);
        return band % 2 === 0 ? spec.ramp : spec.alt;
      }
      case 'ocean':
        // Casquete de hielo en el polo de arriba; el de abajo queda en sombra y no se distinguiría
        if (lat < -1.12 - (n - 0.5) * 0.3) return ICE;
        return n > 0.52 ? spec.alt : spec.ramp;
      case 'moon':
        return n > 0.6 ? spec.alt : spec.ramp;
      default:
        return n > 0.55 ? spec.alt : spec.ramp;
    }
  };

  return (rot) => {
    ctx.clearRect(0, 0, size, size);
    for (let py = 0; py < size; py++) {
      for (let px = 0; px < size; px++) {
        const dx = px - ext;
        const dy = py - ext;
        const inDisc = dx * dx + dy * dy <= rr * rr;

        // El anillo: detrás del planeta por arriba, por delante por abajo
        if (ring) {
          const xr = dx * cosT + dy * sinT;
          const yr = -dx * sinT + dy * cosT;
          const rho = Math.hypot(xr, yr / SQUASH) / r;
          if (rho >= ring.inner && rho <= ring.outer && (yr > 0 || !inDisc)) {
            // Una división oscura a media anchura
            const mid = (rho - ring.inner) / (ring.outer - ring.inner);
            if (mid > 0.52 && mid < 0.64) continue;
            ctx.fillStyle = mid > 0.64 ? ring.dark : ring.light;
            ctx.fillRect(px, py, 1, 1);
            continue;
          }
        }
        if (!inDisc) continue;

        const nx = dx / rr;
        const ny = dy / rr;
        const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        const ramp = material(Math.atan2(nx, nz) + rot, Math.asin(Math.max(-1, Math.min(1, ny))));
        if (phase === undefined) {
          const lit = nx * LIGHT.x + ny * LIGHT.y + nz * LIGHT.z + (bayer(px, py) - 0.5) * 0.24;
          ctx.fillStyle = ramp[lit > 0.8 ? 0 : lit > 0.22 ? 1 : lit > -0.12 ? 2 : 3];
        } else {
          const lit = nx * sunX + nz * sunZ + (bayer(px, py) - 0.5) * 0.2;
          ctx.fillStyle = lit > 0.5 ? ramp[0] : lit > 0.1 ? ramp[1] : lit > -0.04 ? ramp[2] : NIGHT[ramp === spec.alt ? 1 : 0];
        }
        ctx.fillRect(px, py, 1, 1);
      }
    }
    return { canvas, ext };
  };
}
