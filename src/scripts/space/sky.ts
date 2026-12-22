/**
 * El cielo de verdad. El momento de la visita y el sitio desde el que se
 * hace mandan en tres cosas de los márgenes:
 *
 * - Las estrellas del fondo son las de verdad (src/scripts/space/stars.ts),
 *   colocadas como están en ese momento sobre el visitante, sea de día o de
 *   noche.
 * - La Luna del planeta azul se pinta con la fase que tiene ese día.
 * - En las noches de las grandes lluvias de estrellas (Perseidas,
 *   Gemínidas...) caen muchas más estrellas fugaces, y salen de su radiante.
 *
 * El sitio no se pide: es la ciudad que da nombre a la zona horaria del
 * navegador (src/scripts/space/zones.ts), y no sale de ahí.
 *
 * Son cuentas de andar por casa, sin efemérides: la fase sale del mes
 * lunar medio (puede irse medio día) y las lluvias, de la fecha habitual de
 * su máximo, que cambia un día arriba o abajo según el año.
 *
 * Con ?fecha=AAAA-MM-DD en la URL se ve el cielo de otro día, a las once de
 * la noche, y con ?zona=Australia/Sydney, el de otra zona horaria.
 */
import { STARS, STAR_ALPHABET, STAR_DEC_MIN } from './stars';
import { ZONES, ZONE_ALIASES } from './zones';

const DAY = 86_400_000;
const RAD = Math.PI / 180;

/** Desde dónde se mira el cielo */
export interface Place {
  /** Zona horaria; undefined, la del navegador */
  zone: string | undefined;
  /** La ciudad que le da nombre, o '' si no se sabe */
  city: string;
  lat: number;
  lon: number;
}

function findPlace(zone: string): Place | null {
  const alias = ZONE_ALIASES.split(';').find((entry) => entry.startsWith(`${zone} `));
  const name = alias ? alias.split(' ')[1] : zone;
  const entry = ZONES.split(';').find((z) => z.startsWith(`${name} `));
  if (!entry) return null;
  const [, lat, lon] = entry.split(' ');
  return { zone, city: name.split('/').pop()!.replaceAll('_', ' '), lat: +lat, lon: +lon };
}

/** El sitio de la visita, a ojo por la zona horaria, o el que se pida con ?zona= */
export function skyPlace(): Place {
  const asked = new URLSearchParams(location.search).get('zona');
  const own = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    (asked && findPlace(asked)) ||
    (own && findPlace(own)) ||
    // Sin ciudad (UTC, por ejemplo), la longitud sale del desfase horario: 15° por hora
    { zone: undefined, city: '', lat: 40, lon: -new Date().getTimezoneOffset() / 4 }
  );
}

/** Lo que va por delante de UTC una zona horaria en un momento, en milisegundos */
function zoneOffset(zone: string | undefined, time: number): number {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' }).formatToParts(time);
  const match = parts.find((p) => p.type === 'timeZoneName')?.value.match(/([+-])(\d{2}):(\d{2})/);
  return match ? (match[1] === '-' ? -1 : 1) * (+match[2] * 60 + +match[3]) * 60_000 : 0;
}

/** El momento de la visita, o las once de la noche del día que se pida con ?fecha= */
export function skyDate(place: Place): Date {
  const asked = new URLSearchParams(location.search).get('fecha');
  const match = asked?.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) {
    const night = Date.UTC(+match[1], +match[2] - 1, +match[3], 23);
    if (!Number.isNaN(night)) return new Date(night - zoneOffset(place.zone, night));
  }
  return new Date();
}

/** Fase de la Luna, de 0 a 1: 0 nueva, 0,25 cuarto creciente, 0,5 llena y 0,75 cuarto menguante */
export function moonPhase(date: Date): number {
  // Días desde una luna nueva conocida (6 de enero de 2000, 18:14 UTC), en meses lunares medios
  const months = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / DAY / 29.530588853;
  return months - Math.floor(months);
}

type Names = Record<'es' | 'en' | 'de', string>;

interface Shower {
  /** Día del máximo y cuántos días alrededor se notan */
  month: number;
  day: number;
  span: number;
  /** El radiante, el punto del cielo del que parecen salir: ascensión recta en horas y declinación en grados */
  ra: number;
  dec: number;
  name: Names;
}

/** Las lluvias de estrellas del año */
const SHOWERS: Shower[] = [
  { month: 1, day: 3, span: 1.5, ra: 15.3, dec: 49, name: { es: 'CUADRÁNTIDAS', en: 'QUADRANTIDS', de: 'QUADRANTIDEN' } },
  { month: 4, day: 22, span: 2, ra: 18.1, dec: 34, name: { es: 'LÍRIDAS', en: 'LYRIDS', de: 'LYRIDEN' } },
  { month: 5, day: 6, span: 3, ra: 22.5, dec: -1, name: { es: 'ETA ACUÁRIDAS', en: 'ETA AQUARIIDS', de: 'ETA-AQUARIIDEN' } },
  { month: 7, day: 30, span: 3, ra: 22.7, dec: -16, name: { es: 'DELTA ACUÁRIDAS', en: 'DELTA AQUARIIDS', de: 'DELTA-AQUARIIDEN' } },
  { month: 8, day: 12, span: 3, ra: 3.2, dec: 58, name: { es: 'PERSEIDAS', en: 'PERSEIDS', de: 'PERSEIDEN' } },
  { month: 10, day: 21, span: 3, ra: 6.3, dec: 16, name: { es: 'ORIÓNIDAS', en: 'ORIONIDS', de: 'ORIONIDEN' } },
  { month: 11, day: 17, span: 2, ra: 10.1, dec: 22, name: { es: 'LEÓNIDAS', en: 'LEONIDS', de: 'LEONIDEN' } },
  { month: 12, day: 14, span: 3, ra: 7.5, dec: 33, name: { es: 'GEMÍNIDAS', en: 'GEMINIDS', de: 'GEMINIDEN' } },
  { month: 12, day: 22, span: 2, ra: 14.5, dec: 76, name: { es: 'ÚRSIDAS', en: 'URSIDS', de: 'URSIDEN' } },
];

/** Las lluvias que se ven desde una latitud: aquellas cuyo radiante llega a subir más de 15° sobre el horizonte */
const showersFrom = (lat: number) => SHOWERS.filter((s) => Math.abs(lat - s.dec) < 75);

/** El máximo de una lluvia en un año */
const peakOf = (shower: Shower, year: number) => Date.UTC(year, shower.month - 1, shower.day, 22);

/**
 * La lluvia de estrellas que toca ese día en esa latitud, si hay alguna, y
 * con cuánta fuerza: 1 la noche del máximo, menos cuanto más lejos
 */
export function meteorShower(date: Date, lat: number): (Shower & { strength: number }) | null {
  let best: (Shower & { strength: number }) | null = null;
  const year = date.getUTCFullYear();
  for (const shower of showersFrom(lat)) {
    // El máximo más cercano puede ser el del año anterior o el del siguiente
    for (const y of [year - 1, year, year + 1]) {
      const strength = 1 - Math.abs(date.getTime() - peakOf(shower, y)) / DAY / shower.span;
      if (strength > (best?.strength ?? 0)) best = { ...shower, strength };
    }
  }
  return best;
}

/** La siguiente lluvia de estrellas que se verá desde esa latitud, y cuándo es su máximo */
export function nextShower(date: Date, lat: number): { name: Names; peak: Date } {
  const year = date.getUTCFullYear();
  return showersFrom(lat)
    .flatMap((s) => [year, year + 1].map((y) => ({ name: s.name, peak: new Date(peakOf(s, y)) })))
    .filter((s) => s.peak > date)
    .sort((a, b) => +a.peak - +b.peak)[0];
}

export interface SkyStar {
  /** Ascensión recta, en horas, y declinación, en grados */
  ra: number;
  dec: number;
  /** Brillo: magnitud en pasos de media desde -1,5 (0 la más brillante) */
  step: number;
  /** 0 azulada, 1 blanca, 2 amarilla, 3 anaranjada */
  color: number;
}

let catalogue: SkyStar[] | null = null;

/** Las estrellas del catálogo, de la más brillante a la más débil */
export function skyStars(): SkyStar[] {
  if (catalogue) return catalogue;
  catalogue = [];
  const at = (i: number) => STAR_ALPHABET.indexOf(STARS[i]);
  for (let i = 0; i + 4 < STARS.length; i += 5) {
    const last = at(i + 4);
    catalogue.push({
      ra: ((at(i) * 64 + at(i + 1)) / 4096) * 24,
      dec: STAR_DEC_MIN + ((at(i + 2) * 64 + at(i + 3)) / 4095) * (90 - STAR_DEC_MIN),
      step: last >> 2,
      color: last & 3,
    });
  }
  return catalogue;
}

/**
 * Hora sidérea en ese momento y en esa longitud: la ascensión recta de lo
 * que cruza el meridiano, en horas
 */
export function siderealTime(date: Date, lon: number): number {
  const days = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / DAY;
  const hours = (18.697374558 + 24.06570982441908 * days + lon / 15) % 24;
  return hours < 0 ? hours + 24 : hours;
}

/** Límites de la escala del mapa, en píxeles por grado */
const SCALE = [1.8, 2.6];

/**
 * El mapa del cielo de un margen: una tira a un lado del meridiano, que cae
 * justo en la columna. Arriba queda el polo que se ve desde ese sitio (la
 * Polar, en el hemisferio norte) y abajo, el horizonte de enfrente. En el
 * norte se mira al sur, con el este a la izquierda; en el hemisferio sur se
 * mira al norte y todo sale al revés, como se ve allí. Cerca del ecuador el
 * polo está a ras del horizonte, a la espalda, y la tira empieza más abajo.
 *
 * A lo ancho, los grados se encogen con el coseno de la declinación, para que
 * las constelaciones no se deformen al acercarse al polo.
 */
export class SkyMap {
  /** 1 en el hemisferio norte, -1 en el sur */
  private readonly flip: number;
  /** A cuántos grados del polo empieza la tira */
  private readonly start: number;
  private readonly scale: number;
  /** Ascensión recta del centro del margen, en horas */
  private readonly centre: number;
  /** Dónde se acaba la tira, en el horizonte */
  readonly end: number;

  constructor(place: Place, date: Date, side: 'left' | 'right', private readonly W: number, H: number, private readonly top: number) {
    const lat = Math.abs(place.lat);
    this.flip = place.lat < 0 ? -1 : 1;
    this.start = Math.max(0, 40 - lat);
    const span = 180 - Math.max(40, lat);
    this.scale = Math.min(SCALE[1], Math.max(SCALE[0], (H - top) / span));
    this.end = top + span * this.scale;
    const aside = (W / (2 * this.scale) + 1) / 15;
    this.centre = siderealTime(date, place.lon) + this.flip * (side === 'left' ? 1 : -1) * aside;
  }

  /** Dónde cae un punto del cielo en el dibujo, o null si está al otro lado del polo */
  locate(ra: number, dec: number): [number, number] | null {
    const hours = ((((ra - this.centre + 12) % 24) + 24) % 24) - 12;
    if (Math.abs(hours) > 6) return null;
    return [
      this.W / 2 - this.flip * hours * 15 * Math.cos(dec * RAD) * this.scale,
      this.top + (90 - this.flip * dec - this.start) * this.scale,
    ];
  }

  /**
   * Hacia dónde se mueve en el dibujo una estrella fugaz que se ve en (x, y)
   * y viene del radiante (ra, dec): se aleja de él por el círculo máximo que
   * los une. El largo, de 0 a 1, es el que le da la perspectiva: las que
   * salen junto al radiante vienen casi de frente y apenas se mueven.
   */
  away(x: number, y: number, ra: number, dec: number): [number, number] {
    const at = Math.max(-89, Math.min(89, this.flip * (90 - this.start - (y - this.top) / this.scale)));
    const hours = (this.W / 2 - x) / (this.flip * 15 * Math.cos(at * RAD) * this.scale);
    const turn = (ra - this.centre - hours) * 15 * RAD;
    const east = Math.cos(dec * RAD) * Math.sin(turn);
    const north = Math.sin(dec * RAD) * Math.cos(at * RAD) - Math.cos(dec * RAD) * Math.sin(at * RAD) * Math.cos(turn);
    return [this.flip * east, this.flip * north];
  }
}
