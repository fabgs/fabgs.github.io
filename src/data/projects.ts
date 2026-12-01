import type { ImageMetadata } from 'astro';
import type { Localized } from '../i18n/ui';
import tpvImg from '../assets/projects/tpv-virtual.webp';
import sarenvImg from '../assets/projects/sarenv-swarm.webp';
import cronometroImg from '../assets/projects/cronometro-ada.webp';
import boidsImg from '../assets/projects/boids.webp';
import torneoImg from '../assets/projects/torneo-agentes-debate.webp';
import asistenteImg from '../assets/projects/asistente-entrenamiento.webp';
import guitarImg from '../assets/projects/guitar-tabs.webp';
import misixImg from '../assets/projects/misix-hackathon.webp';

export interface RepoLink {
  /** Texto del botón. Si se omite se usa "Código" traducido. */
  label?: string;
  href: string;
}

export interface Project {
  slug: string;
  title: Localized;
  /**
   * Destacado: sale como tarjeta grande, con captura y descripción. El resto
   * sale en el índice compacto de debajo, en una fila con su `summary`.
   */
  featured?: boolean;
  /** Una frase corta: la fila del índice. */
  summary: Localized;
  /** Dos o tres líneas: la tarjeta de los destacados. */
  description: Localized;
  /** En proyectos de equipo: qué hice yo. Se muestra bajo la descripción. */
  role?: Localized;
  tags: string[];
  /**
   * Imagen de la tarjeta, en 16:10 (src/assets/projects/<slug>.webp): una
   * captura de la demo, o de la app si no tiene demo web.
   */
  image?: { src: ImageMetadata; alt: Localized };
  /**
   * URL de la demo. Relativa ("/boids/") si vive bajo fabgs.dev como project
   * site de GitHub Pages; absoluta si está alojada fuera. Sin ella, la tarjeta
   * entera enlaza al primer repositorio.
   */
  live?: string;
  /** Al menos un repositorio. Con varios, cada uno necesita su label. */
  repos: [RepoLink, ...RepoLink[]];
}

// Primero los destacados y después el resto, cada grupo en el orden en que
// sale en la portada. Para cambiar uno de grupo basta con `featured`.
export const projects: Project[] = [
  {
    slug: 'tpv-virtual',
    title: { en: 'TPV Virtual', es: 'TPV Virtual' },
    featured: true,
    summary: {
      en: 'Academic payment gateway: Vue 3 checkout and a Spring Boot API with JWT, refunds and Redis.',
      es: 'Pasarela de pago académica: checkout en Vue 3 y API en Spring Boot con JWT, reembolsos y Redis.',
    },
    description: {
      en: 'Academic virtual point-of-sale payment gateway. Hosted checkout, workspaces for merchants, support and admins, refunds and a ticket system. Vue 3 frontend and Spring Boot API with JWT, roles and Redis rate limiting.',
      es: 'Pasarela de pago TPV virtual académica. Checkout alojado, espacios para comercios, soporte y administración, reembolsos y sistema de tickets. Frontend en Vue 3 y API en Spring Boot con JWT, roles y limitación de peticiones con Redis.',
    },
    role: {
      en: 'Team project (4 students) for the Web Engineering course. I wrote most of the code.',
      es: 'Proyecto en equipo (4 estudiantes) de la asignatura Ingeniería Web. Escribí la mayor parte del código.',
    },
    tags: ['Vue 3', 'Spring Boot', 'Java', 'MySQL', 'Redis', 'JWT'],
    image: { src: tpvImg, alt: { en: 'TPV Virtual landing page', es: 'Portada de TPV Virtual' } },
    live: 'https://tpv-frontend.vercel.app/',
    repos: [
      { label: 'Frontend', href: 'https://github.com/fabgs/tpv-frontend' },
      { label: 'Backend', href: 'https://github.com/fabgs/tpv-backend' },
    ],
  },
  {
    slug: 'sarenv-swarm',
    title: { en: 'SARenv Swarm', es: 'SARenv Swarm' },
    featured: true,
    summary: {
      en: "Bachelor's thesis: decentralised swarms of drones and ground robots for search and rescue.",
      es: 'TFG: enjambres descentralizados de drones y robots terrestres para búsqueda y rescate.',
    },
    description: {
      en: "Bachelor's thesis. Extends the SARenv search-and-rescue framework with a decentralised, bio-inspired swarm module for heterogeneous teams of UAVs and ground robots, with real-time 3D visualisation in GAMA.",
      es: 'Trabajo de fin de grado. Extiende el framework de búsqueda y rescate SARenv con un módulo de enjambre descentralizado y bioinspirado para equipos heterogéneos de drones y robots terrestres, con visualización 3D en GAMA.',
    },
    tags: ['Python', 'Multi-agent', 'UAV', 'GAMA Platform'],
    image: {
      src: sarenvImg,
      alt: {
        en: 'Swarm simulation in GAMA: the robots’ trails spread out from the base among the victims',
        es: 'Simulación del enjambre en GAMA: los rastros de los robots se extienden desde la base entre las víctimas',
      },
    },
    repos: [{ href: 'https://github.com/fabgs/SARenv-swarm' }],
  },
  {
    slug: 'misix-hackathon',
    title: { en: 'MiSiX', es: 'MiSiX' },
    featured: true,
    summary: {
      en: 'Accessible hotel room that remembers where each object belongs. Hackathon project.',
      es: 'Habitación de hotel accesible que recuerda dónde va cada objeto. Proyecto de hackathon.',
    },
    description: {
      en: 'Accessible hotel room for blind, low-vision and mobility-impaired guests: it remembers where each object belongs and warns when housekeeping moves something. Made at the I Hackathon de Tecnologías Accesibles 2026.',
      es: 'Habitación de hotel accesible para huéspedes ciegos, con baja visión o movilidad reducida: recuerda dónde va cada objeto y avisa cuando la limpieza lo mueve. Hecho en el I Hackathon de Tecnologías Accesibles 2026.',
    },
    role: {
      en: 'Team project (4 people). I worked on the web app, the API and the specs.',
      es: 'Proyecto de equipo (4 personas). Trabajé en la web, la API y las especificaciones.',
    },
    tags: ['React', 'Vite', 'TypeScript', 'FastAPI', 'Python', 'ONNX', 'PWA'],
    image: {
      src: misixImg,
      alt: {
        en: 'Three app screens: the guest chooses how the app talks to them, housekeeping scans the door, and the room sheet lists each object by zone',
        es: 'Tres pantallas de la app: el huésped elige cómo le habla la app, limpieza escanea la puerta y la ficha de la habitación lista cada objeto por zona',
      },
    },
    live: 'https://misitio-web.onrender.com/',
    repos: [{ href: 'https://github.com/mrJavier81/HTAI26-Turismo-G15' }],
  },
  {
    slug: 'asistente-entrenamiento',
    title: { en: 'Workout Assistant', es: 'Asistente de entrenamiento' },
    featured: true,
    summary: {
      en: 'Workout app for Android and iPhone: load progression, rest timers and diet, all on the phone.',
      es: 'App de entrenamiento para Android e iPhone: progresión de cargas, descansos y dieta, todo en el móvil.',
    },
    description: {
      en: 'Personal workout app for Android and iPhone. Automatic load progression, rest timers that ring with the phone locked, an offline daily reminder, and a profile that works out calories and macros for the diet plan. Everything stays on the phone in SQLite.',
      es: 'App personal de entrenamiento para Android e iPhone. Progresión automática de cargas, descansos que suenan con el móvil bloqueado, recordatorio diario sin conexión y un perfil que calcula calorías y macros para el plan de dieta. Todo se guarda en el móvil con SQLite.',
    },
    tags: ['React Native', 'Expo', 'TypeScript', 'SQLite', 'Jest'],
    image: {
      src: asistenteImg,
      alt: {
        en: 'Three app screens: today’s plan, the weekly routines and the profile with the muscle map',
        es: 'Tres pantallas de la app: el plan de hoy, las rutinas de la semana y el perfil con el mapa muscular',
      },
    },
    repos: [{ href: 'https://github.com/fabgs/asistente-entrenamiento' }],
  },
  {
    slug: 'boids',
    title: { en: 'Boids 3D', es: 'Boids 3D' },
    summary: {
      en: 'Real-time 3D flocking simulator in C with raylib, compiled to WebAssembly.',
      es: 'Simulador 3D de bandadas en tiempo real, en C con raylib y compilado a WebAssembly.',
    },
    description: {
      en: 'Real-time flocking simulator written in C with raylib. Thousands of agents thanks to a spatial grid, multithreading and GPU instanced rendering. Compiled to WebAssembly.',
      es: 'Simulador de bandadas en tiempo real escrito en C con raylib. Miles de agentes gracias a una rejilla espacial, multihilo y renderizado instanciado en GPU. Compilado a WebAssembly.',
    },
    tags: ['C', 'raylib', 'WebAssembly', 'OpenMP', 'GLSL'],
    image: { src: boidsImg, alt: { en: 'Thousands of boids in the 3D simulator', es: 'Miles de boids en el simulador 3D' } },
    live: '/boids/',
    repos: [{ href: 'https://github.com/fabgs/boids' }],
  },
  {
    slug: 'torneo-agentes-debate',
    title: { en: 'AI Debate Tournament', es: 'Torneo de agentes de debate' },
    summary: {
      en: "AI agents debating in the ADA's Academic format, scored by AI judges and replayed in a pixel-art room.",
      es: 'Agentes de IA que debaten en el Formato Académico de la ADA, con jueces IA y una sala en pixel art.',
    },
    description: {
      en: "Tournaments between teams of AI agents debating in the Alicante Debate Association's Academic format, scored by AI judges with the official ballot and generated with my adaptation of DeepDebater. Each debate replays in an animated room with a voice per speaker.",
      es: 'Torneos entre equipos de agentes de IA que debaten en el Formato Académico de la Asociación de Debate de Alicante, puntuados por jueces también agentes con la hoja oficial y generados con mi adaptación de DeepDebater. Cada debate se reproduce en una sala animada con una voz por orador.',
    },
    tags: ['Python', 'AG2', 'Multi-agent', 'LLM', 'JavaScript', 'Web Speech API'],
    image: {
      src: torneoImg,
      alt: {
        en: 'Pixel-art debate room with both teams, the clock and the judges',
        es: 'Sala de debate en pixel art con los dos equipos, el reloj y el jurado',
      },
    },
    live: '/torneo-agentes-debate/',
    repos: [{ href: 'https://github.com/fabgs/torneo-agentes-debate' }],
  },
  {
    slug: 'cronometro-ada',
    title: { en: 'ADA Debate Timer', es: 'Cronómetro ADA' },
    summary: {
      en: 'Projection-ready debate timer for the Alicante Debate Association.',
      es: 'Cronómetro de debate para proyectar, hecho para la Asociación de Debate de Alicante.',
    },
    description: {
      en: 'Projection-ready timer for the Alicante Debate Association. Academic and British Parliamentary formats, configurable timings, phase navigation and keyboard control.',
      es: 'Cronómetro para debates de la Asociación de Debate de Alicante. Formatos académico y parlamentario británico, tiempos configurables, navegación por fases y manejo por teclado.',
    },
    tags: ['JavaScript', 'Vite', 'Vitest', 'PWA'],
    image: {
      src: cronometroImg,
      alt: {
        en: 'ADA Debate Timer showing 4:00 for the first speech',
        es: 'Cronómetro ADA con 4:00 en la primera intervención',
      },
    },
    live: '/cronometro-ada/',
    repos: [{ href: 'https://github.com/fabgs/cronometro-ada' }],
  },
  {
    slug: 'guitar-tabs',
    title: { en: 'Guitar Tabs', es: 'Guitar Tabs' },
    summary: {
      en: 'Guitar tab player with fingering, synthesised playback and a practice mode that listens through the mic.',
      es: 'Reproductor de tabs de guitarra con digitación, sonido sintetizado y un modo práctica que escucha por el micro.',
    },
    description: {
      en: 'Guitar tab player. It reads plain-text tabs, works out the rhythm, the chords and the fingering for both hands, and plays them with synthesised strings at any tempo. A practice mode listens through the microphone and only moves on when you play the right notes.',
      es: 'Reproductor de tablaturas de guitarra. Lee tabs en texto plano, deduce el ritmo, los acordes y la digitación de las dos manos, y los toca con cuerdas sintetizadas al tempo que quieras. El modo práctica escucha por el micrófono y solo avanza cuando tocas las notas correctas.',
    },
    tags: ['JavaScript', 'Web Audio API', 'YIN', 'Karplus-Strong'],
    image: {
      src: guitarImg,
      alt: {
        en: 'Tab player with the fingering, chord diagrams and the tuner',
        es: 'Reproductor de tabs con la digitación, los diagramas de acordes y el afinador',
      },
    },
    live: '/guitar-tabs/',
    repos: [{ href: 'https://github.com/fabgs/guitar-tabs' }],
  },
];
