/**
 * Modo claro u oscuro en uso. Lo elige el botón de la cabecera (ThemeToggle),
 * que lo deja en <html data-theme> y en localStorage; sin elección, manda el
 * sistema. Lo que no se pinta con las variables CSS (el widget de giscus)
 * pregunta aquí qué modo toca y se entera de los cambios.
 */
export type Theme = 'light' | 'dark';

const root = document.documentElement;
const system = matchMedia('(prefers-color-scheme: dark)');
const EVENT = 'themechange';

const systemTheme = (): Theme => (system.matches ? 'dark' : 'light');

export function currentTheme(): Theme {
  const chosen = root.dataset.theme;
  return chosen === 'light' || chosen === 'dark' ? chosen : systemTheme();
}

/** Cambia de modo. Si el nuevo coincide con el del sistema, se vuelve a seguir al sistema */
export function toggleTheme() {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
  try {
    if (next === systemTheme()) {
      delete root.dataset.theme;
      localStorage.removeItem('theme');
    } else {
      root.dataset.theme = next;
      localStorage.setItem('theme', next);
    }
  } catch {
    // Sin localStorage (modo privado estricto): el cambio vale para esta página
    root.dataset.theme = next;
  }
  document.dispatchEvent(new CustomEvent(EVENT));
}

/** Avisa cada vez que cambia el modo, lo cambie el botón o el sistema */
export function onThemeChange(listener: (theme: Theme) => void) {
  document.addEventListener(EVENT, () => listener(currentTheme()));
}

// Si no hay elección guardada, un cambio del sistema también es un cambio de modo
system.addEventListener('change', () => {
  if (!root.dataset.theme) document.dispatchEvent(new CustomEvent(EVENT));
});
