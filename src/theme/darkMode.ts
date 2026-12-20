import { useSyncExternalStore } from 'react';

export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'draughtSurvey_theme_v1';

type Listener = () => void;

const listeners = new Set<Listener>();
let currentMode: ThemeMode = 'light';
let initialized = false;

function readInitialMode(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage access issues
  }
  return 'light';
}

function applyModeToDom(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const isDark = mode === 'dark';
  root.classList.toggle('dark', isDark);
  root.dataset.theme = mode;
  root.style.colorScheme = mode;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', isDark ? '#020617' : '#0f172a');
  }
}

function notify(): void {
  listeners.forEach((fn) => fn());
}

/**
 * Initialize Dark Mode once on app startup (call in main.tsx).
 */
export function initDarkMode(): ThemeMode {
  currentMode = readInitialMode();
  initialized = true;
  applyModeToDom(currentMode);
  return currentMode;
}

/**
 * Get current theme mode ('light' | 'dark').
 */
export function getDarkMode(): ThemeMode {
  if (!initialized) {
    currentMode = readInitialMode();
    initialized = true;
  }
  return currentMode;
}

/**
 * Returns true if Dark Mode is currently active.
 */
export function isDarkMode(): boolean {
  return getDarkMode() === 'dark';
}

/**
 * Explicitly set Dark Mode ('light' | 'dark') and persist to localStorage.
 */
export function setDarkMode(mode: ThemeMode): ThemeMode {
  currentMode = mode;
  initialized = true;
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    }
  } catch {
    // ignore storage quota errors
  }
  applyModeToDom(mode);
  notify();
  return mode;
}

/**
 * 1-click toggle between Light Mode and Dark Mode.
 * Any file can import and call `toggleDarkMode()` directly.
 */
export function toggleDarkMode(): ThemeMode {
  return setDarkMode(getDarkMode() === 'dark' ? 'light' : 'dark');
}

/**
 * Utility helper to pick a class or value depending on current Dark Mode state.
 */
export function dm<T = string>(lightValue: T, darkValue: T): T {
  return isDarkMode() ? darkValue : lightValue;
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Centralized React hook — call from ANY component with zero Context Provider boilerplate:
 * `const { isDark, toggleDarkMode } = useDarkMode();`
 */
export function useDarkMode() {
  const mode = useSyncExternalStore(subscribe, getDarkMode, () => 'light' as ThemeMode);
  const isDark = mode === 'dark';
  return {
    mode,
    isDark,
    toggleDarkMode,
    setDarkMode,
    dm: <T = string,>(lightValue: T, darkValue: T): T => (isDark ? darkValue : lightValue)
  };
}
