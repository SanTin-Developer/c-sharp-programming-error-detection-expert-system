import { readStored, store } from '@/shared/storage.js';

export const THEMES = ['dark', 'light'];

/** The saved colour theme: dark until the student chooses light. */
export function readTheme() {
  const theme = readStored('theme', 'dark');
  return THEMES.includes(theme) ? theme : 'dark';
}

/** Applies the theme to the whole app. The stylesheets follow the tokens on the html element. */
export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  store('theme', theme);
}
