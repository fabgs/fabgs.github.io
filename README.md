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
  config/site.ts        nombre, dominio, email, ruta del CV y redes sociales (añade aquí un enlace nuevo)
  data/projects.ts      proyectos de la portada: título, frase corta (summary) y descripción por idioma, destacado o no (featured), mi parte en los de equipo (role), demo opcional (live) y repositorios
  data/cv.ts            datos del CV: franja del hero, experiencia, formación, sobre mí y habilidades (solo datos públicos)
  assets/fabian.jpg     foto de "Sobre mí"; Astro la sirve en AVIF y WebP a varios tamaños
  assets/projects/      una imagen 16:10 por proyecto (<slug>.webp), la de su tarjeta
  i18n/ui.ts            textos de la interfaz por idioma y los tipos Localized / LocalizedList
  i18n/utils.ts         utilidades de rutas con prefijo de idioma
  layouts/Base.astro    <head>, cabecera, pie y redirección por idioma
  components/           piezas con sus estilos propios (SiteHeader, Section, ProjectCard, ProjectIndex, Entries, Skills, ...)
  scripts/launches.ts   los lanzamientos de cohetes en pixel art de los márgenes (MarginField)
  pages/                una página por ruta e idioma; solo eligen componente e idioma
  styles/global.css     tokens de diseño, base y utilidades compartidas (rejilla, .label, .slashes)
```

`public/cv/` guarda el CV en PDF (el de LinkedIn, sin el teléfono); al cambiarlo, sustituye el fichero o actualiza `site.cv`. `public/og/` tiene la imagen que sale al compartir el enlace (1200×630, una por idioma).

La portada tiene siete secciones numeradas: hero con los botones de CV y email y la franja de datos, proyectos, experiencia, habilidades, formación, sobre mí y contacto. Cada sección usa `Section` (índice, título y ancla); la experiencia y la formación comparten el componente `Entries`.

Para añadir un proyecto: una entrada en `src/data/projects.ts`, con su imagen en `src/assets/projects/` si la tiene. Los destacados (`featured: true`) salen como tarjetas con captura y descripción; el resto, como filas del índice «Más proyectos» con su `summary`. Conviene dejar cuatro destacados, para que la rejilla quede par. Si tiene demo, `live` es su URL (relativa si vive bajo fabgs.dev, absoluta si no); sin `live`, la tarjeta entera enlaza al primer repositorio. Con varios repositorios, cada uno lleva su `label`. Para un puesto, un estudio o una tecnología nueva: una entrada en `src/data/cv.ts`. Para una página nueva: un componente en `components/` que use `Base` y dos ficheros en `pages/` y `pages/es/` que lo rendericen con su idioma. Los textos nuevos van a `src/i18n/ui.ts`, que obliga a definirlos en todos los idiomas.

## Libro de visitas

`/guestbook` (y `/es/guestbook`) usa [giscus](https://giscus.app): los mensajes son comentarios de una discusión de GitHub Discussions de este repositorio, y para escribir hay que iniciar sesión con GitHub. La configuración está en `giscus` de `src/config/site.ts`, y el tema en `src/giscus/`: `base.css` le pone la fuente Archivo y el estilo de la web, y `light.css` y `dark.css`, los colores de cada modo. Al compilar, `src/pages/giscus/[mode].css.ts` junta cada modo en un solo fichero (`/giscus/light.css` y `/giscus/dark.css`); la fuente está en `public/giscus/fonts/`. El widget pide el tema con su versión (`?v=…`, la de `giscus.themeVersion`, en [semver](https://semver.org)): súbela en cada cambio del tema (MAJOR si cambia por completo, MINOR si se añade algo, PATCH si se arregla algo) para que los navegadores no sigan usando la copia guardada. Chrome no deja que giscus.app cargue ese tema desde `localhost`, así que en `npm run dev` el widget puede salir con el aspecto de giscus; en fabgs.dev sale con el de la web. Mientras `categoryId` esté vacío, la página dice «En construcción».

Para activarlo: activa Discussions en el repositorio, crea la categoría «Libro de visitas» con formato *Announcement* (así solo giscus abre la discusión y los demás comentan), instala la [app de giscus](https://github.com/apps/giscus) en este repositorio y copia el `data-category-id` que da giscus.app en `categoryId`. Los mensajes se moderan desde la propia discusión en GitHub.

## Márgenes y cohetes

En pantallas anchas (más de 1600 px), los márgenes llevan una retícula de puntos y cuadrados rojos (`MarginField`). En la portada, uno es la puerta escondida al libro de visitas. De vez en cuando (el primero a los 10-20 s y luego cada 30-60 s), un astronauta en pixel art monta un cohete en un cuadrado; el cohete despega, abre el paracaídas en el apogeo y aterriza en otro cuadrado del mismo margen, elegido al azar, y el siguiente lanzamiento sale de ahí. El vuelo sigue un modelo físico sencillo que se calcula antes de despegar y se reproduce como una sola animación (`src/scripts/launches.ts`). Con «reducir movimiento» no se lanza nada. Para verlos sin esperar, añade `?cohetes` a la URL.

## Idiomas

El sitio está en inglés por defecto (`/`) y en español en `/es/`. En la primera visita a `/`, un script redirige a `/es/` si el navegador está en español. El selector EN/ES de la cabecera guarda la elección en `localStorage` y tiene prioridad sobre el idioma del navegador.

## Despliegue

Cada push a `master` ejecuta `.github/workflows/deploy.yml`, que construye el sitio y lo publica en Pages. Los PRs solo ejecutan el build como comprobación.

## Licencia

El código se publica con la [licencia MIT](LICENSE). Los textos sobre mí (biografía, experiencia, formación y descripciones de proyectos), la foto y el CV no entran en ella, y la fuente Archivo tiene su propia licencia OFL; consulta [NOTICE](NOTICE).
