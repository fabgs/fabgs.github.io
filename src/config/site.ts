/**
 * Datos del sitio que no dependen del idioma.
 * Para añadir una red social basta con añadir una entrada a `socialLinks`.
 */
export const site = {
  name: 'Fabián Godoy',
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
} as const;

export interface SocialLink {
  label: string;
  href: string;
}

export const socialLinks: SocialLink[] = [
  { label: 'GitHub', href: 'https://github.com/fabgs' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/fabian-godoy-silvestre' },
];
