/**
 * La física de los márgenes. No hay raíles ni animaciones grabadas: cada cosa
 * tiene posición y velocidad, y en cada paso se le suman las fuerzas que
 * actúan sobre ella.
 *
 * Los planetas van por dos carriles que se cruzan en sentidos opuestos, como
 * dos órbitas vecinas alrededor de una estrella lejana vistas desde un punto
 * que gira entre las dos: la de dentro adelanta y la de fuera se retrasa. Y
 * como ninguna órbita es un círculo perfecto, cada planeta dibuja además su
 * epiciclo: una elipse el doble de alta que de ancha, con su tamaño y su
 * punto de partida, que hace que se acerque y se aleje, corra y se frene. Es
 * la solución de las ecuaciones de Hill, las del movimiento visto desde un
 * marco que gira; aquí se aplica tal cual, sumando en cada paso el cambio de
 * velocidad que le toca. Algunos van por parejas que además giran una
 * alrededor de la otra por su gravedad mutua (un planeta y su luna, o un
 * planeta doble).
 *
 * El cohete es un cuerpo con giro propio, y sobre él actúan:
 *
 * - La gravedad de todos los planetas del margen: al pasar cerca de uno, la
 *   trayectoria se curva sola. Eso es un sobrevuelo.
 * - El empuje del motor, que tarda un momento en coger fuerza y va en la
 *   dirección del morro. El motor orienta el cohete girando la tobera.
 * - Con el motor apagado, unos pequeños propulsores mantienen el morro hacia
 *   donde va; si su órbita acaba en el suelo de un planeta cercano, lo ponen
 *   de cola para la entrada.
 * - Cada planeta tiene una capa de aire. Al caer dentro de ella se abre el
 *   paracaídas, que frena tirando del morro: el cohete queda colgando y se
 *   balancea. Si llega despacio y derecho, se posa; si no, se estrella.
 *
 * Lo único que se decide antes de despegar es el «programa» del lanzamiento:
 * cuánto se inclina el cohete y cuánto dura el motor. Para elegirlo, Planner
 * simula cientos de programas con esta misma física y se queda con el que
 * aterriza en otro planeta con la trayectoria más curva. Como la física es
 * determinista, el vuelo de verdad acaba donde acabó el simulado.
 *
 * Unidades: píxeles del dibujo y segundos. Los ángulos del cohete son giros
 * del lienzo: 0 = morro arriba, positivo en el sentido de las agujas.
 */

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  /** Índice del planeta con el que forma pareja, o -1 si va solo */
  mate: number;
  /** Hasta dónde llega su dibujo por arriba y por abajo, desde el centro: el radio, o el anillo si sobresale */
  halo: number;
  /** El carril por el que va, o null si está quieto */
  lane: Lane | null;
  /**
   * Su epiciclo (el de la pareja, si la tiene, que lo lleva el primero de los
   * dos): cuánto cambia la velocidad a lo ancho y a lo alto, y por dónde va
   * (coseno y seno del ángulo)
   */
  swingX: number;
  swingY: number;
  ec: number;
  es: number;
}

/** Lo que comparten los planetas de un carril. No cambia: las copias de un planeta apuntan al mismo */
export interface Lane {
  /** Hacia dónde va: 1 baja, -1 sube */
  dir: 1 | -1;
  /** Velocidad media, en px/s */
  speed: number;
  /** Lo que gira el epiciclo en un paso: coseno y seno */
  cos: number;
  sin: number;
  /**
   * Cuando un planeta (con su pareja, si la tiene) ha cruzado entero la línea
   * `exit`, ya no se ve: salta `loop` píxeles hacia atrás y vuelve a entrar
   * por el otro lado
   */
  exit: number;
  loop: number;
}

export interface Bounds {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** El programa de un lanzamiento */
export interface Launch {
  /** Cuánto se inclina el cohete respecto a la vertical del planeta mientras dura el motor, en radianes */
  tilt: number;
  /** Segundos de motor */
  burn: number;
}

/** El cohete en vuelo */
export interface Craft {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Giro y velocidad de giro */
  ang: number;
  w: number;
  /** Pasos desde el encendido */
  i: number;
  program: Launch;
  /** Planeta de salida, ángulo del sitio visto desde su centro y giro del cohete en la rampa */
  from: number;
  theta: number;
  a0: number;
  /** Sigue apoyado: el motor aún no puede con su peso */
  onPad: boolean;
  liftoff: number;
  /** Potencia del motor ahora mismo, de 0 a 1 */
  throttle: number;
  /** Paracaídas: si ha salido y cuánto está hinchado, de 0 a 1 */
  deployed: boolean;
  chute: number;
  /** Densidad del aire que atraviesa, de 0 a 1 */
  air: number;
  /** Planeta en el que se ha posado (-1 en vuelo) y ángulo del sitio visto desde su centro */
  landed: number;
  landAngle: number;
  crashed: boolean;
}

export const DT = 1 / 60;
/** Distancia de la superficie al centro del cohete posado */
export const SEAT = 4;
/** Gravedad en la superficie de cualquier planeta, en px/s²; su masa va con el radio al cuadrado */
export const G0 = 9;
const THRUST = 3 * G0;
/** Segundos que tarda el motor en dar toda su potencia */
const SPOOL = 0.35;
/** Momento de inercia del cohete (su masa es 1) y distancia del centro al morro, donde tira el paracaídas */
const INERTIA = 14;
const NOSE = 4.5;
/** Rozamiento con el aire, que crece con el cuadrado de la velocidad: el del paracaídas abierto y el del cohete solo */
export const CHUTE_DRAG = 0.36;
const BODY_DRAG = 0.008;
/** Segundos que tarda el paracaídas en hincharse */
const INFLATE = 0.2;
/** Control de orientación: un muelle con freno hacia el giro deseado, con un par máximo */
const STEER = 60;
const STEER_DAMP = 14;
const STEER_MAX = 40;
/** A esta distancia del aire de un planeta, si va a chocar con él, el cohete se pone de cola */
const APPROACH = 26;
/** Para posarse: velocidad y vuelco máximos al tocar el suelo */
const V_LAND = 10;
const TILT_LAND = 0.8;
/** Un vuelo no dura más que esto */
const MAX_T = 24;

const smooth = (u: number) => {
  const c = Math.min(1, Math.max(0, u));
  return c * c * (3 - 2 * c);
};
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
/** Lleva un ángulo a (-π, π] */
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Giro del cohete cuando apunta hacia fuera de un planeta en el ángulo theta */
export const noseAngle = (theta: number) => Math.atan2(Math.cos(theta), -Math.sin(theta));

/** Altura de la capa de aire de un planeta */
const atmosphere = (b: Body) => Math.max(8, 0.75 * b.r);

/**
 * Densidad del aire de un planeta, de 0 a 1, para algo cuyo centro está a
 * `d` del centro del planeta y que, posado, queda a `seat` del suelo. El
 * aire se va haciendo menos denso en el tercio de arriba de la capa
 */
export function airDensity(b: Body, d: number, seat = SEAT) {
  const height = atmosphere(b);
  return clamp((height - (d - b.r - seat)) / (0.35 * height), 0, 1);
}

/**
 * Pone dos planetas en órbita circular alrededor de su centro de masas, que
 * queda quieto en (cx, cy). `gap` es la distancia entre sus centros y `phase`,
 * el ángulo en el que empieza el primero.
 */
export function orbitPair(a: Body, b: Body, cx: number, cy: number, gap: number, phase: number) {
  const ma = a.r * a.r;
  const mb = b.r * b.r;
  // Cada uno gira a la distancia que le toca por su masa, y a la misma velocidad angular
  const omega = Math.sqrt((G0 * (ma + mb)) / (gap * gap * gap));
  const da = (gap * mb) / (ma + mb);
  const db = (gap * ma) / (ma + mb);
  const ux = Math.cos(phase);
  const uy = Math.sin(phase);
  a.x = cx + ux * da;
  a.y = cy + uy * da;
  a.vx = -uy * da * omega;
  a.vy = ux * da * omega;
  b.x = cx - ux * db;
  b.y = cy - uy * db;
  b.vx = uy * db * omega;
  b.vy = -ux * db * omega;
}

/**
 * Avanza los planetas un paso: cada pareja se atrae entre sí, cada sistema
 * avanza por su epiciclo y todos siguen con su velocidad. El que se sale de
 * la vista por el final de su carril vuelve a entrar por el principio.
 */
export function stepBodies(bodies: Body[]) {
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    // Cada sistema, una vez: lo lleva el primero de la pareja
    if (a.mate >= 0 && a.mate < i) continue;
    const b = a.mate >= 0 ? bodies[a.mate] : null;
    if (b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      const k = (G0 * DT) / (d2 * Math.sqrt(d2));
      a.vx += dx * k * b.r * b.r;
      a.vy += dy * k * b.r * b.r;
      b.vx -= dx * k * a.r * a.r;
      b.vy -= dy * k * a.r * a.r;
    }
    const lane = a.lane;
    if (!lane) continue;
    // El epiciclo: el ángulo avanza un paso y la velocidad cambia lo que toca. A la pareja, lo mismo a los dos
    const ec = a.ec * lane.cos - a.es * lane.sin;
    const es = a.es * lane.cos + a.ec * lane.sin;
    const dvx = -a.swingX * (es - a.es);
    const dvy = -a.swingY * (ec - a.ec);
    a.ec = ec;
    a.es = es;
    a.vx += dvx;
    a.vy += dvy;
    if (b) {
      b.vx += dvx;
      b.vy += dvy;
    }
  }
  for (const b of bodies) {
    b.x += b.vx * DT;
    b.y += b.vy * DT;
  }
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    const lane = a.lane;
    if (!lane || (a.mate >= 0 && a.mate < i)) continue;
    // Las parejas dan la vuelta juntas, cuando ya no se ve ninguno de los dos
    const b = a.mate >= 0 ? bodies[a.mate] : null;
    if ((a.y - lane.dir * a.halo - lane.exit) * lane.dir < 0) continue;
    if (b && (b.y - lane.dir * b.halo - lane.exit) * lane.dir < 0) continue;
    a.y -= lane.dir * lane.loop;
    if (b) b.y -= lane.dir * lane.loop;
  }
}

/** Un cohete posado en el planeta `from`, en el ángulo `theta`, listo para encender */
export function newCraft(bodies: Body[], from: number, theta: number, program: Launch): Craft {
  const b = bodies[from];
  const a0 = noseAngle(theta);
  return {
    x: b.x + (b.r + SEAT) * Math.cos(theta),
    y: b.y + (b.r + SEAT) * Math.sin(theta),
    vx: b.vx,
    vy: b.vy,
    ang: a0,
    w: 0,
    i: 0,
    program,
    from,
    theta,
    a0,
    onPad: true,
    liftoff: 0,
    throttle: 0,
    deployed: false,
    chute: 0,
    air: 0,
    landed: -1,
    landAngle: 0,
    crashed: false,
  };
}

/** Avanza el cohete un paso de DT segundos. Los planetas ya tienen que estar en su sitio para este paso */
export function stepCraft(c: Craft, bodies: Body[]) {
  const burnSteps = Math.round(c.program.burn / DT);
  const firing = c.i < burnSteps;
  c.throttle = firing ? Math.min(1, (c.i * DT) / SPOOL) : 0;
  c.i++;

  if (c.onPad) {
    // Apoyado en el suelo: va con su planeta hasta que el motor puede con su peso
    const b = bodies[c.from];
    c.x = b.x + (b.r + SEAT) * Math.cos(c.theta);
    c.y = b.y + (b.r + SEAT) * Math.sin(c.theta);
    c.vx = b.vx;
    c.vy = b.vy;
    if (THRUST * c.throttle <= G0) return;
    c.onPad = false;
    c.liftoff = c.i;
  }

  // Gravedad de todos los planetas. De paso: el aire más denso de los que
  // atraviesa y el planeta que más tira, que es el que manda en su órbita
  let ax = 0;
  let ay = 0;
  let air = 0;
  let airBody = -1;
  let pull = 0;
  let main = 0;
  for (let j = 0; j < bodies.length; j++) {
    const b = bodies[j];
    const dx = b.x - c.x;
    const dy = b.y - c.y;
    const d2 = dx * dx + dy * dy;
    const d = Math.sqrt(d2);
    const g = (G0 * b.r * b.r) / d2;
    ax += (dx / d) * g;
    ay += (dy / d) * g;
    if (g > pull) {
      pull = g;
      main = j;
    }
    const density = airDensity(b, d);
    if (density > air) {
      air = density;
      airBody = j;
    }
  }
  c.air = air;

  // Motor: empuja hacia donde apunta el morro
  if (firing) {
    ax += THRUST * c.throttle * Math.sin(c.ang);
    ay -= THRUST * c.throttle * Math.cos(c.ang);
  }

  let spin = 0;
  if (airBody >= 0) {
    // Todo lo del aire va respecto al planeta, que se lo lleva consigo
    const b = bodies[airBody];
    const rvx = c.vx - b.vx;
    const rvy = c.vy - b.vy;

    // El paracaídas sale al caer dentro del aire, con un tirón que ladea el cohete
    if (!firing && !c.deployed && (c.x - b.x) * rvx + (c.y - b.y) * rvy < 0) {
      c.deployed = true;
      c.w += (c.x - b.x) * rvy - (c.y - b.y) * rvx > 0 ? 1 : -1;
    }

    const drag = BODY_DRAG * air * Math.hypot(rvx, rvy);
    ax -= drag * rvx;
    ay -= drag * rvy;
    if (c.chute > 0) {
      // El paracaídas frena el morro: la fuerza depende de la velocidad del morro,
      // que es la del cohete más la de su giro, y además de frenar hace girar
      const tx = Math.cos(c.ang);
      const ty = Math.sin(c.ang);
      const nvx = rvx + NOSE * c.w * tx;
      const nvy = rvy + NOSE * c.w * ty;
      const k = CHUTE_DRAG * air * c.chute * Math.hypot(nvx, nvy);
      ax -= k * nvx;
      ay -= k * nvy;
      spin -= (NOSE * k * (tx * nvx + ty * nvy)) / INERTIA;
    }
  }
  // El paracaídas solo se mantiene hinchado mientras haya aire
  if (c.deployed) c.chute = clamp(c.chute + (air > 0 ? DT : -DT) / INFLATE, 0, 1);

  // Orientación. Colgado del paracaídas ya no se controla
  if (!c.deployed) {
    let target = c.ang;
    if (firing) {
      target = c.a0 + c.program.tilt * smooth(c.i / burnSteps);
    } else {
      // Respecto al planeta que manda: ¿se acerca?, ¿su órbita acaba en el suelo?
      const b = bodies[main];
      const px = c.x - b.x;
      const py = c.y - b.y;
      const rvx = c.vx - b.vx;
      const rvy = c.vy - b.vy;
      const d = Math.hypot(px, py);
      const speed = Math.hypot(rvx, rvy);
      if (speed > 0.5) {
        target = Math.atan2(rvx, -rvy);
        if (px * rvx + py * rvy < 0 && d < b.r + SEAT + atmosphere(b) + APPROACH) {
          // Punto más bajo de la órbita, por la energía y el momento angular
          const mu = G0 * b.r * b.r;
          const h = px * rvy - py * rvx;
          const energy = (speed * speed) / 2 - mu / d;
          const ecc = Math.sqrt(Math.max(0, 1 + (2 * energy * h * h) / (mu * mu)));
          if ((h * h) / (mu * (1 + ecc)) < b.r + SEAT) target += Math.PI;
        }
      }
    }
    spin += clamp(STEER * wrap(target - c.ang) - STEER_DAMP * c.w, -STEER_MAX, STEER_MAX);
  }

  c.vx += ax * DT;
  c.vy += ay * DT;
  c.x += c.vx * DT;
  c.y += c.vy * DT;
  c.w += spin * DT;
  c.ang += c.w * DT;

  // ¿Ha tocado suelo?
  for (let j = 0; j < bodies.length; j++) {
    const b = bodies[j];
    if (j === c.from && c.i - c.liftoff < 8) continue;
    if (Math.hypot(c.x - b.x, c.y - b.y) > b.r + SEAT) continue;
    const phi = Math.atan2(c.y - b.y, c.x - b.x);
    const gentle =
      c.chute > 0.5 &&
      Math.hypot(c.vx - b.vx, c.vy - b.vy) <= V_LAND &&
      Math.abs(wrap(c.ang - noseAngle(phi))) <= TILT_LAND;
    if (gentle) {
      c.landed = j;
      c.landAngle = phi;
    } else {
      c.crashed = true;
    }
    return;
  }
}

/**
 * Tipos de ruta: directa a otro planeta; con la asistencia de un planeta por
 * el que pasa cerca; una gira que pasa junto a varios; ida y vuelta, que
 * rodea otro planeta y vuelve al de salida; y, si no hay otra cosa, un salto
 * corto para cambiar de sitio en el mismo planeta.
 */
export type Route = 'direct' | 'assist' | 'tour' | 'return' | 'hop';

export interface Plan {
  program: Launch;
  /** Planeta en el que acaba */
  to: number;
  route: Route;
  /** Lo que dura el vuelo, en segundos */
  seconds: number;
}

/** Con qué frecuencia sale cada tipo de ruta cuando hay varias posibles */
const ROUTE_WEIGHT: Record<Route, number> = { direct: 3, assist: 4, tour: 4, return: 2.5, hop: 0 };

interface Outcome {
  to: number;
  landAngle: number;
  seconds: number;
  /** Cuánto gira la trayectoria en el vacío con el motor apagado, en radianes */
  turning: number;
  /** Planetas que no son ni el de salida ni el de llegada y por los que pasa cerca */
  flybys: number;
}

const STEPS = Math.ceil(MAX_T / DT);

const copyBodies = (from: Body[], to: Body[]) => {
  for (let i = 0; i < from.length; i++) Object.assign((to[i] ??= { ...from[i] }), from[i]);
  to.length = from.length;
};

/**
 * Busca el programa de lanzamiento desde el planeta `from`, posado en el
 * ángulo `theta`. `bodies` son los planetas tal como estarán en el momento
 * del encendido. Va probando programas poco a poco (work), para repartir el
 * cálculo entre varios fotogramas. Con `want`, prefiere el que aterriza en
 * ese planeta. Si desde ahí no se llega a ningún otro, se conforma con un
 * salto corto que deje el cohete en otro sitio del mismo planeta.
 */
export class Planner {
  /** La mejor ruta encontrada de cada tipo, y la mejor que llega al planeta pedido */
  private readonly found = new Map<Route, { plan: Plan; score: number }>();
  private wanted: { plan: Plan; score: number } | null = null;
  private choice: Plan | null | undefined;
  private readonly queue: Launch[] = [];
  private readonly start: Body[] = [];
  private readonly scratch: Body[] = [];
  private readonly nearest: number[] = [];

  constructor(
    bodies: Body[],
    private readonly from: number,
    private readonly theta: number,
    private readonly bounds: Bounds,
    private readonly want = -1,
  ) {
    copyBodies(bodies, this.start);
    for (let tilt = -2.6; tilt <= 2.6; tilt += 0.105) {
      for (let burn = 0.45; burn <= 1.5; burn += 0.075) this.queue.push({ tilt, burn });
    }
  }

  get done() {
    return this.queue.length === 0;
  }

  get pending() {
    return this.queue.length;
  }

  /**
   * La ruta elegida: la que llega al planeta pedido, si hay alguna; si no, se
   * sortea un tipo de ruta entre los que han salido y se da la mejor de ese tipo.
   */
  get best(): Plan | null {
    if (this.choice !== undefined && this.done) return this.choice;
    let plan: Plan | null = this.wanted?.plan ?? null;
    if (!plan) {
      let total = 0;
      for (const route of this.found.keys()) total += ROUTE_WEIGHT[route];
      let pick = Math.random() * total;
      for (const [route, entry] of this.found) {
        if (total === 0 || (pick -= ROUTE_WEIGHT[route]) < 0) {
          plan = entry.plan;
          break;
        }
      }
    }
    if (this.done) this.choice = plan;
    return plan;
  }

  /** Prueba hasta `count` programas más */
  work(count: number) {
    for (let n = 0; n < count && this.queue.length; n++) {
      const program = this.queue.pop()!;
      const res = this.simulate(program);
      if (!res) continue;
      const back = res.to === this.from;
      const route: Route = back
        ? res.flybys ? 'return' : 'hop'
        : res.flybys > 1 ? 'tour' : res.flybys ? 'assist' : 'direct';
      let score: number;
      if (route === 'hop') {
        // Un salto: cuanto más lejos deje el cohete, mejor
        score = Math.abs(wrap(res.landAngle - this.theta)) + Math.random() * 0.3;
      } else {
        // Lo que más luce: que la gravedad le tuerza el camino, sobre todo al pasar junto a otro planeta
        score = Math.min(res.turning, 4.5) + Math.min(res.flybys, 3) * 2 + Math.random() * 1.4;
        if (res.seconds < 3) score -= 1;
        // Los vuelos largos pasan mucho rato casi parados en lo más alto
        score -= Math.max(0, res.seconds - 8) * 0.4;
        // Ir a otro planeta luce más que saltar al compañero
        if (!back && res.to !== this.start[this.from].mate) score += 2.5;
      }
      const plan: Plan = { program, to: res.to, route, seconds: res.seconds };
      if (score > (this.found.get(route)?.score ?? -Infinity)) this.found.set(route, { plan, score });
      if (res.to === this.want && score > (this.wanted?.score ?? -Infinity)) this.wanted = { plan, score };
    }
  }

  /** Vuela un programa de principio a fin. Devuelve null si se estrella, se sale del margen o no llega a ningún sitio */
  private simulate(program: Launch): Outcome | null {
    const bodies = this.scratch;
    const { x0, y0, x1, y1 } = this.bounds;
    copyBodies(this.start, bodies);
    const c = newCraft(bodies, this.from, this.theta, program);
    let turning = 0;
    let heading = NaN;
    const nearest = this.nearest;
    nearest.length = bodies.length;
    nearest.fill(Infinity);
    for (let i = 0; i < STEPS; i++) {
      stepBodies(bodies);
      stepCraft(c, bodies);
      if (c.crashed) return null;
      if (c.landed >= 0) {
        let flybys = 0;
        for (let j = 0; j < bodies.length; j++) {
          if (j !== this.from && j !== c.landed && nearest[j] < bodies[j].r * 2.5 + 6) flybys++;
        }
        return { to: c.landed, landAngle: c.landAngle, seconds: i * DT, turning, flybys };
      }
      if (c.x < x0 || c.x > x1 || c.y < y0 || c.y > y1) return null;
      // Si abre el paracaídas y luego se sale del aire, es que lo ha abierto antes de tiempo
      // (al despegar muy tumbado, o rozando un planeta de paso): esa ruta no vale
      if (c.deployed && c.air === 0) return null;
      // Cada pocos pasos, lo cerca que pasa de cada planeta
      if (i % 4 === 0) {
        for (let j = 0; j < bodies.length; j++) {
          const d = Math.hypot(c.x - bodies[j].x, c.y - bodies[j].y);
          if (d < nearest[j]) nearest[j] = d;
        }
      }
      if (c.throttle === 0 && c.air === 0 && !c.onPad) {
        const now = Math.atan2(c.vx, -c.vy);
        if (!Number.isNaN(heading)) turning += Math.abs(wrap(now - heading));
        heading = now;
      }
    }
    return null;
  }
}

/**
 * Aceleración de la gravedad de los planetas en un punto: la usan los
 * asteroides y todo lo que flota. Los planetas están en el plano z = 0; lo
 * que pasa por detrás o por delante (z distinto de 0) nota menos su tirón.
 */
export function gravityAt(bodies: Body[], x: number, y: number, z = 0): [number, number, number] {
  let ax = 0;
  let ay = 0;
  let az = 0;
  for (const b of bodies) {
    const dx = b.x - x;
    const dy = b.y - y;
    const d2 = Math.max(dx * dx + dy * dy + z * z, b.r * b.r * 0.5);
    const k = (G0 * b.r * b.r) / (d2 * Math.sqrt(d2));
    ax += dx * k;
    ay += dy * k;
    az -= z * k;
  }
  return [ax, ay, az];
}
