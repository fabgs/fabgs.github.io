import type { Localized, LocalizedList } from '../i18n/ui';

/**
 * Datos del CV que se muestran en la portada. Todo lo que hay aquí es público:
 * no pongas teléfono, email ni dirección exacta.
 */

/** Franja de datos rápidos bajo el titular */
export interface Fact {
  label: Localized;
  value: Localized;
  note: Localized;
}

export const facts: Fact[] = [
  {
    label: { en: 'Based in', es: 'Vivo en', de: 'Wohnort' },
    value: { en: 'Alicante, Spain', es: 'Alicante, España', de: 'Alicante, Spanien' },
    note: {
      en: 'Open to relocating within Europe',
      es: 'Dispuesto a mudarme dentro de Europa',
      de: 'Offen für einen Umzug innerhalb Europas',
    },
  },
  {
    label: { en: 'Status', es: 'Estado', de: 'Status' },
    value: { en: 'Available now', es: 'Disponible ya', de: 'Ab sofort verfügbar' },
    note: {
      en: 'EU citizen: no visa needed in the EU, EEA or Switzerland',
      es: 'Ciudadano de la UE: no necesito visado en la UE, el EEE ni Suiza',
      de: 'EU-Bürger: kein Visum nötig in der EU, im EWR und in der Schweiz',
    },
  },
  {
    label: { en: 'English', es: 'Inglés', de: 'Englisch' },
    value: { en: 'C1', es: 'C1', de: 'C1' },
    note: { en: 'Native Spanish speaker', es: 'Español nativo', de: 'Spanisch als Muttersprache' },
  },
];

/** Un enlace externo; la URL puede cambiar según el idioma */
export interface EntryLink {
  label: Localized;
  href: string | Localized;
}

/** Una entrada de experiencia o de formación */
export interface Entry {
  /** Empresa, organización o universidad */
  title: Localized;
  href?: string;
  /** Puesto o titulación */
  subtitle: Localized;
  period: Localized;
  place: Localized;
  points: LocalizedList;
  tags?: string[];
  /** Botones al pie de la entrada: una noticia, una web... */
  links?: EntryLink[];
}

export const experience: Entry[] = [
  {
    title: { en: 'Lixsa.ai', es: 'Lixsa.ai', de: 'Lixsa.ai' },
    href: 'https://lixsa.ai/',
    subtitle: {
      en: 'Software Engineer Intern',
      es: 'Ingeniero de software en prácticas',
      de: 'Software Engineer (Praktikum)',
    },
    period: { en: 'Jun 2025 — Dec 2025', es: 'jun. 2025 — dic. 2025', de: 'Juni 2025 — Dez. 2025' },
    place: { en: 'Alicante, Spain · Remote', es: 'Alicante, España · En remoto', de: 'Alicante, Spanien · Remote' },
    points: {
      en: [
        'Developed and maintained a cross-platform mobile app for iOS and Android in TypeScript (Ionic, Angular, Capacitor): 290+ commits and 4 production releases on both app stores.',
        'Implemented push notifications with Firebase Cloud Messaging, including permission handling and deep-link navigation.',
        'Built product modules end to end, from REST API integration to reusable UI components, and shipped real-time chat improvements, media messaging and internationalisation.',
        "Contributed 60+ commits to the company's Vue.js SaaS platform, including AI-assisted features and real-time updates over WebSocket.",
        "Reviewed teammates' pull requests and triaged and fixed bugs alongside feature work.",
      ],
      es: [
        'Desarrollé y mantuve una app móvil multiplataforma para iOS y Android en TypeScript (Ionic, Angular, Capacitor): más de 290 commits y 4 versiones publicadas en las dos tiendas.',
        'Implementé las notificaciones push con Firebase Cloud Messaging, con gestión de permisos y navegación por deep links.',
        'Construí módulos de producto de principio a fin, desde la integración con la API REST hasta componentes de interfaz reutilizables, y saqué mejoras del chat en tiempo real, mensajes multimedia e internacionalización.',
        'Hice más de 60 commits en la plataforma SaaS de la empresa en Vue.js, con funcionalidades asistidas por IA y actualizaciones en tiempo real por WebSocket.',
        'Revisé pull requests del equipo y clasifiqué y corregí bugs a la vez que desarrollaba funcionalidades.',
      ],
      de: [
        'Entwicklung und Pflege einer plattformübergreifenden Mobile-App für iOS und Android in TypeScript (Ionic, Angular, Capacitor): über 290 Commits und 4 Produktiv-Releases in beiden App-Stores.',
        'Umsetzung der Push-Benachrichtigungen mit Firebase Cloud Messaging, einschließlich Berechtigungsverwaltung und Deep-Link-Navigation.',
        'Produktmodule von Anfang bis Ende gebaut, von der Anbindung der REST-API bis zu wiederverwendbaren UI-Komponenten, und Verbesserungen am Echtzeit-Chat, Mediennachrichten und Internationalisierung ausgeliefert.',
        'Über 60 Commits zur Vue.js-SaaS-Plattform des Unternehmens beigetragen, darunter KI-gestützte Funktionen und Echtzeit-Updates über WebSocket.',
        'Pull Requests des Teams geprüft und neben der Feature-Entwicklung Bugs priorisiert und behoben.',
      ],
    },
    tags: ['TypeScript', 'Ionic', 'Angular', 'Capacitor', 'Firebase', 'Vue.js', 'WebSocket'],
  },
  {
    title: { en: 'MultitecUA', es: 'MultitecUA', de: 'MultitecUA' },
    href: 'https://multitecua.com/',
    subtitle: {
      en: 'Co-director of the Rocketry Club',
      es: 'Codirector del club de cohetería',
      de: 'Co-Leiter des Raketenclubs',
    },
    period: { en: 'Sep 2025 — Present', es: 'sep. 2025 — actualidad', de: 'Sept. 2025 — heute' },
    place: { en: 'University of Alicante', es: 'Universidad de Alicante', de: 'Universität Alicante' },
    points: {
      en: [
        'Co-lead a student rocketry team: coordinating members and planning project milestones.',
        "Designed, built and flew Lucentum with the team, the club's first high-power rocket: structure, 3D-printed parts, parachute and onboard electronics, all made in-house.",
        'Responsible for the design in OpenRocket and for purchasing the materials.',
        'Lucentum reached 459 m at the SURTAM and SpainRocketry L1 Competition (Alcolea de Cinca, Huesca, November 2026), the first university rocketry competition in Spain. It was recovered intact, and the flight earned Tripoli L1 certification.',
        'Member of the MultitecUA technology community since November 2024; judge at a university game jam.',
      ],
      es: [
        'Codirijo un equipo de cohetería de estudiantes: coordino a los miembros y planifico los hitos del proyecto.',
        'Diseñamos, construimos y lanzamos en equipo Lucentum, el primer cohete de alta potencia del club: estructura, piezas impresas en 3D, paracaídas y electrónica de a bordo, todo hecho por nosotros.',
        'Me he encargado del diseño en OpenRocket y de la compra de materiales.',
        'Lucentum llegó a 459 m en la Competición L1 de SURTAM y SpainRocketry (Alcolea de Cinca, Huesca, noviembre de 2026), la primera competición universitaria de cohetería de España. Se recuperó intacto y el vuelo obtuvo la certificación L1 de Tripoli.',
        'Miembro de la comunidad tecnológica MultitecUA desde noviembre de 2024; jurado en una game jam universitaria.',
      ],
      de: [
        'Co-Leitung eines studentischen Raketenteams: Koordination der Mitglieder und Planung der Projektmeilensteine.',
        'Mit dem Team Lucentum entworfen, gebaut und geflogen, die erste Hochleistungsrakete des Clubs: Struktur, 3D-gedruckte Teile, Fallschirm und Bordelektronik, alles selbst gefertigt.',
        'Verantwortlich für das Design in OpenRocket und für den Materialeinkauf.',
        'Lucentum erreichte 459 m bei der L1 Competition von SURTAM und SpainRocketry (Alcolea de Cinca, Huesca, November 2026), dem ersten universitären Raketenwettbewerb Spaniens. Die Rakete wurde unbeschädigt geborgen, und der Flug brachte die Tripoli-L1-Zertifizierung.',
        'Seit November 2024 Mitglied der Technologie-Community MultitecUA; Jurymitglied bei einem universitären Game Jam.',
      ],
    },
    tags: ['OpenRocket'],
    links: [
      {
        label: { en: 'Launch on LinkedIn', es: 'El lanzamiento en LinkedIn', de: 'Der Start auf LinkedIn' },
        href: 'https://www.linkedin.com/posts/fabian-godoy-silvestre_activity-7529922589255802880-a6iw',
      },
      {
        label: { en: 'Team website', es: 'Web del equipo', de: 'Website des Teams' },
        // La web del equipo está en español y en inglés
        href: {
          en: 'https://cohetes.multitecua.com/en/',
          es: 'https://cohetes.multitecua.com/',
          de: 'https://cohetes.multitecua.com/en/',
        },
      },
    ],
  },
];

export const education: Entry[] = [
  {
    title: { en: 'University of Alicante', es: 'Universidad de Alicante', de: 'Universität Alicante' },
    href: 'https://www.ua.es/',
    subtitle: {
      en: "Bachelor's Degree in Computer Science Engineering, Software Engineering track",
      es: 'Grado en Ingeniería Informática, itinerario de Ingeniería del Software',
      de: 'Bachelor in Informatik (Grado en Ingeniería Informática), Schwerpunkt Software Engineering',
    },
    period: { en: 'Sep 2020 — Jul 2026', es: 'sep. 2020 — jul. 2026', de: 'Sept. 2020 — Juli 2026' },
    place: { en: 'Alicante, Spain', es: 'Alicante, España', de: 'Alicante, Spanien' },
    points: {
      en: [
        "Bachelor's thesis: decentralised, bio-inspired swarms of heterogeneous robots for search and rescue, extending the SAREnv framework.",
        'Activities: the MultitecUA student technology community and the Alicante Debate Association.',
      ],
      es: [
        'Trabajo de fin de grado: enjambres descentralizados y bioinspirados de robots heterogéneos para búsqueda y rescate, como extensión del framework SAREnv.',
        'Actividades: la comunidad tecnológica de estudiantes MultitecUA y la Asociación de Debate de Alicante.',
      ],
      de: [
        'Bachelorarbeit: dezentrale, bioinspirierte Schwärme heterogener Roboter für Such- und Rettungseinsätze, als Erweiterung des SAREnv-Frameworks.',
        'Aktivitäten: die studentische Technologie-Community MultitecUA und der Debattierverein von Alicante (Asociación de Debate de Alicante).',
      ],
    },
  },
];

/**
 * Sobre mí, un párrafo por elemento. Los dos primeros son el "Acerca de" de
 * LinkedIn; el último cuenta de dónde salen algunos proyectos.
 */
export const about: LocalizedList = {
  en: [
    'Software engineer recently graduated from the University of Alicante, with experience in real-world projects and startup environments.',
    "I've worked on mobile and web applications, focusing on clean architecture, design patterns and continuous improvement. I'm interested in full-stack development, software architecture and building scalable products.",
    "Outside work I debate with the Alicante Debate Association and co-direct MultitecUA's rocketry club. Several of the projects above were born there, like the debate timer and the AI debate tournament.",
  ],
  es: [
    'Ingeniero de software recién graduado por la Universidad de Alicante, con experiencia en proyectos reales y en entornos de startup.',
    'He trabajado en aplicaciones móviles y web, con foco en la arquitectura limpia, los patrones de diseño y la mejora continua. Me interesan el desarrollo full-stack, la arquitectura de software y construir productos escalables.',
    'Fuera del trabajo debato en la Asociación de Debate de Alicante y codirijo el club de cohetería de MultitecUA. De ahí salen varios de los proyectos de arriba, como el cronómetro de debate y el torneo de agentes.',
  ],
  de: [
    'Software Engineer mit frischem Abschluss der Universität Alicante und Erfahrung in realen Projekten und im Start-up-Umfeld.',
    'Ich habe an Mobile- und Webanwendungen gearbeitet, mit Fokus auf saubere Architektur, Entwurfsmuster und kontinuierliche Verbesserung. Mich interessieren Full-Stack-Entwicklung, Softwarearchitektur und der Aufbau skalierbarer Produkte.',
    'Außerhalb der Arbeit debattiere ich im Debattierverein von Alicante und leite den Raketenclub von MultitecUA mit. Dort sind mehrere der Projekte oben entstanden, etwa der Debatten-Timer und das KI-Debattenturnier.',
  ],
};

/** Un elemento de habilidad: el nombre propio de una tecnología o un texto traducido */
export type Skill = string | Localized;

export interface SkillGroup {
  name: Localized;
  items: Skill[];
  /** Lo que solo he usado en asignaturas; se muestra aparte */
  coursework?: Skill[];
}

export const skills: SkillGroup[] = [
  {
    name: { en: 'Languages', es: 'Lenguajes', de: 'Sprachen' },
    items: ['Java', 'Python', 'TypeScript', 'JavaScript', 'C', 'SQL', 'HTML / CSS'],
    coursework: ['Go', 'C++'],
  },
  {
    name: { en: 'Frameworks', es: 'Frameworks', de: 'Frameworks' },
    items: [
      'Spring Boot (Data JPA, Security)',
      'Vue 3 (Pinia, Vue Router)',
      'Angular',
      'Ionic / Capacitor',
      'Tailwind CSS',
      'raylib',
      'OpenMP',
    ],
    coursework: ['Node.js / Express', 'FastAPI'],
  },
  {
    name: { en: 'Data & infra', es: 'Datos e infra', de: 'Daten & Infrastruktur' },
    items: ['MySQL', 'Redis', 'SQLite', 'Docker', 'Linux', 'GitHub Actions', 'Vercel', 'Render'],
  },
  {
    name: { en: 'Tools', es: 'Herramientas', de: 'Tools' },
    items: [
      'Git',
      'Vite',
      'Vitest',
      'ESLint',
      'Maven',
      'Swagger / OpenAPI',
      'IntelliJ',
      'VS Code',
      'GitHub Copilot',
      'Claude Code',
    ],
  },
  {
    name: { en: 'Practices', es: 'Metodología', de: 'Methoden' },
    items: [
      { en: 'Agile (Scrum, Kanban)', es: 'Ágil (Scrum, Kanban)', de: 'Agil (Scrum, Kanban)' },
      {
        en: 'Spec-driven development with AI assistants',
        es: 'Desarrollo guiado por especificaciones con asistentes de IA',
        de: 'Spezifikationsgetriebene Entwicklung mit KI-Assistenten',
      },
    ],
  },
];
