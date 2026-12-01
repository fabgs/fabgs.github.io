// @ts-check
import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';

/**
 * Solo para `npm run dev` y `npm run preview`. El widget del libro de visitas
 * se sirve desde giscus.app y carga el tema y la fuente de public/giscus/. Si
 * esos ficheros vienen de localhost, el navegador pide permiso antes (CORS y
 * acceso a la red privada), y el servidor de Vite no lo da. Este middleware
 * responde a esas peticiones de /giscus/. En producción no hace falta: el
 * tema sale de fabgs.dev y GitHub Pages ya manda Access-Control-Allow-Origin.
 * @type {import('vite').Connect.NextHandleFunction}
 */
const giscusLocal = (req, res, next) => {
  if (!req.url?.startsWith('/giscus/')) return next();
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  next();
};

// https://astro.build/config
export default defineConfig({
  site: 'https://fabgs.dev',
  integrations: [vue()],
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'es'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  vite: {
    plugins: [
      {
        name: 'giscus-local',
        configureServer: (server) => void server.middlewares.use(giscusLocal),
        configurePreviewServer: (server) => void server.middlewares.use(giscusLocal),
      },
    ],
  },
});
