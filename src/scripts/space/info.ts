/**
 * El panel de la «i»: rellena los textos de MarginField.astro con lo que
 * tiene el cielo de esta visita (ciudad y hora, fase de la Luna y lluvia de
 * estrellas). Los textos, con sus {huecos}, están en src/i18n/ui.ts.
 */
import { meteorShower, moonPhase, nextShower, type Place } from './sky';

const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? '');

/** Los nombres de las lluvias están en mayúsculas, que es lo que tiene la letra en pixel art */
const capitalized = (name: string) => name.toLowerCase().replace(/(^|[ -])(\p{L})/gu, (_, gap, letter) => gap + letter.toUpperCase());

export function fillInfo(root: HTMLElement, date: Date, place: Place) {
  const panel = root.querySelector<HTMLElement>('.space-info');
  if (!panel) return;
  const lang = document.documentElement.lang || 'en';
  const key = lang.startsWith('es') ? 'es' : lang.startsWith('de') ? 'de' : 'en';
  const texts = panel.dataset;
  const put = (name: string, text: string) => {
    const el = panel.querySelector(`[data-fill="${name}"]`);
    if (el) el.textContent = text;
  };

  const when = new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeStyle: 'short', timeZone: place.zone }).format(date);
  put('stars', fill((place.city ? texts.stars : texts.starsNoCity) ?? '', { city: place.city, date: when }));
  // Sin ciudad, no hay nada que explicar sobre de dónde sale
  if (!place.city) panel.querySelector('[data-fill="privacy"]')?.remove();

  // Nueva, cuartos y llena duran un día largo a cada lado; el resto del mes es lo que hay entre medias
  const quarters = moonPhase(date) * 4;
  const near = Math.round(quarters);
  const phase = Math.abs(quarters - near) < 0.15 ? (near % 4) * 2 : Math.floor(quarters) * 2 + 1;
  put('moon', fill(texts.moon ?? '', { phase: (texts.phases ?? '').split('|')[phase] }));

  const now = meteorShower(date, place.lat);
  const next = nextShower(date, place.lat);
  const day = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(next.peak);
  put(
    'meteors',
    now
      ? fill(texts.meteorsNow ?? '', { name: capitalized(now.name[key]) })
      : fill(texts.meteorsNext ?? '', { name: capitalized(next.name[key]), date: day }),
  );
}
