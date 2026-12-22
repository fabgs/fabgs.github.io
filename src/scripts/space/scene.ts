/**
 * El espacio de los márgenes (solo en pantallas anchas, donde sobra sitio a
 * los lados de la columna). Todo es pixel art sobre una rejilla de varios
 * píxeles de pantalla por píxel del dibujo, y todo lo que se mueve lo hace
 * por física (src/scripts/space/flight.ts), no con animaciones grabadas:
 *
 * - Planetas de varios tamaños. Un par de ellos tienen compañero (una luna,
 *   un gemelo) y giran uno alrededor del otro por su gravedad; otro par, un
 *   satélite artificial en órbita. No están quietos: van por dos carriles que
 *   se cruzan, los grandes por el de fuera y los pequeños junto a la columna
 *   en sentido contrario, y cada uno hace además su propia curva. El que sale
 *   de la vista por un lado vuelve a entrar por el otro.
 * - Un cohete por margen va de planeta en planeta: lo monta un astronauta,
 *   despega, la gravedad de los planetas por los que pasa le curva el camino
 *   y aterriza con paracaídas. Si su planeta está a punto de salirse de la
 *   vista, se va a otro antes. Guiño a Lucentum, el cohete del club de
 *   cohetería de MultitecUA, que se recuperó así.
 * - Visitas, que no se quedan en el plano de los planetas: vienen del fondo,
 *   pasan por detrás o por delante y se ven más pequeñas cuanto más lejos
 *   están. Asteroides, un cometa, una nave de caza que llega frenando desde
 *   una velocidad enorme, se queda un momento y vuelve a saltar, una
 *   bandada de bichos que cruza en grupo esquivando los planetas, y un
 *   platillo con un gato alienígena que se para sobre el planeta azul y se
 *   lleva una vaca con su rayo. Si el platillo se asusta a medias, la vaca
 *   baja en paracaídas.
 * - En algunos vuelos el cohete suelta un CanSat al abrir el paracaídas, que
 *   baja con el suyo y se queda un rato emitiendo en el suelo.
 *
 * El fondo son varias capas que se desplazan solas a distinta velocidad,
 * como si todo el conjunto viajara, y también al hacer scroll: el cielo, las
 * estrellas, unos planetas lejanos y un gigante en penumbra.
 *
 * El cielo es el de verdad (src/scripts/space/sky.ts): las estrellas son
 * las del catálogo, puestas como están en ese momento sobre el visitante,
 * según su zona horaria (en el hemisferio norte, a la izquierda lo que queda
 * hacia el este; a la derecha, hacia el oeste; y arriba, la Polar); la Luna
 * del planeta azul tiene la fase de ese día, y en las noches de las grandes
 * lluvias de estrellas caen muchas más fugaces, desde su radiante. El botón
 * de la «i» abre un panel que lo cuenta (src/scripts/space/info.ts).
 *
 * El borde que toca la columna del medio no es liso: la página muerde el
 * espacio con dientes cuadrados, del color de la sección que haya a esa altura.
 *
 * Todo se dibuja sobre la misma rejilla, también lo que gira: el cohete, el
 * astronauta y la vaca tienen su dibujo girado de 15 en 15 grados (`rotate`).
 *
 * Cada visita es distinta: el cielo y el sitio exacto de los planetas cambian
 * en cada carga, las rutas del cohete se sortean y las visitas salen de un
 * sorteo con premios de distinta rareza (EVENTS): hay cosas que se ven casi
 * siempre y otras que le tocan a muy poca gente.
 *
 * Con el ratón: un clic rompe un asteroide, espanta al platillo, a las
 * naves o a la bandada, o manda el cohete al planeta pulsado; y al pasar por
 * encima del cohete salen sus datos: en vuelo, el tipo de ruta, la altura y
 * la velocidad; en tierra, la cuenta atrás. El botón del margen derecho
 * pausa la animación; con «reducir movimiento» empieza pausada. Con ?cohetes
 * en la URL todo pasa seguido, para verlo sin esperar, y con
 * ?cohetes=supernova (o el nombre de cualquier otro evento) solo pasa ese.
 */
import { currentTheme, onThemeChange, type Theme } from '../theme';
import {
  CHUTE_DRAG, DT, G0, SEAT, Planner, airDensity, gravityAt, newCraft, noseAngle, stepBodies, stepCraft, wrap,
  type Body, type Bounds, type Craft, type Plan, type Route,
} from './flight';
import { bayer, mulberry32 } from './noise';
import { layout, planetPainter, type PlanetBitmap, type PlanetSpec } from './planets';
import { fillInfo } from './info';
import { SkyMap, meteorShower, moonPhase, skyDate, skyPlace, skyStars, type Place } from './sky';
import {
  ASTEROIDS, ASTRONAUT, CAN, COW, CRITTER, EXHAUST, FIGHTER, FLAME, PARACHUTE, ROCK, ROCKET, ROSE_ROCK, SATELLITE,
  SMALL_CHUTE, UFO, bake, drawText, resize, rotate, textWidth, type Sprite,
} from './sprites';

/** Colores del fondo en cada modo: en claro es un anochecer; en oscuro, noche cerrada */
const SKY: Record<Theme, { bands: string[]; stars: [string, string, string]; giant: [string, string, string] }> = {
  dark: {
    bands: ['#05060d', '#070916', '#0a0c1f', '#0e0e29', '#131033'],
    stars: ['#3f466f', '#8f9bd6', '#fff4d6'],
    giant: ['#242c5a', '#191f46', '#111631'],
  },
  light: {
    bands: ['#14173a', '#191b46', '#1f1f52', '#27245e', '#2f296a'],
    stars: ['#666fa8', '#b4bef2', '#fff4d6'],
    giant: ['#353c7a', '#2b3169', '#23275a'],
  },
};

/**
 * Capas del fondo, de la más lejana a la más cercana: cuánto bajan solas, en
 * píxeles del dibujo por segundo, y cuánto se mueven con el scroll, en
 * píxeles del dibujo por píxel de pantalla. Cuanto más cerca, más deprisa.
 */
const DRIFT = { stars: [0.12, 0.3], distant: 0.75, giant: 1.1 };
const SCROLL = { sky: 0.004, stars: [0.006, 0.016], distant: 0.04, giant: 0.06 };
/** Color de las estrellas más brillantes según su temperatura: azulada, blanca (el del tema), amarilla y anaranjada */
const STAR_TINT = ['#cfe0ff', '', '#ffe9a8', '#ffb48a'];
/** Filas de más que se pintan por abajo en el cielo, para tener de dónde tirar al hacer scroll */
const SKY_EXTRA = 24;
/** La luz viene de arriba a la izquierda, como en los planetas */
const LIGHT = { x: -0.55, y: -0.6, z: 0.58 };
/** Perspectiva: algo que está FOCAL píxeles detrás del plano de los planetas se ve a mitad de tamaño */
const FOCAL = 260;

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const mod = (n: number, m: number) => ((n % m) + m) % m;
const smooth = (u: number) => {
  const c = Math.min(1, Math.max(0, u));
  return c * c * (3 - 2 * c);
};

/** Una copia de un dibujo teñida de un color, conservando algo de su sombreado */
function tinted(sprite: HTMLCanvasElement, color: string) {
  const out = document.createElement('canvas');
  out.width = sprite.width;
  out.height = sprite.height;
  const c = out.getContext('2d')!;
  c.drawImage(sprite, 0, 0);
  c.globalCompositeOperation = 'source-atop';
  c.globalAlpha = 0.7;
  c.fillStyle = color;
  c.fillRect(0, 0, out.width, out.height);
  return out;
}

const rocks = ASTEROIDS.map((rows) => bake(rows));
const sprites = {
  rocks,
  goldRocks: rocks.map((rock) => tinted(rock, '#ffc83c')),
  ufo: bake(UFO),
  rose: bake(ROSE_ROCK),
  fighter: [bake(FIGHTER), bake(FIGHTER, true)],
  satellite: bake(SATELLITE),
  critter: CRITTER.map((rows) => bake(rows)),
};

type Lang = 'es' | 'en' | 'de';
/** Los rótulos: los tipos de ruta, la altura y la velocidad del cohete, y lo que dice la vaca */
const WORDS: Record<Lang, Record<Route | 'alt' | 'vel' | 'moo', string>> = {
  es: { direct: 'DIRECTA', assist: 'ASISTENCIA', tour: 'GIRA', return: 'IDA Y VUELTA', hop: 'SALTO', alt: 'ALT', vel: 'VEL', moo: 'MUU' },
  en: { direct: 'DIRECT', assist: 'ASSIST', tour: 'TOUR', return: 'ROUND TRIP', hop: 'HOP', alt: 'ALT', vel: 'VEL', moo: 'MOO' },
  de: { direct: 'DIREKT', assist: 'SWING-BY', tour: 'TOUR', return: 'RUNDFLUG', hop: 'SPRUNG', alt: 'H', vel: 'V', moo: 'MUH' },
};

/** Una franja de la página con su color de fondo; `top` y `bottom`, en px desde el principio del documento */
export interface Band {
  top: number;
  bottom: number;
  color: string;
}

/** En cuántas posiciones puede estar girado un dibujo: de 15 en 15 grados */
const TURNS = 24;
const turned = new Map<string, HTMLCanvasElement>();

/**
 * El dibujo `key` girado al paso más cercano a `angle`. Los giros se dibujan
 * sobre la rejilla la primera vez que hacen falta y se guardan.
 */
function turn(key: string, rows: () => Sprite, angle: number) {
  const step = mod(Math.round((angle / TAU) * TURNS), TURNS);
  const id = `${key}/${step}`;
  let canvas = turned.get(id);
  if (!canvas) turned.set(id, (canvas = bake(rotate(rows(), (step / TURNS) * TAU))));
  return canvas;
}

/**
 * El cohete con lo que lleve: un paracaídas de `chuteW` × `chuteH` píxeles
 * (0 si no lo lleva) sobre el morro y una llama (-1 si no hay) bajo la
 * tobera, en un cuadro con el centro del cohete en el centro.
 */
function rocketRows(chuteW: number, chuteH: number, flame: number): Sprite {
  const size = 23;
  const grid = Array.from({ length: size }, () => Array<string>(size).fill('.'));
  const put = (rows: Sprite, left: number, top: number) =>
    rows.forEach((row, y) => [...row].forEach((color, x) => color !== '.' && (grid[top + y][left + x] = color)));
  put(ROCKET, 9, 7);
  if (chuteW > 0 && chuteH > 0) put(resize(PARACHUTE, chuteW, chuteH), (size - chuteW) / 2, 7 - chuteH);
  if (flame >= 0) put(FLAME[flame], 10, 16);
  return grid.map((row) => row.join(''));
}

/** Algo que cuelga de un paracaídas de `chuteW` × `chuteH` píxeles, en un cuadro con ese algo en el centro */
function hanging(load: Sprite, chute: Sprite, chuteW: number, chuteH: number): Sprite {
  const size = load[0].length + 10;
  const grid = Array.from({ length: size }, () => Array<string>(size).fill('.'));
  const put = (rows: Sprite, left: number, top: number) =>
    rows.forEach((row, y) => [...row].forEach((color, x) => color !== '.' && (grid[top + y][left + x] = color)));
  const top = Math.floor((size - load.length) / 2);
  put(load, 5, top);
  if (chuteW > 0 && chuteH > 0) put(resize(chute, chuteW, chuteH), Math.floor((size - chuteW) / 2), top - chuteH);
  return grid.map((row) => row.join(''));
}

/**
 * Lo que puede pasar en un margen, además de los asteroides y las estrellas
 * fugaces sueltas, que pasan siempre. Cada cierto tiempo se sortea uno, y el
 * número dice cuántas papeletas lleva: de lo que se ve en casi cualquier
 * visita a lo que solo le toca a unos pocos.
 */
const EVENTS = {
  // Frecuentes
  /** Un cometa que viene del fondo */
  comet: 22,
  /** Una lluvia de estrellas fugaces */
  shower: 18,
  // De vez en cuando
  /** El platillo del gato, que se lleva una vaca */
  ufo: 16,
  /** Una nave de caza que llega de un salto, se para y vuelve a saltar */
  fighter: 14,
  /** Un enjambre de asteroides */
  swarm: 10,
  /** Una bandada de bichos que cruza en grupo */
  flock: 10,
  // Raros
  /** Un asteroide de oro: al romperlo suelta chispas */
  gold: 5,
  /** Tres platillos cruzando en formación, muy lejos */
  convoy: 3,
  /** Una escuadrilla de tres naves de caza */
  squadron: 3,
  // Casi nunca
  /** Una estrella del fondo que estalla */
  supernova: 0.5,
  /** Un asteroide con una rosa, que pasa despacio a lo lejos: guiño a «El principito» */
  rose: 0.25,
};
type EventName = keyof typeof EVENTS;
const EVENT_NAMES = Object.keys(EVENTS) as EventName[];

/** Algo que flota en el espacio: z es la profundidad (0 = el plano de los planetas, positivo = más al fondo) */
interface Mover {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

/**
 * Aceleración para llevar algo hasta un punto y dejarlo parado allí con un
 * motor que no da más que `max`: va hacia el punto tan deprisa como le
 * permita frenar a tiempo. `tvx`, `tvy`: velocidad del punto, si se mueve.
 */
function steer(m: Mover, tx: number, ty: number, tz: number, tvx: number, tvy: number, max: number): [number, number, number] {
  const dx = tx - m.x;
  const dy = ty - m.y;
  const dz = tz - m.z;
  const d = Math.hypot(dx, dy, dz);
  const speed = d > 1e-6 ? Math.sqrt(1.2 * max * d) / d : 0;
  let ax = (tvx + dx * speed - m.vx) * 6;
  let ay = (tvy + dy * speed - m.vy) * 6;
  let az = (dz * speed - m.vz) * 6;
  const a = Math.hypot(ax, ay, az);
  if (a > max) {
    ax *= max / a;
    ay *= max / a;
    az *= max / a;
  }
  return [ax, ay, az];
}

const advance = (m: Mover, ax: number, ay: number, az: number, dt: number) => {
  m.vx += ax * dt;
  m.vy += ay * dt;
  m.vz += az * dt;
  m.x += m.vx * dt;
  m.y += m.vy * dt;
  m.z += m.vz * dt;
};

interface Planet {
  spec: PlanetSpec;
  body: Body;
  paint: (rot: number) => PlanetBitmap;
  bitmap: PlanetBitmap;
  rot: number;
  /** Giro con el que está pintado ahora */
  painted: number;
}

interface Star {
  x: number;
  y: number;
  /** Capa con la que se mueve: 0, las más tenues, que van más despacio; 1, las demás */
  layer: number;
  /** Tono: 0 tenue, 1 medio, 2 brillante */
  tone: number;
  /** Velocidad del parpadeo; 0 si no parpadea */
  twinkle: number;
  phase: number;
  /** Las brillantes sacan destellos en cruz al parpadear; las de primera magnitud lo llevan casi siempre */
  cross: boolean;
  big: boolean;
  /** Su color, si no es el blanco del tema */
  tint: string;
}

/** Un satélite en órbita: posición y velocidad respecto a su planeta */
interface Satellite extends Mover {
  planet: number;
}

interface Rock extends Mover {
  /** Índice en ASTEROIDS: 0-2 enteros, 3-4 trozos */
  kind: number;
  age: number;
  /** Los trozos desaparecen solos */
  life: number;
  /** De oro */
  gold?: boolean;
}

/** Una partícula de un píxel: escape, trozos, estela */
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  /** Colores por los que pasa hasta apagarse */
  colors: readonly string[];
  /** Si le afecta la gravedad (las marcas de la estela se quedan donde están) */
  heavy: boolean;
  /** Pasa muy lejos: se pinta detrás de los planetas */
  back?: boolean;
}

/** Estrella fugaz: pasa lejos, al fondo, y no le afecta nada */
interface Streak {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
}

interface Ufo extends Mover {
  /** Llega, se queda con el rayo encendido y se va */
  phase: 'in' | 'beam' | 'out';
  /** Segundos en la fase actual */
  t: number;
  beam: boolean;
  /** Cuándo se ha tragado la vaca, o -1 */
  tookAt: number;
  scared: boolean;
}

interface Fighter extends Mover {
  /** Llega frenando, aguanta la posición y vuelve a saltar */
  phase: 'in' | 'hold' | 'out';
  /** Pasos que lleva frenando; negativo mientras espera su turno para aparecer */
  n: number;
  /** Segundos parada */
  t: number;
  /** Dónde se queda, y cuánto rato */
  hx: number;
  hy: number;
  stay: number;
  /** Aceleración del salto (al llegar es el frenazo) */
  ax: number;
  ay: number;
  az: number;
  /** De dónde sale la estela, en píxeles del dibujo */
  fromX: number;
  fromY: number;
  /** Hacia qué lado mira */
  left: boolean;
}

interface Cow {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ang: number;
  w: number;
  /** De pie en su planeta */
  grounded: boolean;
  /** Segundos que lleva en el suelo sin que nadie tire de ella */
  idle: number;
  /** Paracaídas: si lo ha abierto y cuánto está hinchado, de 0 a 1 */
  open: boolean;
  chute: number;
  /** Hasta cuándo se ve lo que dice */
  mooUntil: number;
}

/** El CanSat que suelta el cohete */
interface Can {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ang: number;
  w: number;
  chute: number;
  /** Planeta en el que se ha posado (-1 mientras cae) y ángulo del sitio visto desde su centro */
  planet: number;
  theta: number;
  /** Segundos que lleva cayendo o posado */
  t: number;
}

/** Un bicho de la bandada */
interface Critter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Por dónde va del aleteo */
  flap: number;
}

interface Rocket {
  /** Planeta en el que está posado y ángulo del sitio visto desde su centro */
  planet: number;
  theta: number;
  /** Balanceo al posarse: cuánto está ladeado y a qué velocidad se endereza */
  tilt: number;
  tiltW: number;
  /** Lo que queda de paracaídas hinchado tras aterrizar */
  chute: number;
  phase: 'parked' | 'plan' | 'prep' | 'flight';
  planner: Planner | null;
  plan: Plan | null;
  /** Paso de la simulación en el que enciende el motor */
  launchStep: number;
  craft: Craft | null;
  /** Si en este vuelo lleva un CanSat */
  payload: boolean;
  /** Planeta al que se le ha pedido ir con un clic (o -1) y vuelos que lleva intentándolo */
  want: number;
  legs: number;
  /** Cuándo toca el siguiente despegue, en el reloj de la escena */
  nextAt: number;
  trailAt: number;
}

/** Pasos que dura el cálculo de la ruta y pasos que el astronauta pasa montando el cohete */
const PLAN_STEPS = 60;
const PREP_STEPS = 110;
/** Altura a la que se queda el platillo sobre el suelo del planeta */
const HOVER = 18;
/** La nave llega desde esta distancia y frena en estos pasos de la simulación */
const JUMP = 1500;
const JUMP_STEPS = 36;

class Side {
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  /** El dibujo a su resolución real; se amplía al lienzo visible sin suavizar */
  private readonly art = document.createElement('canvas');
  private readonly actx = this.art.getContext('2d')!;
  private readonly sky = document.createElement('canvas');
  /** Capas que dan la vuelta: al salir por abajo vuelven a entrar por arriba */
  private readonly distant = document.createElement('canvas');
  private readonly giant = document.createElement('canvas');
  /** Píxeles de pantalla por píxel del dibujo */
  private px = 4;
  private W = 0;
  private H = 0;
  private top = 0;
  private bounds: Bounds = { x0: 0, y0: 0, x1: 0, y1: 0 };
  private planets: Planet[] = [];
  private bodies: Body[] = [];
  private home = -1;
  private stars: Star[] = [];
  private map!: SkyMap;
  private satellites: Satellite[] = [];
  private rocks: Rock[] = [];
  private bits: Bit[] = [];
  private streaks: Streak[] = [];
  private comet: Mover | null = null;
  private ufo: Ufo | null = null;
  private fighters: Fighter[] = [];
  /** El asteroide de la rosa */
  private rose: Mover | null = null;
  /** Platillos que pasan de largo, muy lejos */
  private convoy: Mover[] = [];
  /** Lluvia de estrellas: hasta cuándo dura y, si no es una de las de verdad, hacia dónde caen */
  private shower: { until: number; angle: number; dir: number } | null = null;
  private cow: Cow | null = null;
  private can: Can | null = null;
  /** La bandada: los bichos, adónde van, cuánto llevan y lo que les queda de susto */
  private flock: Critter[] = [];
  private flockTo: [number, number] = [0, 0];
  private flockAge = 0;
  private flockPanic = 0;
  /** Dónde está el ratón sobre el margen, en píxeles del dibujo, y hasta cuándo se ven los datos del cohete */
  private pointer: [number, number] | null = null;
  private hudUntil = 0;
  /** La lluvia de estrellas que toca esta noche, si hay alguna */
  private readonly meteors: ReturnType<typeof meteorShower>;
  private readonly words: (typeof WORDS)[Lang];
  private ping: { planet: number; t: number } | null = null;
  private time = 0;
  private step = 0;
  private rockAt: number;
  private streakAt: number;
  /** Cuándo toca el siguiente sorteo de EVENTS, y el evento que está esperando su momento */
  private eventAt: number;
  private queued: EventName | null = null;
  /** Por dónde va el gigante del fondo al empezar */
  private giantAt = 0;
  /** El color de la página, para los dientes del borde */
  private paper = '#f3f1ec';
  /** Las secciones de la página que tienen otro fondo */
  private bands: Band[] = [];
  private rocket: Rocket;

  constructor(
    private readonly el: HTMLElement,
    private readonly name: 'left' | 'right',
    /** De aquí salen el cielo y el reparto de los planetas: cambia en cada visita */
    private readonly seed: number,
    /** Con ?cohetes: todo pasa seguido */
    private readonly preview: boolean,
    /** Con ?cohetes=nombre: solo pasa ese evento */
    private readonly forced: EventName | null,
    firstLaunch: number,
    /** El momento y el sitio de los que es el cielo */
    private readonly date: Date,
    private readonly place: Place,
  ) {
    this.canvas = el.querySelector('canvas')!;
    this.ctx = this.canvas.getContext('2d')!;
    this.meteors = meteorShower(date, place.lat);
    const lang = document.documentElement.lang.slice(0, 2);
    this.words = WORDS[lang === 'es' || lang === 'de' ? lang : 'en'];
    this.rockAt = preview ? 2 : rand(6, 14);
    this.streakAt = preview ? 1.5 : rand(5, 12);
    this.eventAt = preview ? rand(2, 4) : rand(6, 16);
    this.rocket = {
      planet: -1,
      theta: -Math.PI / 2,
      tilt: 0,
      tiltW: 0,
      chute: 0,
      phase: 'parked',
      planner: null,
      plan: null,
      launchStep: 0,
      craft: null,
      payload: false,
      want: -1,
      legs: 0,
      nextAt: firstLaunch,
      trailAt: 0,
    };

    this.canvas.addEventListener('pointermove', (e) => {
      this.pointer = this.toArt(e);
      this.canvas.style.cursor = this.hit(...this.pointer) ? 'pointer' : '';
    });
    this.canvas.addEventListener('pointerleave', () => (this.pointer = null));
    this.canvas.addEventListener('pointerdown', (e) => this.click(...this.toArt(e)));
  }

  private toArt(e: PointerEvent): [number, number] {
    const rect = this.canvas.getBoundingClientRect();
    return [(e.clientX - rect.left) / this.px, (e.clientY - rect.top) / this.px];
  }

  /** Hacia qué lado queda el borde de fuera de la página */
  private get outward() {
    return this.name === 'left' ? -1 : 1;
  }

  // ---------- perspectiva ----------

  /** Dónde se ve en el dibujo un punto del espacio, y a qué escala */
  private project(x: number, y: number, z: number): [number, number, number] {
    const s = FOCAL / Math.max(FOCAL * 0.4, FOCAL + z);
    const cx = this.W / 2;
    const cy = (this.top + this.H) / 2;
    return [cx + (x - cx) * s, cy + (y - cy) * s, s];
  }

  /** El punto del espacio que, a la profundidad z, se ve en (sx, sy) */
  private unproject(sx: number, sy: number, z: number): [number, number] {
    const s = FOCAL / (FOCAL + z);
    const cx = this.W / 2;
    const cy = (this.top + this.H) / 2;
    return [cx + (sx - cx) / s, cy + (sy - cy) / s];
  }

  /** ¿Se ha salido de la vista, con un margen? */
  private offscreen(sx: number, sy: number, margin: number) {
    return sx < -margin || sx > this.W + margin || sy < this.top - margin || sy > this.H + margin;
  }

  // ---------- montaje ----------

  /** Recalcula la escena para el tamaño actual del margen. `top`: alto de la cabecera, en px de pantalla */
  resize(top: number) {
    const rect = this.el.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) return;
    // En márgenes estrechos, píxeles algo más pequeños para que quepa todo
    this.px = rect.width < 260 ? 3 : 4;
    this.W = Math.ceil(rect.width / this.px);
    this.H = Math.ceil(rect.height / this.px);
    this.top = Math.ceil(top / this.px);
    const { W, H } = this;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.style.width = `${W * this.px}px`;
    this.canvas.style.height = `${H * this.px}px`;
    this.canvas.width = Math.round(W * this.px * dpr);
    this.canvas.height = Math.round(H * this.px * dpr);
    this.art.width = this.sky.width = this.distant.width = this.giant.width = W;
    this.art.height = H;
    this.sky.height = H + SKY_EXTRA;
    this.distant.height = Math.round(H * 1.6);
    this.giant.height = Math.round(H * (this.name === 'left' ? 2.5 : 2.9));
    this.bounds = { x0: 3, y0: this.top + 4, x1: W - 3, y1: H - 4 };

    // En el hemisferio sur la Luna se ve del revés: creciendo se ilumina por la izquierda
    const phase = this.place.lat < 0 ? 1 - moonPhase(this.date) : moonPhase(this.date);
    this.planets = layout(this.name, W, H, this.top, mulberry32(this.seed + 1)).map(({ spec, body }) => {
      const paint = planetPainter(spec, body.r, spec.moon ? phase : undefined);
      const rot = (spec.seed % 7) * 0.9;
      return { spec, body, paint, bitmap: paint(rot), rot, painted: rot };
    });
    this.bodies = this.planets.map((p) => p.body);
    this.home = this.planets.findIndex((p) => p.spec.home);

    // Satélites: órbita circular inclinada, casi de canto, con sitio para un cohete posado debajo
    this.satellites = [];
    /** ¿Cabe la órbita del satélite sin cruzarse con la del compañero? */
    const roomy = (b: Body) => {
      const mate = this.bodies[b.mate];
      return !mate || Math.hypot(mate.x - b.x, mate.y - b.y) - mate.r >= b.r + 13;
    };
    const taken = new Set<number>();
    this.planets.forEach(({ spec, body }, index) => {
      if (!spec.satellite) return;
      // Si la luna le pasa demasiado cerca, el satélite se lo queda otro planeta del margen
      let planet = index;
      if (!roomy(body)) planet = this.bodies.findIndex((b, i) => b.r >= 7 && roomy(b) && !this.planets[i].spec.satellite && !taken.has(i));
      if (planet < 0) return;
      taken.add(planet);
      this.orbit(planet, spec.seed * 0.7);
    });

    const random = mulberry32(this.seed);
    this.giantAt = random() * this.giant.height;

    // Estrellas: las de verdad, cada margen con su tira del cielo
    this.map = new SkyMap(this.place, this.date, this.name, W, H, this.top);
    this.stars = [];
    for (const star of skyStars()) {
      const at = this.map.locate(star.ra, star.dec);
      if (!at) continue;
      const [x, y] = at;
      if (x < 0 || x >= W || y < this.top || y >= Math.min(H, this.map.end)) continue;
      const tone = star.step <= 8 ? 2 : star.step <= 11 ? 1 : 0;
      const big = star.step <= 5;
      this.stars.push({
        x, y, tone, big,
        layer: tone ? 1 : 0,
        twinkle: big ? 1 + random() : tone && random() < 0.5 ? 0.8 + random() * 2 : 0,
        phase: random() * TAU,
        cross: tone === 2 && random() < 0.7,
        tint: tone === 2 ? STAR_TINT[star.color] : '',
      });
    }
    // En un margen muy alto el mapa se acaba antes que el dibujo: por debajo, unas pocas de relleno
    const { end } = this.map;
    for (let i = Math.round((W * Math.max(0, H - end)) / 130); i > 0; i--) {
      this.stars.push({ x: random() * W, y: end + random() * (H - end), tone: 0, big: false, layer: 0, twinkle: 0, phase: 0, cross: false, tint: '' });
    }

    // Lo que estaba en marcha no vale para el tamaño nuevo
    this.rocks = [];
    this.bits = [];
    this.streaks = [];
    this.comet = null;
    this.ufo = null;
    this.fighters = [];
    this.convoy = [];
    this.rose = null;
    this.shower = null;
    this.cow = null;
    this.can = null;
    this.flock = [];
    const r = this.rocket;
    const wasBusy = r.phase !== 'parked';
    Object.assign(r, { phase: 'parked', planner: null, plan: null, craft: null, tilt: 0, tiltW: 0, chute: 0 });
    if (wasBusy) r.nextAt = this.time + 2;
    if (r.planet < 0 || r.planet >= this.planets.length) r.planet = Math.floor(Math.random() * this.planets.length);
    this.paintBackground();
  }

  /** Pone un satélite en órbita de un planeta; `node`: por dónde cruza el plano del dibujo */
  private orbit(planet: number, node: number) {
    const r = this.bodies[planet].r;
    const d = r + 9;
    const speed = Math.sqrt((G0 * r * r) / d);
    const tilt = 1.25;
    this.satellites.push({
      planet,
      x: d * Math.cos(node),
      y: d * Math.sin(node),
      z: 0,
      vx: -speed * Math.sin(node) * Math.cos(tilt),
      vy: speed * Math.cos(node) * Math.cos(tilt),
      vz: speed * Math.sin(tilt),
    });
  }

  /** Lo que le queda a un planeta para que su centro salga de la vista por el final de su carril, en píxeles */
  private ahead(b: Body) {
    return b.lane && b.lane.dir < 0 ? b.y - this.top : this.H - b.y;
  }

  /** Pinta las capas fijas del fondo: el cielo, los planetas lejanos y el gigante */
  paintBackground() {
    const { W, H } = this;
    if (!W) return;
    const { bands, giant, stars } = SKY[currentTheme()];
    const random = mulberry32(this.seed + 2);
    this.paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || this.paper;

    // Cielo: bandas de color con tramado entre ellas
    const sky = this.sky.getContext('2d')!;
    for (let y = 0; y < this.sky.height; y++) {
      const f = (y / this.sky.height) * (bands.length - 1);
      const band = Math.floor(f);
      const mix = Math.min(1, Math.max(0, (f - band - 0.3) / 0.4));
      for (let x = 0; x < W; x++) {
        sky.fillStyle = bands[mix > bayer(x, y) ? band + 1 : band];
        sky.fillRect(x, y, 1, 1);
      }
    }

    /** Una esfera en penumbra: solo se le ve la parte iluminada */
    const sphere = (ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, stripes: number) => {
      for (let y = Math.floor(cy - R); y <= cy + R; y++) {
        for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(W - 1, cx + R); x++) {
          const nx = (x - cx) / R;
          const ny = (y - cy) / R;
          const d2 = nx * nx + ny * ny;
          if (d2 > 1) continue;
          const lit = nx * LIGHT.x + ny * LIGHT.y + Math.sqrt(1 - d2) * LIGHT.z + (bayer(x, y) - 0.5) * 0.22;
          if (lit < 0.02) continue;
          // Bandas anchas, como las de un gigante gaseoso
          const stripe = stripes ? Math.floor((ny * 0.5 + 0.5) * stripes) % 2 : 0;
          ctx.fillStyle = giant[Math.min(2, (lit > 0.6 ? 0 : lit > 0.28 ? 1 : 2) + stripe)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    };

    // Planetas lejanos, pequeños y apagados, y una galaxia
    const distant = this.distant.getContext('2d')!;
    const period = this.distant.height;
    distant.clearRect(0, 0, W, period);
    for (let i = 0; i < 3; i++) {
      const R = 2.4 + random() * 2.6;
      sphere(distant, 6 + random() * (W - 12), ((i + 0.2 + random() * 0.6) / 3) * period, R, 0);
    }
    const gx = W * (0.25 + random() * 0.5);
    const gy = period * (0.1 + random() * 0.8);
    for (let i = 0; i < 46; i++) {
      // Una elipse de puntos, más densa hacia el centro y ladeada
      const a = random() * TAU;
      const d = random() * random() * 8;
      const u = Math.cos(a) * d;
      const v = Math.sin(a) * d * 0.38;
      distant.fillStyle = stars[d < 1.6 ? 1 : 0];
      distant.fillRect(Math.round(gx + u * 0.88 - v * 0.47), Math.round(gy + u * 0.47 + v * 0.88), 1, 1);
    }

    // El gigante: en un margen pasa entero; en el otro, asomando por el borde de fuera
    const far = this.giant.getContext('2d')!;
    far.clearRect(0, 0, W, this.giant.height);
    const R = Math.min(Math.round(W * 0.95), 140);
    sphere(far, this.name === 'left' ? W * 0.35 : W + R * 0.45, this.giant.height / 2, R, 11);
  }

  // ---------- ratón ----------

  /** Qué hay bajo un punto que responda al clic */
  private hit(x: number, y: number): { ufo: true } | { fighter: true } | { flock: true } | { rock: Rock } | { planet: number } | null {
    // Solo lo que está más o menos a mano: lo que pasa muy al fondo no se alcanza
    const near = (m: Mover, w: number, h: number) => {
      const [sx, sy, s] = this.project(m.x, m.y, m.z);
      return Math.abs(x - sx) < w * s + 1.5 && Math.abs(y - sy) < h * s + 1.5;
    };
    if (this.ufo && this.ufo.phase !== 'out' && near(this.ufo, 9, 6)) return { ufo: true };
    if (this.fighters.some((f) => f.phase === 'hold' && near(f, 5, 4))) return { fighter: true };
    const rock = this.rocks.find((r) => r.kind < 3 && near(r, 3, 3));
    if (rock) return { rock };
    if (this.flock.some((f) => Math.hypot(x - f.x, y - f.y) < 6)) return { flock: true };
    const planet = this.bodies.findIndex((b) => Math.hypot(x - b.x, y - b.y) < b.r + 2);
    return planet >= 0 ? { planet } : null;
  }

  private click(x: number, y: number) {
    const target = this.hit(x, y);
    if (!target) return;
    if ('ufo' in target) {
      // El platillo se asusta, suelta lo que lleve y se va a toda prisa
      Object.assign(this.ufo!, { phase: 'out', t: 0, scared: true, beam: false });
    } else if ('fighter' in target) {
      // Las naves saltan ya, una detrás de otra
      this.fighters.forEach((f, k) => (f.stay = Math.min(f.stay, f.t + k * 0.12)));
    } else if ('rock' in target) {
      this.shatter(target.rock);
    } else if ('flock' in target) {
      // Un susto: cada uno sale disparado para un lado, y luego se vuelven a juntar
      this.flockPanic = 1.2;
      for (const f of this.flock) {
        const d = Math.hypot(f.x - x, f.y - y) || 1;
        if (d > 30) continue;
        const kick = rand(20, 34);
        f.vx += ((f.x - x) / d) * kick + rand(-8, 8);
        f.vy += ((f.y - y) / d) * kick + rand(-8, 8);
      }
    } else {
      // Un clic en un planeta manda allí el cohete; en el suyo, lo hace despegar ya
      this.ping = { planet: target.planet, t: 0 };
      const r = this.rocket;
      r.want = target.planet === r.planet ? -1 : target.planet;
      r.legs = 0;
      if (r.phase === 'parked') r.nextAt = this.time;
    }
  }

  // ---------- partículas ----------

  private burst(x: number, y: number, vx: number, vy: number, colors: readonly string[], count: number) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU);
      const speed = rand(3, 12);
      this.bits.push({
        x, y, colors,
        vx: vx + Math.cos(a) * speed,
        vy: vy + Math.sin(a) * speed,
        age: 0,
        life: rand(0.5, 1.1),
        heavy: true,
      });
    }
  }

  /** Un destello en cruz, donde algo aparece o desaparece de golpe */
  private flash(x: number, y: number) {
    const colors = ['#f2fbff', '#bfe3ff', '#7fb2e8', '#4b6aa8'];
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) {
      this.bits.push({ x: x + dx, y: y + dy, vx: 0, vy: 0, age: 0, life: Math.abs(dx) + Math.abs(dy) > 1 ? 0.18 : 0.4, colors, heavy: false });
    }
  }

  /** Rompe un asteroide en trozos, que siguen con su inercia y un empujón */
  private shatter(rock: Rock) {
    this.rocks = this.rocks.filter((r) => r !== rock);
    const [sx, sy] = this.project(rock.x, rock.y, rock.z);
    if (rock.gold) {
      // El de oro no deja trozos: se deshace en chispas
      this.flash(sx, sy);
      this.burst(sx, sy, rock.vx, rock.vy, ['#ffffff', '#fff4d6', '#ffd24a', '#e0963a', '#8a5a2c'], 22);
      return;
    }
    this.burst(sx, sy, rock.vx, rock.vy, ROCK, 5);
    for (let i = 0; i < (rock.kind === 0 ? 3 : 2); i++) {
      this.rocks.push({
        ...rock,
        vx: rock.vx + rand(-7, 7),
        vy: rock.vy + rand(-7, 7),
        vz: rock.vz + rand(-7, 7),
        kind: 3 + Math.floor(Math.random() * 2),
        age: 0,
        life: rand(5, 9),
      });
    }
  }

  /** Planeta que toca un punto, o undefined */
  private touching(x: number, y: number, z = 0, margin = 0) {
    return this.bodies.find((b) => Math.hypot(x - b.x, y - b.y, z) < b.r + margin);
  }

  /** Un sitio despejado, lejos de los planetas, donde pueda pararse una nave */
  private clearSpot(): [number, number] {
    const { W, H, top } = this;
    let spot: [number, number] = [W / 2, (top + H) / 2];
    for (let i = 0; i < 20; i++) {
      spot = [rand(8, W - 8), rand(top + 10, H - 10)];
      if (this.bodies.every((b) => Math.hypot(spot[0] - b.x, spot[1] - b.y) > b.r + 16)) break;
    }
    return spot;
  }

  // ---------- un paso de la simulación ----------

  update(dt: number) {
    if (!this.W) return;
    this.time += dt;
    this.step++;
    const { W, H, top } = this;

    // Planetas: los que tienen compañero giran por su gravedad
    stepBodies(this.bodies);
    for (const p of this.planets) {
      p.rot += (dt * TAU) / p.spec.spin;
      // Solo se repinta cuando el giro ya mueve la textura un píxel
      if (Math.abs(p.rot - p.painted) * p.body.r >= 0.9) {
        p.bitmap = p.paint(p.rot);
        p.painted = p.rot;
      }
    }
    if (this.ping && (this.ping.t += dt) > 0.7) this.ping = null;

    // Satélites: solo les atrae su planeta
    for (const s of this.satellites) {
      const r = this.bodies[s.planet].r;
      const d = Math.hypot(s.x, s.y, s.z);
      const k = (-G0 * r * r) / (d * d * d);
      advance(s, s.x * k, s.y * k, s.z * k, dt);
    }

    // Asteroides: entran por arriba o por abajo, a cualquier profundidad, y la gravedad los desvía
    if (this.time >= this.rockAt) {
      this.rockAt = this.time + (this.preview ? rand(3, 5) : rand(9, 20));
      if (this.rocks.filter((r) => r.kind < 3).length < 2) {
        const z = rand(-50, 240);
        const [x, y] = this.unproject(rand(4, W - 4), Math.random() < 0.5 ? top - 5 : H + 5, z);
        const aim = Math.atan2(rand(top + 12, H - 12) - y, rand(W * 0.2, W * 0.8) - x);
        const speed = rand(6, 10);
        this.rocks.push({ x, y, z, vx: Math.cos(aim) * speed, vy: Math.sin(aim) * speed, vz: rand(-9, 9), kind: Math.floor(Math.random() * 3), age: 0, life: 0 });
      }
    }
    for (const rock of [...this.rocks]) {
      advance(rock, ...gravityAt(this.bodies, rock.x, rock.y, rock.z), dt);
      rock.age += dt;
      const [sx, sy] = this.project(rock.x, rock.y, rock.z);
      const ground = this.touching(rock.x, rock.y, rock.z, 1);
      // Recién llegado puede estar aún lejos del borde
      const gone = this.offscreen(sx, sy, rock.age < 6 ? 40 : 9) || rock.z > 420 || rock.z < -120;
      if (ground) this.burst(rock.x, rock.y, ground.vx, ground.vy, ROCK, rock.kind < 3 ? 4 : 1);
      if (ground || gone || (rock.life > 0 && rock.age > rock.life)) this.rocks = this.rocks.filter((r) => r !== rock);
    }

    for (const bit of this.bits) {
      if (bit.heavy) {
        const [ax, ay] = gravityAt(this.bodies, bit.x, bit.y);
        bit.vx += ax * dt;
        bit.vy += ay * dt;
        if (this.touching(bit.x, bit.y)) bit.age = bit.life;
      }
      bit.x += bit.vx * dt;
      bit.y += bit.vy * dt;
      bit.age += dt;
    }
    this.bits = this.bits.filter((b) => b.age < b.life);

    // Estrellas fugaces: de una en una o, en una lluvia, muchas seguidas y todas hacia el mismo lado
    if (this.shower && this.time > this.shower.until) this.shower = null;
    if (this.time >= this.streakAt) {
      const shower = this.shower;
      // En las noches de lluvia de verdad, también las sueltas caen más a menudo
      const often = 1 - 0.5 * (this.meteors?.strength ?? 0);
      this.streakAt = this.time + (shower ? rand(0.1, 0.4) : this.preview ? rand(2, 4) : rand(8, 20) * often);
      const x = rand(4, W - 4);
      const speed = rand(70, 110);
      const life = rand(0.45, 0.8);
      const real = this.meteors;
      if (real && (shower || Math.random() < 0.5 * real.strength)) {
        // De la lluvia de verdad: se aleja del radiante, más despacio cuanto más cerca de él sale
        const y = rand(top, H * 0.9);
        const [dx, dy] = this.map.away(x, y, real.ra, real.dec);
        const pace = speed * Math.max(1, 0.3 / Math.max(0.001, Math.hypot(dx, dy)));
        this.streaks.push({ x, y, vx: dx * pace, vy: dy * pace, age: 0, life });
      } else {
        const a = shower ? shower.angle + rand(-0.06, 0.06) : rand(0.35, 0.9);
        const dir = shower ? shower.dir : Math.random() < 0.5 ? -1 : 1;
        this.streaks.push({ x, y: rand(top, H * 0.6), vx: dir * Math.cos(a) * speed, vy: Math.sin(a) * speed, age: 0, life });
      }
    }
    for (const s of this.streaks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.age += dt;
    }
    this.streaks = this.streaks.filter((s) => s.age < s.life);

    // Los platillos lejanos pasan de largo
    for (const m of this.convoy) advance(m, ...gravityAt(this.bodies, m.x, m.y, m.z), dt);
    this.convoy = this.convoy.filter((m) => !this.offscreen(...(this.project(m.x, m.y, m.z).slice(0, 2) as [number, number]), 30));

    // El asteroide de la rosa: tan lejos que los planetas apenas lo desvían
    const rose = this.rose;
    if (rose) {
      advance(rose, ...gravityAt(this.bodies, rose.x, rose.y, rose.z), dt);
      const [sx, sy] = this.project(rose.x, rose.y, rose.z);
      if (this.offscreen(sx, sy, 16)) this.rose = null;
    }

    // El sorteo. Si lo que ha tocado no puede salir ahora, se vuelve a sortear enseguida;
    // el platillo, en cambio, espera a que la luna deje libre el sitio
    if (this.time >= this.eventAt) {
      const name = this.queued ?? this.pickEvent();
      const started = this.startEvent(name);
      this.queued = !started && name === 'ufo' && this.ufoFits() ? name : null;
      this.eventAt = this.time + (this.queued ? 1 : !started ? 2 : this.preview ? rand(3, 6) : rand(12, 30));
    }

    this.updateComet(dt);
    this.updateFighters(dt);
    this.updateFlock(dt);
    this.updateUfo(dt);
    this.updateCow(dt);
    this.updateRocket();
    this.updateCan(dt);

    // Con el ratón encima del cohete, salen sus datos, y se quedan un momento
    if (this.pointer) {
      const { x, y } = this.pose();
      if (Math.hypot(this.pointer[0] - x, this.pointer[1] - y) < 9) this.hudUntil = this.time + 4;
    }
  }

  /** ¿Hay un planeta con vacas, sin platillo ya encima y con sitio bajo la cabecera? */
  private ufoFits() {
    if (this.ufo || this.home < 0) return false;
    const home = this.bodies[this.home];
    // Entero a la vista, con sitio encima para el platillo, y que le quede un rato así
    const above = home.y - home.r - HOVER - 8 - this.top;
    const below = this.H - home.y - home.r;
    return above >= 0 && below > 0 && this.ahead(home) > home.r + 50 + (home.lane && home.lane.dir < 0 ? HOVER + 8 : 0);
  }

  private pickEvent(): EventName {
    if (this.forced) return this.forced;
    // En la vista previa todos salen igual de a menudo
    if (this.preview) return EVENT_NAMES[Math.floor(Math.random() * EVENT_NAMES.length)];
    // La noche del máximo de una lluvia de estrellas de verdad, la lluvia lleva seis veces más papeletas
    const tickets = (name: EventName) => EVENTS[name] * (name === 'shower' ? 1 + 5 * (this.meteors?.strength ?? 0) : 1);
    let pick = Math.random() * EVENT_NAMES.reduce((sum, name) => sum + tickets(name), 0);
    return EVENT_NAMES.find((name) => (pick -= tickets(name)) < 0) ?? 'comet';
  }

  /** Pone en marcha un evento. Devuelve false si ahora mismo no puede ser */
  private startEvent(name: EventName): boolean {
    const { W, H, top } = this;
    switch (name) {
      case 'comet': {
        if (this.comet) return false;
        // Viene del fondo, cruza el margen acercándose y pasa de largo
        const z = rand(450, 650);
        const [x, y] = this.unproject(W / 2 + this.outward * rand(0.1, 0.4) * W, rand(top + 6, top + (H - top) * 0.3), z);
        const a = rand(0.9, 1.3);
        const speed = rand(22, 30);
        this.comet = { x, y, z, vx: -this.outward * Math.cos(a) * speed, vy: Math.sin(a) * speed, vz: -rand(60, 85) };
        return true;
      }
      case 'shower':
        if (this.shower) return false;
        this.shower = { until: this.time + rand(5, 9), angle: rand(0.6, 1.2), dir: Math.random() < 0.5 ? -1 : 1 };
        this.streakAt = this.time;
        return true;
      case 'ufo': {
        // Solo si la luna no va a cruzarse por encima mientras esté
        if (!this.ufoFits() || this.moonOverhead()) return false;
        const z = 700;
        const [x, y] = this.unproject(W * rand(0.3, 0.7), top + rand(8, 30), z);
        this.ufo = { x, y, z, vx: 0, vy: 0, vz: 0, phase: 'in', t: 0, beam: false, tookAt: -1, scared: false };
        return true;
      }
      case 'fighter':
      case 'squadron':
        if (this.fighters.length) return false;
        this.jumpIn(name === 'squadron' ? 3 : 1);
        return true;
      case 'swarm': {
        // Entran juntos por el mismo sitio y con el mismo rumbo, a distintas profundidades
        const below = Math.random() < 0.5;
        const sx = rand(W * 0.25, W * 0.75);
        const z0 = rand(20, 150);
        const aimX = rand(W * 0.2, W * 0.8);
        const aimY = rand(top + 12, H - 12);
        const speed = rand(8, 12);
        for (let k = 0; k < 7; k++) {
          const z = z0 + rand(-45, 45);
          const [x, y] = this.unproject(sx + rand(-14, 14), below ? H + 5 + rand(0, 24) : top - 5 - rand(0, 24), z);
          const aim = Math.atan2(aimY - y, aimX - x) + rand(-0.07, 0.07);
          this.rocks.push({ x, y, z, vx: Math.cos(aim) * speed, vy: Math.sin(aim) * speed, vz: rand(-3, 3), kind: Math.floor(Math.random() * 3), age: 0, life: 0 });
        }
        return true;
      }
      case 'flock': {
        if (this.flock.length) return false;
        // Entran juntos por arriba o por abajo y cruzan el margen hasta salir por el otro lado
        const down = Math.random() < 0.5 ? 1 : -1;
        const x = rand(W * 0.25, W * 0.75);
        this.flockTo = [rand(W * 0.2, W * 0.8), down > 0 ? H + 40 : top - 40];
        this.flockAge = 0;
        this.flockPanic = 0;
        for (let k = 8 + Math.floor(Math.random() * 4); k > 0; k--) {
          this.flock.push({
            x: x + rand(-9, 9),
            y: (down > 0 ? top - 6 : H + 6) - down * rand(0, 22),
            vx: rand(-3, 3),
            vy: down * rand(10, 14),
            flap: rand(0, TAU),
          });
        }
        return true;
      }
      case 'gold': {
        if (this.rocks.some((r) => r.gold)) return false;
        // Pasa despacio y cerca, para que dé tiempo a pulsarlo
        const z = rand(-20, 40);
        const below = Math.random() < 0.5;
        const [x, y] = this.unproject(rand(W * 0.2, W * 0.8), below ? H + 5 : top - 5, z);
        const aim = Math.atan2(rand(top + 20, H - 20) - y, rand(W * 0.3, W * 0.7) - x);
        this.rocks.push({ x, y, z, vx: Math.cos(aim) * 6, vy: Math.sin(aim) * 6, vz: 0, kind: 0, age: 0, life: 0, gold: true });
        return true;
      }
      case 'convoy': {
        if (this.convoy.length) return false;
        // En cuña, de arriba abajo o al revés, y en diagonal
        const z = rand(380, 520);
        const down = Math.random() < 0.5 ? 1 : -1;
        const across = Math.random() < 0.5 ? 1 : -1;
        const [x, y] = this.unproject(W / 2 - across * W * 0.3, down > 0 ? top - 8 : H + 8, z);
        for (const [back, wing] of [[0, 0], [1, -1], [1, 1]]) {
          this.convoy.push({ x: x + wing * 22 - across * back * 6, y: y - down * back * 26, z: z + back * 20, vx: across * 14, vy: down * 60, vz: 0 });
        }
        return true;
      }
      case 'rose': {
        if (this.rose) return false;
        // Cruza el margen de arriba abajo o al revés, sin prisa
        const z = 400;
        const down = Math.random() < 0.5 ? 1 : -1;
        const [x, y] = this.unproject(rand(W * 0.25, W * 0.75), down > 0 ? top - 8 : H + 8, z);
        this.rose = { x, y, z, vx: rand(-3, 3), vy: down * rand(12, 16), vz: 0 };
        return true;
      }
      case 'supernova': {
        const [x, y] = this.clearSpot();
        const hot = ['#ffffff', '#fff4d6', '#ffd28a', '#ff8a3c', '#c4482a', '#7a2f5e', '#3f2a5e'];
        // El destello: una cruz que se encoge
        for (let k = -7; k <= 7; k++) {
          const life = 1.1 - Math.abs(k) * 0.13;
          this.bits.push({ x: x + k, y, vx: 0, vy: 0, age: 0, life, colors: hot.slice(0, 4), heavy: false, back: true });
          this.bits.push({ x, y: y + k, vx: 0, vy: 0, age: 0, life, colors: hot.slice(0, 4), heavy: false, back: true });
        }
        // La cáscara que sale despedida, y material más lento por dentro
        for (let i = 0; i < 64; i++) {
          const shell = i < 44;
          const a = shell ? (i / 44) * TAU + rand(-0.05, 0.05) : rand(0, TAU);
          const speed = shell ? rand(4.4, 5.4) : rand(0.8, 3);
          this.bits.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, age: 0, life: shell ? rand(5.5, 7.5) : rand(3, 5.5), colors: hot, heavy: false, back: true });
        }
        return true;
      }
    }
  }

  /** El cometa: la gravedad le tuerce el camino */
  private updateComet(dt: number) {
    const c = this.comet;
    if (!c) return;
    advance(c, ...gravityAt(this.bodies, c.x, c.y, c.z), dt);
    const [sx, sy] = this.project(c.x, c.y, c.z);
    const ground = this.touching(c.x, c.y, c.z);
    if (ground) this.burst(c.x, c.y, ground.vx, ground.vy, ['#f2fbff', '#bfe3ff', '#7fb2e8', '#4b6aa8'], 8);
    if (ground || this.offscreen(sx, sy, 24) || c.z < -140) this.comet = null;
  }

  /**
   * Llegan naves de caza desde muy lejos, al fondo, frenando con todo lo que
   * dan sus motores, y se paran en un sitio despejado. Si son varias, en cuña
   * y una detrás de otra.
   */
  private jumpIn(count: number) {
    const [cx, cy] = this.clearSpot();
    // Vienen de un punto lejano, hacia un lado y algo por encima
    const side = Math.random() < 0.5 ? -1 : 1;
    const ox = side * rand(120, 320);
    const oy = -rand(60, 320);
    const stay = rand(3, 5) + (count > 1 ? 1 : 0);
    for (let k = 0; k < count; k++) {
      // La primera delante; las demás detrás de ella, una a cada lado
      const hx = cx + (k ? side * 9 : 0);
      const hy = cy + (k ? (k % 2 ? -6 : 6) : 0);
      const x = hx + ox;
      const y = hy + oy;
      const d = Math.hypot(ox, oy, JUMP);
      // Velocidad inicial y frenazo constante para acabar parada justo en su sitio tras JUMP_STEPS pasos
      const speed = (2 * d) / ((JUMP_STEPS - 1) * DT);
      const brake = -speed / (JUMP_STEPS * DT);
      const ux = -ox / d;
      const uy = -oy / d;
      const uz = -JUMP / d;
      const [fromX, fromY] = this.project(x, y, JUMP);
      this.fighters.push({
        x, y, z: JUMP, vx: ux * speed, vy: uy * speed, vz: uz * speed,
        phase: 'in', n: -k * 9, t: 0, hx, hy, stay: stay + k * 0.15,
        ax: ux * brake, ay: uy * brake, az: uz * brake,
        fromX, fromY, left: side > 0,
      });
    }
  }

  /** Las naves de caza: frenan, aguantan la posición unos segundos y vuelven a saltar */
  private updateFighters(dt: number) {
    for (const f of this.fighters) this.updateFighter(f, dt);
    this.fighters = this.fighters.filter((f) => f.z <= JUMP);
  }

  private updateFighter(f: Fighter, dt: number) {
    if (f.phase === 'in') {
      if (f.n++ < 0) return;
      advance(f, f.ax, f.ay, f.az, dt);
      if (f.n >= JUMP_STEPS) {
        Object.assign(f, { phase: 'hold', t: 0 });
        this.flash(...(this.project(f.x, f.y, f.z).slice(0, 2) as [number, number]));
      }
    } else if (f.phase === 'hold') {
      f.t += dt;
      // Parada: los motores de maniobra la llevan a su sitio y compensan la gravedad
      const [gx, gy, gz] = gravityAt(this.bodies, f.x, f.y, f.z);
      const [ax, ay, az] = steer(f, f.hx, f.hy, 0, 0, 0, 60);
      advance(f, ax + gx, ay + gy, az + gz, dt);
      if (f.t >= f.stay) {
        // Salta hacia el fondo, por donde mira
        const ux = (f.left ? -1 : 1) * rand(0.1, 0.3);
        const uy = -rand(0.05, 0.25);
        const push = (2 * JUMP) / (JUMP_STEPS * DT) ** 2 / Math.hypot(ux, uy, 1);
        const [fromX, fromY] = this.project(f.x, f.y, f.z);
        Object.assign(f, { phase: 'out', t: 0, ax: ux * push, ay: uy * push, az: push, fromX, fromY });
      }
    } else {
      advance(f, f.ax, f.ay, f.az, dt);
      if (f.z > JUMP) this.flash(...(this.project(f.x, f.y, f.z).slice(0, 2) as [number, number]));
    }
  }

  /**
   * La bandada: nadie la dirige. Cada bicho solo mira a los que tiene cerca:
   * se aparta de los que se le echan encima, se arrima al grupo y ajusta su
   * rumbo al de los demás. Además tira hacia donde van todos y esquiva los
   * planetas y el cohete. De esas pocas fuerzas sale el vuelo en grupo.
   */
  private updateFlock(dt: number) {
    const flock = this.flock;
    if (!flock.length) return;
    this.flockAge += dt;
    this.flockPanic = Math.max(0, this.flockPanic - dt);
    const craft = this.rocket.craft;
    const push: [number, number][] = [];
    for (const a of flock) {
      let ax = 0;
      let ay = 0;
      let near = 0;
      let cx = 0;
      let cy = 0;
      let vx = 0;
      let vy = 0;
      for (const b of flock) {
        if (b === a) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d < 22) {
          near++;
          cx += b.x;
          cy += b.y;
          vx += b.vx;
          vy += b.vy;
        }
        // Separación: no se pisan
        if (d < 5) {
          ax -= (dx / d) * (5 - d) * 14;
          ay -= (dy / d) * (5 - d) * 14;
        }
      }
      if (near) {
        // Cohesión, hacia el centro de los vecinos, y alineación, con su velocidad media
        ax += (cx / near - a.x) * 0.9 + (vx / near - a.vx) * 1.6;
        ay += (cy / near - a.y) * 0.9 + (vy / near - a.vy) * 1.6;
      }
      // El rumbo de todos
      const gx = this.flockTo[0] - a.x;
      const gy = this.flockTo[1] - a.y;
      const g = Math.hypot(gx, gy) || 1;
      ax += (gx / g) * 9;
      ay += (gy / g) * 9;
      // Esquivan lo que tienen delante: los planetas, el cohete en vuelo y los bordes del margen
      const avoid = (x: number, y: number, keep: number, force: number) => {
        const dx = a.x - x;
        const dy = a.y - y;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d >= keep) return;
        ax += (dx / d) * (keep - d) * force;
        ay += (dy / d) * (keep - d) * force;
      };
      for (const p of this.bodies) avoid(p.x, p.y, p.r + 12, 9);
      if (craft && !craft.onPad) avoid(craft.x, craft.y, 11, 12);
      if (a.x < 5) ax += (5 - a.x) * 20;
      if (a.x > this.W - 5) ax -= (a.x - this.W + 5) * 20;
      push.push([ax, ay]);
    }
    // Vuelan siempre entre una velocidad mínima y una máxima, que sube con el susto
    const fastest = 17 + 26 * (this.flockPanic / 1.2);
    flock.forEach((f, i) => {
      f.vx += push[i][0] * dt;
      f.vy += push[i][1] * dt;
      const speed = Math.hypot(f.vx, f.vy) || 0.01;
      const limit = Math.min(fastest, Math.max(8, speed)) / speed;
      f.vx *= limit;
      f.vy *= limit;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.flap += dt * 14;
    });
    // Los que ya han salido por donde iban no vuelven
    if (this.flockAge > 4) this.flock = flock.filter((f) => !this.offscreen(f.x, f.y, 16));
    if (this.flockAge > 70) this.flock = [];
  }

  /** ¿Va a pasar la luna por encima del planeta de las vacas en los próximos segundos? Ahí se pone el platillo */
  private moonOverhead() {
    const home = this.bodies[this.home];
    const moon = this.bodies[home.mate];
    if (!moon) return false;
    const x = moon.x - home.x;
    const y = moon.y - home.y;
    const turn = (x * (moon.vy - home.vy) - y * (moon.vx - home.vx)) / (x * x + y * y);
    const now = Math.atan2(y, x);
    // El platillo tarda un par de segundos en llegar y se va antes de diez
    for (let t = 2; t <= 10; t += 0.5) {
      if (Math.abs(wrap(now + turn * t + Math.PI / 2)) < 0.75) return true;
    }
    return false;
  }

  /** El platillo viene del fondo con su propio motor, se queda sobre el planeta de las vacas y se vuelve por donde vino */
  private updateUfo(dt: number) {
    if (this.home < 0) return;
    const home = this.bodies[this.home];
    const hoverY = home.y - home.r - HOVER;
    const u = this.ufo;
    if (!u) return;

    u.t += dt;
    if (u.phase === 'out') {
      // Se aleja hacia el fondo, cada vez más deprisa
      const push = u.scared ? 520 : 150;
      advance(u, this.outward * push * 0.25, -push * 0.35, push, dt);
      if (u.z > 900) this.ufo = null;
      return;
    }

    // Si el planeta se le va de la vista, por abajo o por arriba, lo deja
    if (home.y + home.r > this.H - 6 || hoverY - 6 < this.top) {
      Object.assign(u, { phase: 'out', t: 0, beam: false });
      return;
    }

    // Sobre el planeta, con un pequeño vaivén
    const tx = home.x + Math.sin(this.time * 1.3) * 1.2;
    const ty = hoverY + Math.sin(this.time * 2.6) * 0.8;
    advance(u, ...steer(u, tx, ty, 0, home.vx, home.vy, 170), dt);
    const settled = Math.hypot(tx - u.x, ty - u.y, u.z) < 2 && Math.hypot(u.vx - home.vx, u.vy - home.vy, u.vz) < 4;
    if (u.phase === 'in' && (settled || u.t > 12)) Object.assign(u, { phase: 'beam', t: 0 });
    if (u.phase === 'beam') {
      const was = u.beam;
      u.beam = u.t > 0.4;
      // Al encender el rayo, una vaca que pastaba justo debajo
      if (u.beam && !was && !this.cow) {
        this.cow = { x: home.x, y: home.y - home.r - 2, vx: home.vx, vy: home.vy, ang: 0, w: 0, grounded: true, idle: 0, open: false, chute: 0, mooUntil: 0 };
      }
      if (u.t > 9 || (u.tookAt >= 0 && u.t > u.tookAt + 0.7)) Object.assign(u, { phase: 'out', t: 0, beam: false });
    }
  }

  /**
   * La vaca: le tira la gravedad de su planeta y, si está dentro del rayo, el
   * rayo tira más. Si el platillo la suelta en el aire, abre un paracaídas y
   * baja colgada de él, balanceándose
   */
  private updateCow(dt: number) {
    const cow = this.cow;
    if (!cow) return;
    const home = this.bodies[this.home];
    const u = this.ufo;
    const pulled = !!u?.beam && Math.abs(cow.x - u.x) < 5 && cow.y > u.y;

    if (cow.grounded) {
      cow.x = home.x;
      cow.y = home.y - home.r - 2;
      cow.vx = home.vx;
      cow.vy = home.vy;
      cow.chute = Math.max(0, cow.chute - dt / 0.4);
      cow.idle = pulled ? 0 : cow.idle + dt;
      // Sin platillo a la vista, vuelve a lo suyo
      if (cow.idle > 1.5) this.cow = null;
      if (!pulled) return;
      cow.grounded = false;
      cow.w = 2.2;
    }

    let [ax, ay] = gravityAt(this.bodies, cow.x, cow.y);
    // Respecto a su planeta: dónde está y cómo se mueve
    const px = cow.x - home.x;
    const py = cow.y - home.y;
    const rvx = cow.vx - home.vx;
    const rvy = cow.vy - home.vy;
    if (pulled && u) {
      // El rayo tira hacia el platillo, centra y frena un poco
      ax += 5 * (u.x - cow.x) - 1.5 * (cow.vx - u.vx);
      ay += -2.3 * G0 - 1.5 * (cow.vy - u.vy);
    } else if (!cow.open) {
      Object.assign(cow, { open: true, mooUntil: this.time + 1.6 });
    }
    if (cow.open) {
      cow.chute = Math.min(1, cow.chute + dt / 0.25);
      // El paracaídas frena con el cuadrado de la velocidad, como el del cohete, donde haya aire, y la endereza como a un péndulo
      const k = CHUTE_DRAG * airDensity(home, Math.hypot(px, py), 2) * cow.chute * Math.hypot(rvx, rvy);
      ax -= k * rvx;
      ay -= k * rvy;
      cow.w += (-30 * wrap(cow.ang - noseAngle(Math.atan2(py, px))) - 2.5 * cow.w) * dt;
    }
    cow.vx += ax * dt;
    cow.vy += ay * dt;
    cow.x += cow.vx * dt;
    cow.y += cow.vy * dt;
    cow.ang += cow.w * dt;

    if (pulled && u && cow.y <= u.y + 8) {
      // Dentro
      this.burst(cow.x, cow.y, u.vx, u.vy, ['#d6ffc9', '#9dff8a', '#3f9a3a'], 4);
      u.tookAt = u.t;
      this.cow = null;
    } else if (!pulled && Math.hypot(cow.x - home.x, cow.y - home.y) < home.r + 2) {
      // Si el platillo la suelta, cae de vuelta a su planeta. Mientras el rayo
      // tira de ella no cuenta: al despegar aún roza el suelo, y con el planeta
      // bajando volvía a quedarse posada en cada paso
      Object.assign(cow, { grounded: true, open: false, ang: 0, w: 0, idle: 0 });
    } else if (cow.y > this.H + 10 || cow.x < -10 || cow.x > this.W + 10) {
      this.cow = null;
    }
  }

  /**
   * El CanSat: una lata que cae. Solo le afectan la gravedad y el aire del
   * planeta al que llegue, que hincha su paracaídas y lo frena. Una vez en
   * el suelo, emite un rato y se apaga
   */
  private updateCan(dt: number) {
    const can = this.can;
    if (!can) return;
    can.t += dt;
    if (can.planet >= 0) {
      can.chute = Math.max(0, can.chute - dt / 0.5);
      if (can.t > 25) this.can = null;
      return;
    }
    let [ax, ay] = gravityAt(this.bodies, can.x, can.y);
    // El aire más denso de los que atraviesa
    let air = 0;
    let body: Body | null = null;
    for (const b of this.bodies) {
      const density = airDensity(b, Math.hypot(can.x - b.x, can.y - b.y), 2);
      if (density > air) {
        air = density;
        body = b;
      }
    }
    can.chute = Math.min(1, Math.max(0, can.chute + (air > 0 ? dt : -dt) / 0.2));
    if (body) {
      // Pesa poco para el paracaídas que lleva: cae más despacio que el cohete
      const rvx = can.vx - body.vx;
      const rvy = can.vy - body.vy;
      const k = 0.6 * air * can.chute * Math.hypot(rvx, rvy);
      ax -= k * rvx;
      ay -= k * rvy;
      can.w += (-30 * wrap(can.ang - noseAngle(Math.atan2(can.y - body.y, can.x - body.x))) - 2.5 * can.w) * dt;
    }
    can.vx += ax * dt;
    can.vy += ay * dt;
    can.x += can.vx * dt;
    can.y += can.vy * dt;
    can.ang += can.w * dt;

    const planet = this.bodies.findIndex((b) => Math.hypot(can.x - b.x, can.y - b.y) < b.r + 2);
    if (planet >= 0) {
      const b = this.bodies[planet];
      Object.assign(can, { planet, theta: Math.atan2(can.y - b.y, can.x - b.x), t: 0 });
    } else if (this.offscreen(can.x, can.y, 12) || can.t > 40) {
      this.can = null;
    }
  }

  /** Dónde está el cohete y cuánto está girado */
  private pose(): { x: number; y: number; a: number } {
    const r = this.rocket;
    if (r.craft && !r.craft.onPad) return { x: r.craft.x, y: r.craft.y, a: r.craft.ang };
    // Posado: va con su planeta, que se dibuja en píxeles enteros, y se balancea sobre la cola
    const b = this.bodies[r.planet];
    const a = noseAngle(r.theta) + r.tilt;
    return {
      x: Math.round(b.x) + b.r * Math.cos(r.theta) + SEAT * Math.sin(a),
      y: Math.round(b.y) + b.r * Math.sin(r.theta) - SEAT * Math.cos(a),
      a,
    };
  }

  private updateRocket() {
    const r = this.rocket;
    if (!r.craft) {
      // En el suelo: se endereza como un tentetieso y el paracaídas se deshincha
      r.tiltW += (-90 * r.tilt - 9 * r.tiltW) * DT;
      r.tilt += r.tiltW * DT;
      r.chute = Math.max(0, r.chute - DT / 0.4);
    }

    switch (r.phase) {
      case 'parked': {
        // Su planeta está a punto de salirse de la vista: mejor irse ya a otro
        if (this.ahead(this.bodies[r.planet]) < 45 && r.nextAt - this.time > 3) r.nextAt = this.time;
        if (this.time < r.nextAt) break;
        // Fuera de la vista no hay nada que hacer hasta que el planeta vuelva a entrar
        const here = this.pose().y;
        if (here < this.bounds.y0 || here > this.bounds.y1) {
          r.nextAt = this.time + 1;
          break;
        }
        // La ruta se calcula para como estarán los planetas en el momento de encender
        const future = this.bodies.map((b) => ({ ...b }));
        for (let i = 0; i < PLAN_STEPS + PREP_STEPS; i++) stepBodies(future);
        r.planner = new Planner(future, r.planet, r.theta, this.bounds, r.want);
        r.launchStep = this.step + PLAN_STEPS + PREP_STEPS;
        r.phase = 'plan';
        break;
      }
      case 'plan': {
        // El cálculo se reparte entre los pasos que quedan
        const left = r.launchStep - PREP_STEPS - this.step;
        const planner = r.planner!;
        planner.work(Math.ceil(planner.pending / Math.max(1, left)));
        if (left > 0) break;
        r.plan = planner.best;
        r.planner = null;
        if (r.plan) r.phase = 'prep';
        // Desde aquí y ahora no hay ruta: lo intenta un poco más tarde
        else Object.assign(r, { phase: 'parked', nextAt: this.time + 3 });
        break;
      }
      case 'prep':
        if (this.step < r.launchStep) break;
        r.craft = newCraft(this.bodies, r.planet, r.theta, r.plan!.program);
        // De vez en cuando lleva un CanSat
        Object.assign(r, { phase: 'flight', tilt: 0, tiltW: 0, trailAt: 0, payload: !this.can && Math.random() < (this.preview ? 0.8 : 0.35) });
        break;
      case 'flight': {
        const c = r.craft!;
        stepCraft(c, this.bodies);

        if (c.landed >= 0) {
          const hop = c.landed === r.planet;
          Object.assign(r, {
            planet: c.landed,
            theta: c.landAngle,
            tilt: wrap(c.ang - noseAngle(c.landAngle)),
            tiltW: c.w,
            chute: c.chute,
            phase: 'parked',
            craft: null,
            plan: null,
          });
          if (r.want === r.planet) r.want = -1;
          if (r.want >= 0 && r.legs < 3) {
            // Aún no ha llegado adonde se le pidió: sigue viaje enseguida
            r.legs++;
            r.nextAt = this.time + 1.5;
          } else {
            r.want = -1;
            r.nextAt = this.time + (hop ? 1.5 : this.preview ? rand(2, 4) : rand(8, 20));
          }
          break;
        }
        const lost = c.x < -30 || c.x > this.W + 30 || c.y < -30 || c.y > this.H + 30 || c.i * DT > 40;
        if (c.crashed || lost) {
          // No debería pasar, porque el vuelo ya se ha simulado; por si acaso, otro cohete
          this.burst(c.x, c.y, c.vx, c.vy, EXHAUST, 10);
          Object.assign(r, { phase: 'parked', craft: null, plan: null, want: -1, nextAt: this.time + 6 });
          break;
        }

        const goal = this.bodies[r.plan!.to];
        const gx = c.x - goal.x;
        const gy = c.y - goal.y;
        const far = Math.hypot(gx, gy);
        const closing = gx * (c.vx - goal.vx) + gy * (c.vy - goal.vy) < 0;
        if (r.payload && c.throttle === 0 && closing && airDensity(goal, far - 12) > 0) {
          // Llegando a su planeta, poco antes de entrar en el aire, suelta el CanSat con un
          // empujón de lado: lo justo para que cada uno baje por su sitio. Va en contra de
          // lo que el cohete ya se mueve de lado, y así la lata cae más a plomo que él
          r.payload = false;
          const ux = gx / far;
          const uy = gy / far;
          const sideways = -uy * (c.vx - goal.vx) + ux * (c.vy - goal.vy);
          const kick = (sideways > 0 ? -1 : 1) * 0.6 * Math.sqrt((G0 * goal.r * goal.r) / far);
          this.can = {
            x: c.x, y: c.y,
            vx: c.vx - uy * kick,
            vy: c.vy + ux * kick,
            ang: c.ang, w: Math.sign(kick) * 2, chute: 0, planet: -1, theta: 0, t: 0,
          };
        }

        // Fuego saliendo de la tobera
        if (c.throttle > 0 && this.step % 2 === 0) {
          const dx = Math.sin(c.ang);
          const dy = -Math.cos(c.ang);
          this.bits.push({
            x: c.x - dx * 5 + rand(-0.6, 0.6),
            y: c.y - dy * 5 + rand(-0.6, 0.6),
            vx: c.vx - dx * 14 * c.throttle + rand(-4, 4),
            vy: c.vy - dy * 14 * c.throttle + rand(-4, 4),
            age: 0,
            life: rand(0.3, 0.55),
            colors: EXHAUST,
            heavy: true,
          });
        }
        // Estela punteada, que se apaga sola: deja ver la curva del vuelo
        if (!c.onPad && c.i * DT >= r.trailAt) {
          r.trailAt = c.i * DT + 0.16;
          this.bits.push({ x: c.x, y: c.y, vx: 0, vy: 0, age: 0, life: 3.2, colors: ['#fff4d6', '#9aa6e0', '#9aa6e0', '#4b5282'], heavy: false });
        }
        break;
      }
    }
  }

  // ---------- dibujo ----------

  setBands(bands: Band[]) {
    this.bands = bands;
  }

  /** `scroll`: el que mueve el fondo (se congela en pausa). `page`: por dónde va la página de verdad */
  draw(scroll: number, page: number) {
    const { W, H } = this;
    if (!W) return;
    const c = this.actx;
    c.imageSmoothingEnabled = false;
    const tones = SKY[currentTheme()].stars;
    const frame = Math.floor(this.time * 8);

    // Fondo, de lejos a cerca: cielo, estrellas, planetas lejanos y el gigante
    c.drawImage(this.sky, 0, -Math.min(SKY_EXTRA, Math.round(scroll * SCROLL.sky)));
    // Estas capas dan la vuelta: lo que sale por abajo vuelve a entrar por arriba
    const loop = (layer: HTMLCanvasElement, at: number) => {
      const y = Math.round(mod(at, layer.height));
      c.drawImage(layer, 0, y - layer.height);
      c.drawImage(layer, 0, y);
    };
    for (const s of this.stars) {
      const x = Math.floor(s.x);
      const y = Math.floor(mod(s.y + this.time * DRIFT.stars[s.layer] - scroll * SCROLL.stars[s.layer], H));
      let tone = s.tone;
      if (s.twinkle) {
        const wave = Math.sin(this.time * s.twinkle + s.phase);
        if (wave < -0.35) tone = Math.max(0, tone - 1);
        // El destello en cruz: a las de primera magnitud solo se les apaga un momento
        if (s.big ? wave > -0.6 : s.cross && wave > 0.55) {
          c.fillStyle = tones[1];
          c.fillRect(x - 1, y, 3, 1);
          c.fillRect(x, y - 1, 1, 3);
        }
      }
      c.fillStyle = (tone === s.tone && s.tint) || tones[tone];
      c.fillRect(x, y, 1, 1);
    }
    for (const s of this.streaks) {
      const speed = Math.hypot(s.vx, s.vy);
      for (let k = 0; k < 7; k++) {
        c.fillStyle = tones[k < 2 ? 2 : k < 4 ? 1 : 0];
        c.fillRect(Math.round(s.x - (s.vx / speed) * k * 1.3), Math.round(s.y - (s.vy / speed) * k * 1.3), 1, 1);
      }
    }

    const drawBits = (back: boolean) => {
      for (const bit of this.bits) {
        if (!!bit.back !== back) continue;
        c.fillStyle = bit.colors[Math.min(bit.colors.length - 1, Math.floor((bit.age / bit.life) * bit.colors.length))];
        c.fillRect(Math.round(bit.x), Math.round(bit.y), 1, 1);
      }
    };
    // Lo que pasa entre las estrellas (una supernova) queda detrás de los planetas lejanos y del gigante
    drawBits(true);
    loop(this.distant, this.time * DRIFT.distant - scroll * SCROLL.distant);
    loop(this.giant, this.giantAt + this.time * DRIFT.giant - scroll * SCROLL.giant);

    // Lo que flota a cualquier profundidad: lo del fondo se pinta antes que los planetas; lo de delante, después
    const floating: { z: number; draw: () => void }[] = [];
    const stamp = (sprite: HTMLCanvasElement, m: Mover) => {
      const [sx, sy, s] = this.project(m.x, m.y, m.z);
      const w = Math.max(1, Math.round(sprite.width * s));
      const h = Math.max(1, Math.round(sprite.height * s));
      // Lo lejano, además de más pequeño, se ve más apagado
      c.globalAlpha = Math.min(1, 0.4 + 0.6 * s);
      c.drawImage(sprite, Math.round(sx - w / 2), Math.round(sy - h / 2), w, h);
      c.globalAlpha = 1;
    };
    for (const rock of this.rocks) {
      // Los trozos parpadean antes de desaparecer
      if (rock.life > 0 && rock.age > rock.life - 1.2 && frame & 1) continue;
      floating.push({
        z: rock.z,
        draw: () => {
          stamp((rock.gold ? sprites.goldRocks : sprites.rocks)[rock.kind], rock);
          // El de oro brilla
          if (rock.gold && frame % 5 < 2) {
            const [sx, sy] = this.project(rock.x, rock.y, rock.z);
            c.fillStyle = '#ffffff';
            c.fillRect(Math.round(sx) - 2 + (frame % 3), Math.round(sy) - 2 + (frame % 4), 1, 1);
          }
        },
      });
    }
    const comet = this.comet;
    if (comet) floating.push({ z: comet.z, draw: () => this.drawComet(c, comet, frame) });
    for (const fighter of this.fighters) {
      if (fighter.n >= 0) floating.push({ z: fighter.z, draw: () => this.drawFighter(c, fighter, stamp) });
    }
    const rose = this.rose;
    if (rose) {
      // Es grande y está lejos: se dibuja tal cual, sin encoger, para que la rosa se distinga
      const [sx, sy] = this.project(rose.x, rose.y, rose.z);
      floating.push({ z: rose.z, draw: () => c.drawImage(sprites.rose, Math.round(sx) - 4, Math.round(sy) - 6) });
    }
    for (const saucer of this.convoy) floating.push({ z: saucer.z, draw: () => stamp(sprites.ufo, saucer) });
    const u = this.ufo;
    if (u) {
      floating.push({
        z: u.z,
        draw: () => {
          if (u.beam) this.drawBeam(c, u, frame);
          stamp(sprites.ufo, u);
        },
      });
    }
    floating.sort((a, b) => b.z - a.z);
    for (const f of floating) if (f.z > 0.5) f.draw();

    this.planets.forEach((p, index) => {
      const x = Math.round(p.body.x);
      const y = Math.round(p.body.y);
      // Los satélites pasan por detrás del planeta en media órbita y por delante en la otra media
      const orbiting = (front: boolean) => {
        for (const s of this.satellites) {
          if (s.planet === index && s.z < 0 === front) c.drawImage(sprites.satellite, Math.round(x + s.x) - 3, Math.round(y + s.y) - 1);
        }
      };
      orbiting(false);
      c.drawImage(p.bitmap.canvas, x - p.bitmap.ext, y - p.bitmap.ext);
      orbiting(true);

      // Marca del planeta pulsado: cuatro esquinas que parpadean
      if (this.ping?.planet === index && frame & 1) {
        const e = p.body.r + 3;
        c.fillStyle = '#fff4d6';
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          c.fillRect(x + sx * e - (sx > 0 ? 1 : 0), y + sy * e, 2, 1);
          c.fillRect(x + sx * e, y + sy * e - (sy > 0 ? 1 : 0), 1, 2);
        }
      }
    });

    drawBits(false);
    for (const f of floating) if (f.z <= 0.5) f.draw();
    for (const f of this.flock) {
      c.drawImage(sprites.critter[Math.floor(f.flap / Math.PI) % 2], Math.round(f.x) - 1, Math.round(f.y) - 1);
    }
    this.drawActors(c, frame);
    // Si la lluvia de estrellas es una de las de verdad, su nombre
    if (this.shower && this.meteors) {
      const name = this.meteors.name[document.documentElement.lang.slice(0, 2) as Lang] ?? this.meteors.name.en;
      const width = textWidth(name);
      if (width <= W - 8) drawText(c, name, Math.round((W - width) / 2), this.top + 6, tones[1]);
    }
    this.drawEdge(c, page);

    // El dibujo, ampliado al lienzo visible sin suavizar
    const out = this.ctx;
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.imageSmoothingEnabled = false;
    out.drawImage(this.art, 0, 0, this.canvas.width, this.canvas.height);
  }

  /** El cometa: la cabeza y una cola que apunta hacia atrás; de lejos es un punto y de cerca, grande */
  private drawComet(c: CanvasRenderingContext2D, comet: Mover, frame: number) {
    const [sx, sy, s] = this.project(comet.x, comet.y, comet.z);
    // Hacia dónde se mueve en el dibujo: de ahí sale la dirección de la cola
    const [nx, ny] = this.project(comet.x + comet.vx * 0.1, comet.y + comet.vy * 0.1, comet.z + comet.vz * 0.1);
    const speed = Math.hypot(nx - sx, ny - sy) || 1;
    const head = s < 0.55 ? 1 : s < 1.25 ? 2 : 3;
    const tail = ['#bfe3ff', '#bfe3ff', '#7fb2e8', '#7fb2e8', '#4b6aa8', '#4b6aa8', '#354a80', '#2a3866'];
    tail.forEach((color, k) => {
      if (k > 4 && (k + frame) & 1) return;
      const size = k < 3 ? head : Math.max(1, head - 1);
      const back = (k + 2) * 1.2 * Math.max(0.5, s);
      c.fillStyle = color;
      c.fillRect(Math.round(sx - ((nx - sx) / speed) * back), Math.round(sy - ((ny - sy) / speed) * back), size, size);
    });
    c.fillStyle = '#f2fbff';
    c.fillRect(Math.round(sx), Math.round(sy), head, head);
  }

  /** La nave y, mientras va lanzada, la estela de luz que deja desde donde saltó */
  private drawFighter(c: CanvasRenderingContext2D, f: Fighter, stamp: (sprite: HTMLCanvasElement, m: Mover) => void) {
    const [sx, sy] = this.project(f.x, f.y, f.z);
    const speed = Math.hypot(f.vx, f.vy, f.vz);
    if (f.phase !== 'hold' && speed > 250) {
      // Cuanto más deprisa, más larga; se dibuja desde la nave hacia el punto de partida
      const dx = f.fromX - sx;
      const dy = f.fromY - sy;
      const far = Math.hypot(dx, dy);
      const length = Math.min(far, speed * 0.03);
      for (let k = 0; k < length; k++) {
        c.fillStyle = k < length * 0.3 ? '#f2fbff' : k < length * 0.65 ? '#bfe3ff' : '#4b6aa8';
        c.fillRect(Math.round(sx + (dx / far) * k), Math.round(sy + (dy / far) * k), 1, 1);
      }
    }
    stamp(sprites.fighter[f.left ? 1 : 0], f);
  }

  /** El rayo del platillo: un cono de luz verde tramado, que titila, hasta el suelo del planeta */
  private drawBeam(c: CanvasRenderingContext2D, u: Ufo, frame: number) {
    const home = this.bodies[this.home];
    const x = Math.round(u.x);
    const y = Math.round(u.y);
    const ground = Math.round(home.y) - y - 6;
    for (let row = 0; row < Math.min(18, ground + 2); row++) {
      const half = Math.round(2 + row * 0.4);
      for (let dx = -half; dx <= half; dx++) {
        if ((dx + row + frame) & 1) continue;
        if (Math.hypot(x + dx - home.x, y + 6 + row - home.y) < home.r) continue;
        c.fillStyle = Math.abs(dx) < half * 0.45 ? '#d6ffc9' : '#8dff7a';
        c.fillRect(x + dx, y + 6 + row, 1, 1);
      }
    }
  }

  /**
   * El borde que toca la columna del medio: la página muerde el espacio con
   * dientes cuadrados, perfilados, del color que tenga la página a esa altura.
   */
  private drawEdge(c: CanvasRenderingContext2D, page: number) {
    const { W, H, top, px } = this;
    // k: columna contando desde el borde que toca la página
    const dot = (k: number, y: number, color: string) => {
      c.fillStyle = color;
      c.fillRect(this.name === 'left' ? W - 1 - k : k, y, 1, 1);
    };
    const outline = '#05060d';
    for (let y = top; y < H; y++) {
      if (y % 4 >= 2) {
        dot(0, y, outline);
        continue;
      }
      const at = (y + 0.5) * px + page;
      let color = this.paper;
      for (const band of this.bands) if (at >= band.top && at < band.bottom) color = band.color;
      dot(0, y, color);
      dot(1, y, color);
      dot(2, y, outline);
    }
  }

  /**
   * El cohete, el astronauta y la vaca van encima de todo, sobre la misma
   * rejilla que lo demás: se mueven de píxel en píxel y giran a saltos, con
   * su dibujo girado para cada posición.
   */
  private drawActors(c: CanvasRenderingContext2D, frame: number) {
    const r = this.rocket;
    const craft = r.craft;
    const put = (sprite: HTMLCanvasElement, x: number, y: number) =>
      c.drawImage(sprite, Math.round(x - sprite.width / 2), Math.round(y - sprite.height / 2));

    const cow = this.cow;
    if (cow) {
      // Con el paracaídas, tan abierto como esté hinchado; en el suelo se va aplastando
      const full = 0.3 + 0.7 * cow.chute;
      const chuteW = cow.chute > 0 ? 2 * Math.round((9 * full - 1) / 2) + 1 : 0;
      const chuteH = cow.chute > 0 ? Math.round(5 * (cow.grounded ? cow.chute : full)) : 0;
      if (chuteW && chuteH) put(turn(`cow${chuteW}x${chuteH}`, () => hanging(COW, PARACHUTE, chuteW, chuteH), cow.ang), cow.x, cow.y);
      else put(turn('cow', () => COW, cow.ang), cow.x, cow.y);
      if (this.time < cow.mooUntil) {
        const moo = this.words.moo;
        const x = Math.round(cow.x - textWidth(moo) / 2);
        drawText(c, moo, Math.min(this.W - 4 - textWidth(moo), Math.max(4, x)), Math.round(cow.y) - 17, '#fff4d6');
      }
    }

    const can = this.can;
    if (can) {
      // Posado va con su planeta, que se dibuja en píxeles enteros
      const b = this.bodies[can.planet];
      const a = b ? noseAngle(can.theta) : can.ang;
      const cx = b ? Math.round(b.x) + (b.r + 2) * Math.cos(can.theta) : can.x;
      const cy = b ? Math.round(b.y) + (b.r + 2) * Math.sin(can.theta) : can.y;
      const chuteH = Math.round(4 * can.chute);
      put(turn(`can${chuteH}`, () => hanging(CAN, SMALL_CHUTE, 5, chuteH), a), cx, cy);
      // La baliza: una luz que parpadea, más deprisa cuando se le acaba la pila
      if (b && (can.t > 21 ? frame & 1 : frame % 4 < 2)) {
        c.fillStyle = '#9dff8a';
        c.fillRect(Math.round(cx + Math.sin(a) * 3 - 0.5), Math.round(cy - Math.cos(a) * 3 - 0.5), 1, 1);
      }
    }

    // El astronauta: monta el cohete, se aparta a pasitos y lo ve despegar
    const sinceLaunch = craft ? craft.i * DT : -1;
    if (r.phase === 'prep' || (craft && sinceLaunch < 1.6)) {
      const b = this.bodies[craft ? craft.from : r.planet];
      const toGo = (r.launchStep - this.step) * DT;
      const steps = craft ? 3 : Math.floor(smooth(1 - toGo / 0.5) * 3);
      const theta = (craft ? craft.theta : r.theta) - (6.5 + steps) / (b.r + 2.5);
      const pose = !craft && toGo > 0.5 ? Math.floor(this.time / 0.24) % 2 : 0;
      put(
        turn(`astronaut${pose}`, () => ASTRONAUT[pose], noseAngle(theta)),
        Math.round(b.x) + (b.r + 2.5) * Math.cos(theta),
        Math.round(b.y) + (b.r + 2.5) * Math.sin(theta),
      );
    }

    // La llama crece con la potencia del motor
    const flame = craft && craft.throttle > 0 ? (craft.throttle < 0.6 ? 1 : frame % 2) : -1;
    // El paracaídas, tan abierto como esté hinchado; en el suelo se va aplastando
    const open = craft ? craft.chute : r.chute;
    const full = 0.3 + 0.7 * open;
    const chuteW = open > 0 ? 2 * Math.round((9 * full - 1) / 2) + 1 : 0;
    const chuteH = open > 0 ? Math.round(5 * (craft ? full : open)) : 0;
    const { x, y, a } = this.pose();
    put(turn(`rocket${chuteW}x${chuteH}f${flame}`, () => rocketRows(chuteW, chuteH, flame), a), x, y);
    if (this.time < this.hudUntil) this.drawHud(c, x, y);
  }

  /**
   * Los datos del cohete, en un recuadro a su lado. En vuelo: el tipo de
   * ruta, y la altura y la velocidad respecto al planeta que más tira de él,
   * en píxeles del dibujo y píxeles por segundo. En tierra: la cuenta atrás
   */
  private drawHud(c: CanvasRenderingContext2D, x: number, y: number) {
    const r = this.rocket;
    const craft = r.craft;
    const lines: string[] = [];
    if (craft && !craft.onPad) {
      let main = this.bodies[0];
      let pull = 0;
      for (const b of this.bodies) {
        const g = (b.r * b.r) / ((b.x - craft.x) ** 2 + (b.y - craft.y) ** 2);
        if (g > pull) {
          pull = g;
          main = b;
        }
      }
      const height = Math.hypot(craft.x - main.x, craft.y - main.y) - main.r - SEAT;
      lines.push(this.words[r.plan?.route ?? 'direct']);
      lines.push(`${this.words.alt} ${Math.max(0, Math.round(height))}`);
      lines.push(`${this.words.vel} ${Math.round(Math.hypot(craft.vx - main.vx, craft.vy - main.vy))}`);
    } else {
      // Lo que falta para encender: lo que le quede de espera más el cálculo de la ruta y los preparativos
      const steps = r.phase === 'parked' ? Math.max(0, r.nextAt - this.time) / DT + PLAN_STEPS + PREP_STEPS : r.launchStep - this.step;
      lines.push(`T-${String(Math.max(0, Math.ceil(steps * DT))).padStart(2, '0')}`);
    }
    const w = Math.max(...lines.map(textWidth)) + 4;
    const h = lines.length * 6 + 3;
    // Del lado del cohete que da al centro del margen, sin salirse del dibujo
    const bx = Math.min(this.W - 4 - w, Math.max(4, Math.round(x < this.W / 2 ? x + 8 : x - 8 - w)));
    const by = Math.min(this.H - 2 - h, Math.max(this.top + 2, Math.round(y - h / 2)));
    c.globalAlpha = 0.85;
    c.fillStyle = '#05060d';
    c.fillRect(bx, by, w, h);
    c.globalAlpha = 1;
    lines.forEach((line, i) => drawText(c, line, bx + 2, by + 2 + i * 6, i === 0 && lines.length > 1 ? '#ff8a6a' : '#fff4d6'));
  }
}

/** Monta los dos márgenes y lleva el reloj de la animación */
export function startSpace() {
  const root = document.querySelector<HTMLElement>('.space');
  const button = root?.querySelector<HTMLButtonElement>('.space-toggle');
  if (!root || !button) return;

  const param = new URLSearchParams(location.search).get('cohetes');
  const preview = param !== null;
  const forced = EVENT_NAMES.find((name) => name === param) ?? null;
  const seed = Math.floor(Math.random() * 1e9);
  const place = skyPlace();
  const date = skyDate(place);
  fillInfo(root, date, place);
  const wide = matchMedia('(min-width: 100rem)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // El primer despegue sale pronto en un margen, para que se vea, y algo más tarde en el otro
  const first = Math.random() < 0.5 ? 0 : 1;
  const sides = [...root.querySelectorAll<HTMLElement>('.side')].map(
    (el, i) =>
      new Side(
        el,
        el.classList.contains('left') ? 'left' : 'right',
        seed + i * 1000,
        preview,
        forced,
        preview ? 1 + i * 2 : i === first ? rand(3, 6) : rand(10, 16),
        date,
        place,
      ),
  );

  // En desarrollo, la escena queda a mano en la consola para las pruebas
  if (import.meta.env.DEV) Object.assign(window, { __space: sides });

  // Pausa: la elección se recuerda; sin ella, manda «reducir movimiento»
  let saved: string | null = null;
  try {
    saved = localStorage.getItem('space');
  } catch {}
  let paused = saved ? saved === 'paused' : reduced.matches;
  let scroll = window.scrollY;
  let page = window.scrollY;
  let redraw = 0;
  let last = 0;
  let pending = 0;
  let frame = 0;

  const drawAll = () => sides.forEach((s) => s.draw(scroll, page));

  /**
   * Apunta qué trozos de la columna tienen un fondo distinto del de la página
   * (las secciones alternas), para que los dientes del borde lo sigan.
   */
  const readBands = () => {
    const main = document.querySelector('main');
    if (!main || !wide.matches) return;
    const width = main.getBoundingClientRect().width;
    const bands: Band[] = [];
    for (const el of main.querySelectorAll('*')) {
      const rect = el.getBoundingClientRect();
      const span = { top: rect.top + window.scrollY, bottom: rect.bottom + window.scrollY };
      // El fondo de una sección lo pone su ::before, que llega hasta los bordes de la columna
      const colors = [rect.width >= width - 2 ? getComputedStyle(el).backgroundColor : ''];
      if (el.matches('.section')) colors.push(getComputedStyle(el, '::before').backgroundColor);
      for (const color of colors) if (color.startsWith('rgb(')) bands.push({ ...span, color });
    }
    sides.forEach((s) => s.setBands(bands));
  };

  /** Ajusta cada margen al hueco real que deja la columna (el ancho de la ventana incluye la barra de scroll) */
  const measure = () => {
    if (!wide.matches) return;
    const column = document.querySelector('main')?.getBoundingClientRect();
    const header = document.querySelector('.site-header')?.getBoundingClientRect();
    if (!column) return;
    const top = header?.height ?? 0;
    root.style.setProperty('--space-left', `${Math.max(0, column.left)}px`);
    root.style.setProperty('--space-right', `${Math.max(0, document.documentElement.clientWidth - column.right)}px`);
    root.style.setProperty('--space-top', `${top}px`);
    sides.forEach((s) => s.resize(top));
    readBands();
    drawAll();
  };

  const tick = (now: number) => {
    frame = 0;
    if (paused || document.hidden || !wide.matches) return;
    // Tras una pausa larga (pestaña en segundo plano) no se recupera el tiempo perdido
    pending += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (pending >= DT) {
      sides.forEach((s) => s.update(DT));
      pending -= DT;
    }
    drawAll();
    frame = requestAnimationFrame(tick);
  };

  const run = () => {
    if (frame || paused || document.hidden || !wide.matches) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const label = () => {
    const text = paused ? root.dataset.play : root.dataset.pause;
    button.setAttribute('aria-label', text ?? '');
    button.title = text ?? '';
    button.dataset.state = paused ? 'paused' : 'playing';
  };

  button.addEventListener('click', () => {
    paused = !paused;
    try {
      localStorage.setItem('space', paused ? 'paused' : 'playing');
    } catch {}
    label();
    run();
  });
  // Con la animación en pausa el scroll no mueve el fondo: la escena se queda quieta
  window.addEventListener(
    'scroll',
    () => {
      page = window.scrollY;
      if (!paused) scroll = page;
      // En pausa nadie redibuja: solo hace falta para que los dientes sigan a las secciones
      else if (wide.matches) redraw ||= requestAnimationFrame(() => void ((redraw = 0), drawAll()));
    },
    { passive: true },
  );
  // Si la página cambia de alto (el libro de visitas al cargar), las secciones se mueven
  const main = document.querySelector('main');
  if (main) new ResizeObserver(() => void (readBands(), paused && drawAll())).observe(main);
  window.addEventListener('resize', measure);
  wide.addEventListener('change', () => {
    measure();
    run();
  });
  document.addEventListener('visibilitychange', run);
  onThemeChange(() => {
    sides.forEach((s) => s.paintBackground());
    readBands();
    drawAll();
  });

  label();
  measure();
  run();
}
