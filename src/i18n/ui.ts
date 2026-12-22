/**
 * Idiomas del sitio, con su nombre en el propio idioma (lo que muestra el
 * selector). Para añadir uno: una entrada aquí y en `locales`, su bloque en
 * `ui`, sus textos en src/data (TypeScript avisa de cada uno que falte), el
 * locale en astro.config.mjs y sus dos páginas en src/pages/<idioma>/.
 */
export const languages = {
  en: 'English',
  es: 'Español',
  de: 'Deutsch',
} as const;

export type Lang = keyof typeof languages;

export const defaultLang: Lang = 'en';

/** Código de idioma y región de cada idioma, para Open Graph (og:locale) */
export const locales: Record<Lang, string> = {
  en: 'en_US',
  es: 'es_ES',
  de: 'de_DE',
};

/** Un texto en cada idioma; lo usan los ficheros de src/data */
export type Localized = Record<Lang, string>;
/** Una lista de textos en cada idioma (viñetas) */
export type LocalizedList = Record<Lang, string[]>;

export const ui = {
  en: {
    /** Lo que sigue al nombre en el <title> de la portada: es lo que enseña Google */
    'meta.role': 'Software Engineer (Backend)',
    'meta.description':
      'Fabián Godoy Silvestre, software engineer from Alicante, Spain. Computer Science Engineering graduate from the University of Alicante: projects, experience and skills.',
    'meta.ogAlt': 'Fabián Godoy, software engineer: name, photo and fabgs.dev',
    'nav.projects': 'Projects',
    'nav.experience': 'Experience',
    'nav.about': 'About',
    'nav.contact': 'Contact',
    'nav.language': 'Language',
    'nav.theme': 'Switch between light and dark mode',
    'hero.index': '01 — Portfolio',
    'hero.tagline':
      'Software engineer, backend-leaning. Computer Science Engineering graduate from the University of Alicante, with a six-month internship shipping production mobile and web features.',
    'hero.cv': 'Download CV',
    'hero.email': 'Email me',
    'projects.index': '02 — Index',
    'projects.title': 'Projects',
    'projects.more': 'More projects',
    'card.open': 'Open →',
    'card.code': 'Code →',
    'card.role': 'My part',
    'experience.index': '03 — Work',
    'experience.title': 'Experience',
    'skills.index': '04 — Stack',
    'skills.title': 'Skills',
    'skills.coursework': 'Coursework',
    'education.index': '05 — Studies',
    'education.title': 'Education',
    'about.index': '06 — Profile',
    'about.title': 'About me',
    'about.photo': 'Fabián Godoy in front of the Palace of Westminster, London',
    'contact.index': '07 — Contact',
    'contact.title': "Let's talk",
    'contact.text':
      "I'm looking for a junior software engineering role, preferably on the backend. Write to me by email or on LinkedIn.",
    'contact.cv': 'CV (PDF)',
    'contact.guestbook': 'Sign the guestbook',
    'guestbook.title': 'Guestbook',
    /** Titular grande; admite "\n" para forzar el salto de línea */
    'guestbook.heading': 'Guestbook',
    'guestbook.wip': 'Work in progress.',
    'guestbook.soon':
      'Soon you will be able to sign in with GitHub and leave a message here. Come back in a while.',
    'guestbook.intro': 'Passing by? Sign in with GitHub and leave a message.',
    'guestbook.note':
      'Messages are stored as a public GitHub Discussion in the repository of this site, through giscus.',
    'guestbook.back': '← Back to portfolio',
    'space.pause': 'Pause the animation',
    'space.play': 'Play the animation',
    'space.info': 'About this sky',
    'space.title': 'This sky is real',
    'space.stars': 'Stars',
    /** Los {huecos} de estos textos los rellena src/scripts/space/info.ts */
    'space.starsText':
      'The 1,630 brightest stars from an astronomical catalogue, placed as they were above {city} when the page loaded ({date}). They are up there in the daytime too.',
    'space.starsTextNoCity':
      'The 1,630 brightest stars from an astronomical catalogue, placed as they were above you when the page loaded ({date}). They are up there in the daytime too.',
    'space.privacy': 'The city comes from your browser’s time zone. This site does not ask for your location.',
    'space.moon': 'Moon',
    'space.moonText': 'The blue planet’s moon shows the real phase: {phase}.',
    /** Las ocho fases, de la nueva a la menguante, separadas por | */
    'space.moonPhases':
      'new|waxing crescent|first quarter|waxing gibbous|full|waning gibbous|last quarter|waning crescent',
    'space.meteors': 'Shooting stars',
    'space.meteorsNow':
      'The {name} are active now, so more of them fall, streaking away from their real point in the sky.',
    'space.meteorsNext': 'Next shower visible from your latitude: the {name}, around {date}.',
    'space.try': 'Try it',
    'space.tryText':
      'The planets are made up, but the rocket really flies on simulated gravity. Click a planet to send it there, or hover over the rocket to see its data. Asteroids break, and the flying saucer scares easily.',
    'footer.made': 'Built with',
    'footer.source': 'Source',
  },
  es: {
    'meta.role': 'Ingeniero de software (Backend)',
    'meta.description':
      'Fabián Godoy Silvestre, ingeniero de software de Alicante. Graduado en Ingeniería Informática por la Universidad de Alicante: proyectos, experiencia y habilidades.',
    'meta.ogAlt': 'Fabián Godoy, ingeniero de software: nombre, foto y fabgs.dev',
    'nav.projects': 'Proyectos',
    'nav.experience': 'Experiencia',
    'nav.about': 'Sobre mí',
    'nav.contact': 'Contacto',
    'nav.language': 'Idioma',
    'nav.theme': 'Cambiar entre modo claro y oscuro',
    'hero.index': '01 — Portfolio',
    'hero.tagline':
      'Ingeniero de software con preferencia por el backend. Graduado en Ingeniería Informática por la Universidad de Alicante, con seis meses de prácticas sacando a producción funcionalidades móviles y web.',
    'hero.cv': 'Descargar CV',
    'hero.email': 'Escríbeme',
    'projects.index': '02 — Índice',
    'projects.title': 'Proyectos',
    'projects.more': 'Más proyectos',
    'card.open': 'Abrir →',
    'card.code': 'Código →',
    'card.role': 'Mi parte',
    'experience.index': '03 — Trabajo',
    'experience.title': 'Experiencia',
    'skills.index': '04 — Stack',
    'skills.title': 'Habilidades',
    'skills.coursework': 'En la carrera',
    'education.index': '05 — Estudios',
    'education.title': 'Formación',
    'about.index': '06 — Perfil',
    'about.title': 'Sobre mí',
    'about.photo': 'Fabián Godoy frente al Palacio de Westminster, en Londres',
    'contact.index': '07 — Contacto',
    'contact.title': 'Hablamos',
    'contact.text':
      'Busco un puesto de ingeniero de software junior, a ser posible en backend. Escríbeme por email o por LinkedIn.',
    'contact.cv': 'CV (PDF)',
    'contact.guestbook': 'Firma el libro de visitas',
    'guestbook.title': 'Libro de visitas',
    'guestbook.heading': 'Libro de\nvisitas',
    'guestbook.wip': 'En construcción.',
    'guestbook.soon':
      'Pronto podrás iniciar sesión con GitHub y dejar aquí un mensaje. Vuelve dentro de un tiempo.',
    'guestbook.intro': '¿Has pasado por aquí? Inicia sesión con GitHub y deja un mensaje.',
    'guestbook.note':
      'Los mensajes se guardan como una discusión pública de GitHub en el repositorio de esta web, a través de giscus.',
    'guestbook.back': '← Volver al portfolio',
    'space.pause': 'Pausar la animación',
    'space.play': 'Reanudar la animación',
    'space.info': 'Sobre este cielo',
    'space.title': 'Este cielo es de verdad',
    'space.stars': 'Estrellas',
    'space.starsText':
      'Las 1630 más brillantes de un catálogo astronómico, colocadas como estaban sobre {city} al cargar la página ({date}). De día también están ahí.',
    'space.starsTextNoCity':
      'Las 1630 más brillantes de un catálogo astronómico, colocadas como estaban sobre ti al cargar la página ({date}). De día también están ahí.',
    'space.privacy': 'La ciudad sale de la zona horaria de tu navegador. Esta web no pide tu ubicación.',
    'space.moon': 'Luna',
    'space.moonText': 'La del planeta azul tiene la fase real: {phase}.',
    'space.moonPhases':
      'nueva|creciente|cuarto creciente|gibosa creciente|llena|gibosa menguante|cuarto menguante|menguante',
    'space.meteors': 'Estrellas fugaces',
    'space.meteorsNow': 'Es época de {name}: caen más, y salen de su punto real del cielo.',
    'space.meteorsNext': 'La próxima lluvia que se ve desde tu latitud: {name}, hacia el {date}.',
    'space.try': 'Pruébalo',
    'space.tryText':
      'Los planetas son inventados, pero el cohete vuela de verdad con gravedad simulada. Haz clic en un planeta para mandarlo allí, o pasa el ratón por encima del cohete para ver sus datos. Los asteroides se rompen y el platillo se asusta.',
    'footer.made': 'Hecho con',
    'footer.source': 'Código fuente',
  },
  de: {
    'meta.role': 'Software Engineer (Backend)',
    'meta.description':
      'Fabián Godoy Silvestre, Software Engineer aus Alicante, Spanien. Informatik-Absolvent der Universität Alicante: Projekte, Berufserfahrung und Kenntnisse.',
    'meta.ogAlt': 'Fabián Godoy, Software Engineer: Name, Foto und fabgs.dev',
    'nav.projects': 'Projekte',
    'nav.experience': 'Erfahrung',
    'nav.about': 'Über mich',
    'nav.contact': 'Kontakt',
    'nav.language': 'Sprache',
    'nav.theme': 'Zwischen hellem und dunklem Modus wechseln',
    'hero.index': '01 — Portfolio',
    'hero.tagline':
      'Software Engineer mit Schwerpunkt Backend. Informatik-Absolvent der Universität Alicante, mit einem sechsmonatigen Praktikum, in dem ich Mobile- und Web-Features in Produktion gebracht habe.',
    'hero.cv': 'Lebenslauf herunterladen',
    'hero.email': 'E-Mail schreiben',
    'projects.index': '02 — Index',
    'projects.title': 'Projekte',
    'projects.more': 'Weitere Projekte',
    'card.open': 'Öffnen →',
    'card.code': 'Code →',
    'card.role': 'Mein Anteil',
    'experience.index': '03 — Arbeit',
    'experience.title': 'Berufserfahrung',
    'skills.index': '04 — Stack',
    'skills.title': 'Kenntnisse',
    'skills.coursework': 'Im Studium',
    'education.index': '05 — Studium',
    'education.title': 'Ausbildung',
    'about.index': '06 — Profil',
    'about.title': 'Über mich',
    'about.photo': 'Fabián Godoy vor dem Palace of Westminster in London',
    'contact.index': '07 — Kontakt',
    'contact.title': 'Ins Gespräch kommen',
    'contact.text':
      'Ich suche eine Stelle als Junior Software Engineer, am liebsten im Backend. Am besten erreichbar bin ich per E-Mail oder über LinkedIn.',
    'contact.cv': 'Lebenslauf (PDF)',
    'contact.guestbook': 'Ins Gästebuch schreiben',
    'guestbook.title': 'Gästebuch',
    'guestbook.heading': 'Gästebuch',
    'guestbook.wip': 'In Arbeit.',
    'guestbook.soon':
      'Bald kann man sich hier mit GitHub anmelden und eine Nachricht hinterlassen. Bis demnächst.',
    'guestbook.intro': 'Auf der Durchreise? Mit GitHub anmelden und eine Nachricht hinterlassen.',
    'guestbook.note':
      'Die Nachrichten werden über giscus als öffentliche GitHub-Diskussion im Repository dieser Website gespeichert.',
    'guestbook.back': '← Zurück zum Portfolio',
    'space.pause': 'Animation anhalten',
    'space.play': 'Animation fortsetzen',
    'space.info': 'Über diesen Himmel',
    'space.title': 'Dieser Himmel ist echt',
    'space.stars': 'Sterne',
    'space.starsText':
      'Die 1630 hellsten Sterne aus einem astronomischen Katalog, so angeordnet, wie sie beim Laden der Seite über {city} standen ({date}). Auch tagsüber sind sie da.',
    'space.starsTextNoCity':
      'Die 1630 hellsten Sterne aus einem astronomischen Katalog, so angeordnet, wie sie beim Laden der Seite am Himmel standen ({date}). Auch tagsüber sind sie da.',
    'space.privacy':
      'Die Stadt ergibt sich aus der Zeitzone des Browsers. Diese Website fragt keinen Standort ab.',
    'space.moon': 'Mond',
    'space.moonText': 'Der Mond des blauen Planeten zeigt die echte Phase: {phase}.',
    'space.moonPhases':
      'Neumond|zunehmende Sichel|erstes Viertel|zunehmender Dreiviertelmond|Vollmond|abnehmender Dreiviertelmond|letztes Viertel|abnehmende Sichel',
    'space.meteors': 'Sternschnuppen',
    'space.meteorsNow':
      'Gerade sind die {name} aktiv: Es fallen mehr, und sie kommen von ihrem echten Punkt am Himmel.',
    'space.meteorsNext':
      'Der nächste Sternschnuppenstrom, der von dieser Breite aus zu sehen ist: {name}, um den {date}.',
    'space.try': 'Ausprobieren',
    'space.tryText':
      'Die Planeten sind erfunden, aber die Rakete fliegt wirklich mit simulierter Schwerkraft. Ein Klick auf einen Planeten schickt sie dorthin, und mit der Maus über der Rakete erscheinen ihre Daten. Asteroiden zerbrechen, und die fliegende Untertasse ist schreckhaft.',
    'footer.made': 'Erstellt mit',
    'footer.source': 'Quellcode',
  },
} as const satisfies Record<Lang, Record<string, string>>;

export type UiKey = keyof (typeof ui)[typeof defaultLang];

export function useTranslations(lang: Lang) {
  return function t(key: UiKey): string {
    return ui[lang][key] ?? ui[defaultLang][key];
  };
}
