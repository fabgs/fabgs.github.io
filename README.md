# fabgs.dev

Sitio principal de [fabgs.dev](https://fabgs.dev), construido con [Astro](https://astro.build) y publicado en GitHub Pages.

Los proyectos con demo (`/boids`, `/cronometro-ada`, `/guitar-tabs`, `/torneo-agentes-debate`) viven en sus propios repositorios y se sirven bajo este dominio como *project sites* de GitHub Pages.

## Desarrollo

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # genera dist/
npm run preview  # sirve dist/
```

## Estructura

```
src/
  config/site.ts        nombre, dominio, email, ruta del CV, redes sociales (añade aquí un enlace nuevo) y servicios externos (estadísticas, Search Console)
  data/projects.ts      proyectos de la portada: título, frase corta (summary) y descripción por idioma, destacado o no (featured), mi parte en los de equipo (role), demo opcional (live) y repositorios
  data/cv.ts            datos del CV: franja del hero, experiencia, formación, sobre mí y habilidades (solo datos públicos)
  assets/fabian.jpg     foto de "Sobre mí"; Astro la sirve en AVIF y WebP a varios tamaños
  assets/projects/      una imagen 16:10 por proyecto (<slug>.webp), la de su tarjeta
  i18n/ui.ts            idiomas del sitio, textos de la interfaz por idioma y los tipos Localized / LocalizedList
  i18n/utils.ts         utilidades de rutas con prefijo de idioma
  layouts/Base.astro    <head> (metadatos, datos para buscadores, tema, estadísticas), cabecera, pie y redirección por idioma
  components/           piezas con sus estilos propios (SiteHeader, Section, ProjectCard, ProjectIndex, Entries, Skills, ...)
  scripts/launches.ts   los lanzamientos de cohetes en pixel art de los márgenes (MarginField)
  scripts/theme.ts      modo claro u oscuro en uso y aviso de sus cambios
  pages/                una página por ruta e idioma; solo eligen componente e idioma
  styles/global.css     tokens de diseño, base y utilidades compartidas (rejilla, .label, .slashes)
```

La marca («fgs» con el cuadrado rojo) está en `src/components/Logo.astro`, que la pinta en la cabecera con los colores del modo en uso; `public/favicon.svg` es el mismo dibujo con sus colores fijos para cada modo del sistema, y `public/apple-touch-icon.png`, ese dibujo sobre papel a 180 px para los móviles.

`public/cv/` guarda el CV en PDF (el de LinkedIn, sin el teléfono); al cambiarlo, sustituye el fichero o actualiza `site.cv`. `public/og/` tiene la imagen que sale al compartir el enlace (1200×630, una por idioma).

La portada tiene siete secciones numeradas: hero con los botones de CV y email y la franja de datos, proyectos, experiencia, habilidades, formación, sobre mí y contacto. Cada sección usa `Section` (índice, título y ancla); la experiencia y la formación comparten el componente `Entries`.

Para añadir un proyecto: una entrada en `src/data/projects.ts`, con su imagen en `src/assets/projects/` si la tiene. Los destacados (`featured: true`) salen como tarjetas con captura y descripción; el resto, como filas del índice «Más proyectos» con su `summary`. Conviene dejar cuatro destacados, para que la rejilla quede par. Si tiene demo, `live` es su URL (relativa si vive bajo fabgs.dev, absoluta si no); sin `live`, la tarjeta entera enlaza al primer repositorio. Con varios repositorios, cada uno lleva su `label`. Para un puesto, un estudio o una tecnología nueva: una entrada en `src/data/cv.ts`. Para una página nueva: un componente en `components/` que use `Base` y un fichero por idioma (`pages/`, `pages/es/`, `pages/de/`) que lo renderice con su idioma. Los textos nuevos van a `src/i18n/ui.ts`, que obliga a definirlos en todos los idiomas.

## Libro de visitas

Se llega desde la cabecera, desde el botón de la sección de contacto y desde el pie (y, para quien la encuentre, por la puerta escondida de los márgenes). `/guestbook` (y `/es/guestbook`, `/de/guestbook`) usa [giscus](https://giscus.app): los mensajes son comentarios de una discusión de GitHub Discussions de este repositorio, y para escribir hay que iniciar sesión con GitHub. La configuración está en `giscus` de `src/config/site.ts`, y el tema en `src/giscus/`: `base.css` le pone la fuente Archivo y el estilo de la web, y `light.css` y `dark.css`, los colores de cada modo. Al compilar, `src/pages/giscus/[mode].css.ts` junta cada modo en un solo fichero (`/giscus/light.css` y `/giscus/dark.css`); la fuente está en `public/giscus/fonts/`. El widget pide el tema con su versión (`?v=…`, la de `giscus.themeVersion`, en [semver](https://semver.org)): súbela en cada cambio del tema (MAJOR si cambia por completo, MINOR si se añade algo, PATCH si se arregla algo) para que los navegadores no sigan usando la copia guardada. Chrome no deja que giscus.app cargue ese tema desde `localhost`, así que en `npm run dev` el widget puede salir con el aspecto de giscus; en fabgs.dev sale con el de la web. Mientras `categoryId` esté vacío, la página dice «En construcción».

Para activarlo: activa Discussions en el repositorio, crea la categoría «Libro de visitas» con formato *Announcement* (así solo giscus abre la discusión y los demás comentan), instala la [app de giscus](https://github.com/apps/giscus) en este repositorio y copia el `data-category-id` que da giscus.app en `categoryId`. Los mensajes se moderan desde la propia discusión en GitHub.

## Márgenes y cohetes

En pantallas anchas (más de 1600 px), los márgenes llevan una retícula de puntos y cuadrados rojos (`MarginField`). En la portada, uno es la puerta escondida al libro de visitas. De vez en cuando (el primero a los 10-20 s y luego cada 30-60 s), un astronauta en pixel art monta un cohete en un cuadrado; el cohete despega, abre el paracaídas en el apogeo y aterriza en otro cuadrado del mismo margen, elegido al azar, y el siguiente lanzamiento sale de ahí. El vuelo sigue un modelo físico sencillo que se calcula antes de despegar y se reproduce como una sola animación (`src/scripts/launches.ts`). Con «reducir movimiento» no se lanza nada. Para verlos sin esperar, añade `?cohetes` a la URL.

## Idiomas

El sitio está en inglés por defecto (`/`), en español en `/es/` y en alemán en `/de/`. En la primera visita a `/`, un script redirige a la versión del idioma del navegador si el sitio la tiene. El selector de la cabecera es un desplegable (`LangSwitch`): guarda la elección en `localStorage`, que tiene prioridad sobre el idioma del navegador.

Para añadir un idioma: una entrada en `languages` y en `locales` y su bloque de textos en `src/i18n/ui.ts`; el locale en `astro.config.mjs` (en `i18n` y en `sitemap`); sus dos páginas en `src/pages/<idioma>/`; y sus textos en `src/data/` (TypeScript señala cada uno que falte: `npx tsc --noEmit`). La imagen al compartir (`public/og/`) solo existe en inglés y en español; los demás idiomas usan la inglesa hasta que tengan la suya (`ogLangs` en `Base.astro`).

## Modo claro y oscuro

Sin elección, la web sigue al sistema. El botón de la cabecera (`ThemeToggle`) cambia de modo y lo recuerda en `localStorage`; un script en el `<head>` lo aplica antes de pintar (`<html data-theme>`), para que no parpadee. Si el modo elegido coincide con el del sistema, se borra la elección y se vuelve a seguir al sistema. Los colores están en `src/styles/global.css`; el widget del libro de visitas cambia con la web (`src/scripts/theme.ts`).

## Buscadores y estadísticas

Para que Google asocie el nombre completo con el sitio, cada página lleva el nombre en el `<title>`, datos estructurados de schema.org (`Person` y `WebSite`, con GitHub y LinkedIn en `sameAs`) y las alternativas por idioma (`hreflang`). Al compilar se genera `sitemap-index.xml` (`@astrojs/sitemap`), y `public/robots.txt` apunta a él.

- **Google Search Console**: da de alta `fabgs.dev` en [search.google.com/search-console](https://search.google.com/search-console). Con una propiedad de dominio se verifica con un registro TXT en el DNS; con una de prefijo de URL (`https://fabgs.dev/`), con la etiqueta HTML, cuyo `content` va en `services.googleSiteVerification` de `src/config/site.ts`. Después, envía `https://fabgs.dev/sitemap-index.xml` en «Sitemaps» y pide la indexación de la portada en «Inspección de URLs».
- **GoatCounter**: estadísticas de visitas sin cookies. Crea la cuenta en [goatcounter.com](https://www.goatcounter.com) y pon su código (el `micodigo` de `micodigo.goatcounter.com`) en `services.goatcounter`. Con el valor vacío no se carga nada. No cuenta las visitas a `localhost`.

## Despliegue

Cada push a `master` ejecuta `.github/workflows/deploy.yml`, que construye el sitio y lo publica en Pages. Los PRs solo ejecutan el build como comprobación.

## Licencia

El código se publica con la [licencia MIT](LICENSE). Los textos sobre mí (biografía, experiencia, formación y descripciones de proyectos), la foto y el CV no entran en ella, y la fuente Archivo tiene su propia licencia OFL; consulta [NOTICE](NOTICE).
