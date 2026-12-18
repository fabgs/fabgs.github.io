/**
 * El cielo de verdad. La fecha de la visita manda en tres cosas de los
 * márgenes:
 *
 * - Las estrellas del fondo son las de verdad (src/scripts/space/stars.ts),
 *   colocadas como se ven esa noche a las once mirando al sur desde España.
 * - La Luna del planeta azul se pinta con la fase que tiene ese día.
 * - En las noches de las grandes lluvias de estrellas (Perseidas,
 *   Gemínidas...) caen muchas más estrellas fugaces.
 *
 * Son cuentas de andar por casa, sin efemérides: la fase sale del mes
 * lunar medio (puede irse medio día) y las lluvias, de la fecha habitual de
 * su máximo, que cambia un día arriba o abajo según el año.
 *
 * Con ?fecha=AAAA-MM-DD en la URL se ve el cielo de otro día.
 */
import { STARS, STAR_ALPHABET, STAR_DEC_MIN } from './stars';

const DAY = 86_400_000;

/** El día de la visita, o el que se pida con ?fecha= */
export function skyDate(): Date {
  const asked = new URLSearchParams(location.search).get('fecha');
  const match = asked?.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) {
    const date = new Date(Date.UTC(+match[1], +match[2] - 1, +match[3], 12));
    if (!Number.isNaN(date.getTime())) return date;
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

/** Las lluvias de estrellas del año: día del máximo y cuántos días alrededor se notan */
const SHOWERS: { month: number; day: number; span: number; name: Names }[] = [
  { month: 1, day: 3, span: 1.5, name: { es: 'CUADRÁNTIDAS', en: 'QUADRANTIDS', de: 'QUADRANTIDEN' } },
  { month: 4, day: 22, span: 2, name: { es: 'LÍRIDAS', en: 'LYRIDS', de: 'LYRIDEN' } },
  { month: 5, day: 6, span: 3, name: { es: 'ETA ACUÁRIDAS', en: 'ETA AQUARIIDS', de: 'ETA-AQUARIIDEN' } },
  { month: 7, day: 30, span: 3, name: { es: 'DELTA ACUÁRIDAS', en: 'DELTA AQUARIIDS', de: 'DELTA-AQUARIIDEN' } },
  { month: 8, day: 12, span: 3, name: { es: 'PERSEIDAS', en: 'PERSEIDS', de: 'PERSEIDEN' } },
  { month: 10, day: 21, span: 3, name: { es: 'ORIÓNIDAS', en: 'ORIONIDS', de: 'ORIONIDEN' } },
  { month: 11, day: 17, span: 2, name: { es: 'LEÓNIDAS', en: 'LEONIDS', de: 'LEONIDEN' } },
  { month: 12, day: 14, span: 3, name: { es: 'GEMÍNIDAS', en: 'GEMINIDS', de: 'GEMINIDEN' } },
  { month: 12, day: 22, span: 2, name: { es: 'ÚRSIDAS', en: 'URSIDS', de: 'URSIDEN' } },
];

/**
 * La lluvia de estrellas que toca ese día, si hay alguna, y con cuánta
 * fuerza: 1 la noche del máximo, menos cuanto más lejos
 */
export function meteorShower(date: Date): { name: Names; strength: number } | null {
  let best: { name: Names; strength: number } | null = null;
  const year = date.getUTCFullYear();
  for (const shower of SHOWERS) {
    // El máximo más cercano puede ser el del año anterior o el del siguiente
    for (const y of [year - 1, year, year + 1]) {
      const days = Math.abs(date.getTime() - Date.UTC(y, shower.month - 1, shower.day, 22)) / DAY;
      const strength = 1 - days / shower.span;
      if (strength > (best?.strength ?? 0)) best = { name: shower.name, strength };
    }
  }
  return best;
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
 * Hora sidérea a las once de la noche (hora solar) de ese día en el
 * meridiano de Greenwich, que para España vale: la ascensión recta de lo que
 * pasa en ese momento por el sur, en horas
 */
export function siderealTime(date: Date): number {
  const night = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23);
  const days = (night - Date.UTC(2000, 0, 1, 12)) / DAY;
  const hours = (18.697374558 + 24.06570982441908 * days) % 24;
  return hours < 0 ? hours + 24 : hours;
}
