/**
 * Datos del sitio que no dependen del idioma.
 * Para añadir una red social basta con añadir una entrada a `socialLinks`.
 */
export const site = {
  name: 'Fabián Godoy',
  /** Nombre completo: el que va en el <title>, el pie y los datos para buscadores */
  fullName: 'Fabián Godoy Silvestre',
  domain: 'fabgs.dev',
  url: 'https://fabgs.dev',
  repo: 'https://github.com/fabgs/fabgs.github.io',
  email: 'fabgodsil@gmail.com',
  /** CV en PDF, servido desde public/cv/ (el mismo que en LinkedIn) */
  cv: '/cv/CV_Fabian_Godoy_Silvestre.pdf',
} as const;

/**
 * Libro de visitas con giscus (https://giscus.app): cada mensaje es un
 * comentario de una discusión de GitHub Discussions de este repositorio.
 * Mientras `categoryId` esté vacío, la página dice «En construcción».
 * Los dos IDs salen de giscus.app al escribir el repositorio y la categoría.
 */
export const giscus = {
  repo: 'fabgs/fabgs.github.io',
  repoId: 'R_kgDOURIRig',
  category: 'Libro de visitas',
  categoryId: 'DIC_kwDOURIRis4DMb1F',
  /** Una sola discusión para todos los idiomas */
  term: 'libro-de-visitas',
  /**
   * Versión del tema del widget (src/giscus/), en semver (https://semver.org):
   * MAJOR si cambia por completo, MINOR si se añade algo y PATCH si se arregla
   * algo. Va en la URL del tema (/giscus/<modo>.css?v=…): súbela en cada
   * cambio del tema para que los navegadores descarguen el nuevo en vez de
   * usar el que tienen guardado.
   *
   * 1.0.0 colores de la web · 1.1.0 fuente Archivo y estilo de la web,
   * sin reacciones a la discusión · 1.1.1 sin la flecha de upvotes
   */
  themeVersion: '1.1.1',
} as const;

/**
 * Servicios externos opcionales. Con el valor vacío, no se añade nada a la página.
 */
export const services = {
  /**
   * Estadísticas de visitas con GoatCounter (https://www.goatcounter.com), sin
   * cookies. Es el código de la cuenta: el «micodigo» de micodigo.goatcounter.com.
   */
  goatcounter: 'fabgs',
  /**
   * Verificación de Google Search Console por etiqueta HTML: el valor de
   * `content` de la etiqueta <meta name="google-site-verification"> que da
   * Google. Con la verificación por DNS no hace falta.
   */
  googleSiteVerification: '',
} as const;

export interface SocialLink {
  label: string;
  href: string;
}

export const socialLinks: SocialLink[] = [
  { label: 'GitHub', href: 'https://github.com/fabgs' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/fabian-godoy-silvestre' },
];
