import { describe, expect, it } from 'vitest';
import {
  dm,
  getDarkMode,
  initDarkMode,
  isDarkMode,
  setDarkMode,
  THEME_STORAGE_KEY,
  toggleDarkMode
} from '../darkMode';

describe('Centralized 1-File Dark Mode Engine', () => {
  it('initializes to light mode by default and toggles cleanly between light and dark', () => {
    expect(initDarkMode()).toBe('light');
    expect(getDarkMode()).toBe('light');
    expect(isDarkMode()).toBe(false);
    expect(dm('light-cls', 'dark-cls')).toBe('light-cls');

    expect(toggleDarkMode()).toBe('dark');
    expect(getDarkMode()).toBe('dark');
    expect(isDarkMode()).toBe(true);
    expect(dm('light-cls', 'dark-cls')).toBe('dark-cls');

    expect(toggleDarkMode()).toBe('light');
    expect(isDarkMode()).toBe(false);

    expect(setDarkMode('dark')).toBe('dark');
    expect(isDarkMode()).toBe(true);
    expect(setDarkMode('light')).toBe('light');
  });

  it('persists and restores saved theme preference via localStorage', () => {
    const store = new Map<string, string>();
    const prevWindow = globalThis.window;
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => store.set(k, v)
        }
      }
    });

    try {
      setDarkMode('dark');
      expect(store.get(THEME_STORAGE_KEY)).toBe('dark');
      expect(initDarkMode()).toBe('dark');
      expect(isDarkMode()).toBe(true);

      toggleDarkMode();
      expect(store.get(THEME_STORAGE_KEY)).toBe('light');
      expect(initDarkMode()).toBe('light');
    } finally {
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: prevWindow
      });
    }
  });
});
