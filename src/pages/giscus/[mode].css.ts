/**
 * Tema del widget de giscus del libro de visitas: /giscus/light.css y
 * /giscus/dark.css. Cada uno es un solo fichero con el tema de giscus de ese
 * modo, la estructura común (src/giscus/base.css) y los colores del modo
 * (src/giscus/<modo>.css).
 *
 * Es un solo fichero para que la versión de la URL (?v=…, la de
 * giscus.themeVersion en src/config/site.ts) cubra el tema entero: con un
 * @import aparte, el navegador seguiría usando la copia vieja de lo importado.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import base from '../../giscus/base.css?raw';
import light from '../../giscus/light.css?raw';
import dark from '../../giscus/dark.css?raw';

const colors = { light, dark } as const;
type Mode = keyof typeof colors;

export const getStaticPaths = (() =>
  (Object.keys(colors) as Mode[]).map((mode) => ({ params: { mode } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => {
  const mode = params.mode as Mode;
  // El @import tiene que ir lo primero de la hoja
  const css = [`@import url('https://giscus.app/themes/${mode}.css');`, base, colors[mode]].join('\n\n');
  return new Response(css, { headers: { 'Content-Type': 'text/css; charset=utf-8' } });
};
