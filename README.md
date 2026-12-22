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
  scripts/space/        el espacio en pixel art de los márgenes (MarginField): la escena, la física, los planetas y los sprites
  scripts/theme.ts      modo claro u oscuro en uso y aviso de sus cambios
  pages/                una página por ruta e idioma; solo eligen componente e idioma
  styles/global.css     tokens de diseño, base y utilidades compartidas (rejilla, .label, .slashes)
```

La marca («fgs» con el cuadrado rojo) está en `src/components/Logo.astro`, que la pinta en la cabecera con los colores del modo en uso; `public/favicon.svg` es el mismo dibujo en tinta sobre una ficha de papel, para que se distinga en pestañas claras y oscuras (el `?v=` del enlace en `Base.astro` se sube al cambiarlo, para que los navegadores no sigan con el anterior), y `public/apple-touch-icon.png`, ese dibujo sobre papel a 180 px para los móviles.

`public/cv/` guarda el CV en PDF (el de LinkedIn, sin el teléfono); al cambiarlo, sustituye el fichero o actualiza `site.cv`. `public/og/` tiene la imagen que sale al compartir el enlace (1200×630, una por idioma).

La portada tiene siete secciones numeradas: hero con los botones de CV y email y la franja de datos, proyectos, experiencia, habilidades, formación, sobre mí y contacto. Cada sección usa `Section` (índice, título y ancla); la experiencia y la formación comparten el componente `Entries`.

Para añadir un proyecto: una entrada en `src/data/projects.ts`, con su imagen en `src/assets/projects/` si la tiene. Los destacados (`featured: true`) salen como tarjetas con captura y descripción; el resto, como filas del índice «Más proyectos» con su `summary`. Conviene dejar cuatro destacados, para que la rejilla quede par. Si tiene demo, `live` es su URL (relativa si vive bajo fabgs.dev, absoluta si no); sin `live`, la tarjeta entera enlaza al primer repositorio. Con varios repositorios, cada uno lleva su `label`. Para un puesto, un estudio o una tecnología nueva: una entrada en `src/data/cv.ts`. Para una página nueva: un componente en `components/` que use `Base` y un fichero por idioma (`pages/`, `pages/es/`, `pages/de/`) que lo renderice con su idioma. Los textos nuevos van a `src/i18n/ui.ts`, que obliga a definirlos en todos los idiomas.

## Libro de visitas

Se llega desde la cabecera, desde el botón de la sección de contacto, desde el pie y por la puerta roja que hay a la derecha del nombre en la portada. `/guestbook` (y `/es/guestbook`, `/de/guestbook`) usa [giscus](https://giscus.app): los mensajes son comentarios de una discusión de GitHub Discussions de este repositorio, y para escribir hay que iniciar sesión con GitHub. La configuración está en `giscus` de `src/config/site.ts`, y el tema en `src/giscus/`: `base.css` le pone la fuente Archivo y el estilo de la web, y `light.css` y `dark.css`, los colores de cada modo. Al compilar, `src/pages/giscus/[mode].css.ts` junta cada modo en un solo fichero (`/giscus/light.css` y `/giscus/dark.css`); la fuente está en `public/giscus/fonts/`. El widget pide el tema con su versión (`?v=…`, la de `giscus.themeVersion`, en [semver](https://semver.org)): súbela en cada cambio del tema (MAJOR si cambia por completo, MINOR si se añade algo, PATCH si se arregla algo) para que los navegadores no sigan usando la copia guardada. Chrome no deja que giscus.app cargue ese tema desde `localhost`, así que en `npm run dev` el widget puede salir con el aspecto de giscus; en fabgs.dev sale con el de la web. Mientras `categoryId` esté vacío, la página dice «En construcción».

Para activarlo: activa Discussions en el repositorio, crea la categoría «Libro de visitas» con formato *Announcement* (así solo giscus abre la discusión y los demás comentan), instala la [app de giscus](https://github.com/apps/giscus) en este repositorio y copia el `data-category-id` que da giscus.app en `categoryId`. Los mensajes se moderan desde la propia discusión en GitHub.

## El espacio de los márgenes

En pantallas anchas (a partir de 1600 px), los márgenes que quedan a los lados de la columna son un trozo de espacio en pixel art (`MarginField` y `src/scripts/space/`). En el móvil y en pantallas normales no existe. Todo lo que se mueve lo hace por física, sin animaciones grabadas:

- **Planetas.** Seis sistemas por margen, de varios tamaños. La mayoría van solos; unos pocos tienen compañero (una luna, un planeta doble) y giran uno alrededor del otro por su gravedad. Dos tienen un satélite en órbita, que pasa por delante y por detrás. No están quietos: van por dos carriles que se cruzan, los grandes por el de fuera y los pequeños junto a la columna, en sentido contrario. Es lo que se vería desde un punto que gira entre dos órbitas vecinas alrededor de una estrella lejana: la de dentro adelanta y la de fuera se retrasa. Y como ninguna órbita es un círculo perfecto, cada planeta dibuja además su epiciclo, una elipse el doble de alta que de ancha: se acerca y se aleja, corre y se frena, cada uno con su tamaño y a su ritmo (la solución de las ecuaciones de Hill, en `stepBodies`). El que sale de la vista por un extremo vuelve a entrar por el otro. Dos licencias: todos los planetas de un carril avanzan de media igual de deprisa aunque no vayan por la misma línea, para que no se alcancen, y al cohete no se le aplica el giro del marco, porque sus vuelos duran segundos. En los márgenes estrechos las parejas se juntan para que quepan los dos carriles.
- **Cohete.** Hay uno por margen. Un astronauta lo monta, despega y vuela: la gravedad de todos los planetas curva su trayectoria, el aire del planeta de destino hincha el paracaídas y se posa balanceándose. Antes de despegar se simulan cientos de lanzamientos (inclinación y segundos de motor) con la misma física, con los planetas moviéndose, se clasifican por tipo de ruta y se sortea cuál volar: directa a otro planeta, con la asistencia de un planeta por el que pasa cerca, una gira junto a varios, o ida y vuelta rodeando otro planeta. Si su planeta está a punto de salirse de la vista, se va antes a otro. Guiño a Lucentum.
- **CanSat.** En uno de cada tres vuelos, más o menos, el cohete lleva un CanSat (un satélite del tamaño de una lata de refresco): lo suelta poco antes de entrar en el aire del planeta de llegada, baja con su propio paracaídas, más despacio que el cohete, y se queda un rato en el suelo con la baliza encendida.
- **Telemetría.** Al pasar el ratón por encima del cohete salen sus datos: en vuelo, el tipo de ruta, y la altura y la velocidad respecto al planeta que más tira de él (en píxeles del dibujo y píxeles por segundo); en tierra, la cuenta atrás.
- **El cielo de verdad** (`sky.ts`). Las estrellas no son puntos al azar: son las 1630 más brillantes de todo el cielo, del Yale Bright Star Catalog (`stars.ts`, generado a partir del catálogo), con su brillo y, las más brillantes, su color. Están como se encuentran sobre el visitante en el momento de cargar la página, sea de día o de noche. El sitio no se pide: es la ciudad que da nombre a la zona horaria del navegador, con sus coordenadas de la base de datos de la IANA (`zones.ts`), y no se envía a ninguna parte. Cada margen es el trozo de cielo que queda a un lado del meridiano, en una proyección (la azimutal equivalente de Lambert) que lo llena entero y reparte las estrellas por igual; solo en márgenes enormes, con la página muy alejada, se añaden unas pocas tenues de relleno. En el hemisferio norte se mira al sur: arriba, la Polar; en el margen izquierdo, lo que queda hacia el este, y en el derecho, hacia el oeste. En el hemisferio sur se mira al norte y todo sale al revés, también la Luna. Al cargar la página están donde les toca; luego el fondo se desplaza, y las más débiles, que van en una capa más lenta, se van quedando atrás. La Luna del planeta azul se pinta con la fase que tiene ese día. Y en las noches de las grandes lluvias de estrellas (Cuadrántidas, Líridas, Eta y Delta Acuáridas, Perseidas, Oriónidas, Leónidas, Gemínidas y Úrsidas), si se ven desde esa latitud, caen más fugaces sueltas, la lluvia lleva hasta seis veces más papeletas en el sorteo y, cuando sale, se ve su nombre; sus fugaces se alejan del radiante, el punto real del cielo del que parecen salir. Son cuentas sencillas, sin efemérides: la fase sale del mes lunar medio (puede irse medio día) y las lluvias, de la fecha habitual de su máximo, sin mirar si el radiante ha salido ya a esa hora. Con `?fecha=AAAA-MM-DD` en la URL se ve el cielo de otro día a las once de la noche, y con `?zona=Australia/Sydney`, el de otra zona horaria.
- **El panel de la «i».** Bajo el botón de pausa hay otro que abre un panel con lo que hay de verdad en ese cielo: de qué ciudad y hora es, la fase de la Luna y la lluvia de estrellas que toca o la próxima. Es un popover del navegador, sin JavaScript para abrirlo y cerrarlo; `info.ts` solo rellena los datos en los textos de `ui.ts`.
- **Profundidad.** El espacio no es plano: lo que llega viene del fondo, pasa por detrás o por delante de los planetas y se ve más pequeño cuanto más lejos está. El fondo son capas que se desplazan solas a distinta velocidad, y también al hacer scroll: el cielo, dos capas de estrellas, unos planetas lejanos y un gigante en penumbra.
- **El borde.** Donde el espacio toca la columna, la página lo muerde con dientes cuadrados en pixel art, del color de la sección que haya a esa altura.
- **Pixel art de verdad.** Todo se dibuja sobre la misma rejilla, también lo que gira: el cohete, el astronauta, la vaca y el CanSat se mueven de píxel en píxel y su dibujo se gira sobre la rejilla de 15 en 15 grados (`rotate` en `sprites.ts`), en vez de girar los píxeles.
- **Visitas.** Siempre hay algún asteroide y alguna estrella fugaz. Lo demás sale de un sorteo cada 12–30 segundos, con más o menos papeletas según lo raro que sea (la tabla `EVENTS` de `scene.ts`):

  | Evento | Nombre | Papeletas |
  | --- | --- | --- |
  | Un cometa que viene del fondo | `comet` | 22 |
  | Lluvia de estrellas fugaces | `shower` | 18 |
  | El platillo del gato alienígena, que se lleva una vaca del planeta azul. Si se asusta a medias, la vaca baja en paracaídas | `ufo` | 16 |
  | Una nave de caza que llega de un salto, se para y vuelve a saltar | `fighter` | 14 |
  | Un enjambre de asteroides | `swarm` | 10 |
  | Una bandada de bichos que cruza en grupo esquivando los planetas. Nadie la dirige: cada uno solo se aparta, se arrima y ajusta el rumbo a los que tiene cerca (*boids*) | `flock` | 10 |
  | Un asteroide de oro | `gold` | 5 |
  | Tres platillos en formación, muy lejos | `convoy` | 3 |
  | Una escuadrilla de tres naves de caza | `squadron` | 3 |
  | Una estrella del fondo que estalla | `supernova` | 0,5 |
  | Un asteroide con una rosa, guiño a «El principito» | `rose` | 0,25 |

Cada visita es distinta: hacia dónde va cada carril, el orden y el sitio de los planetas, sus epiciclos, las rutas del cohete y lo que toca en el sorteo cambian en cada carga; y el cielo, con el momento y el sitio.

Con el ratón: un clic en un planeta manda allí el cohete (en el suyo, lo hace despegar), un clic rompe un asteroide y otro espanta al platillo, a las naves o a la bandada, que se dispersa y se vuelve a juntar. El botón de arriba a la derecha pausa la animación y recuerda la elección; con «reducir movimiento» empieza pausada. Para verlo todo sin esperar, añade `?cohetes` a la URL; para ver solo un evento, su nombre: `?cohetes=supernova`.

Dónde está cada cosa: `flight.ts`, la física (gravedad, motor, paracaídas, órbitas, carriles y la búsqueda del lanzamiento); `planets.ts`, qué planetas hay en cada margen, por qué carril van y cómo se pintan; `sky.ts`, `stars.ts` y `zones.ts`, el cielo de verdad; `info.ts`, el panel de la «i»; `sprites.ts`, los dibujos del cohete, el platillo y demás, y las letras de los rótulos; `scene.ts`, la escena que lo junta todo y lo dibuja. El script solo se descarga en las pantallas en las que hay márgenes.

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
