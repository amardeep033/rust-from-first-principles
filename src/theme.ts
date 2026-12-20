export type Theme = 'light' | 'dark';
export const themeKey = 'rust-first-principles:theme:v1';

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#1d2022' : '#f8f5ef');
}

export function initializeTheme() {
  let saved: string | null = null;
  try { saved = localStorage.getItem(themeKey); } catch { /* Use the system preference when storage is unavailable. */ }
  const theme = saved === 'light' || saved === 'dark' ? saved : window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  applyTheme(theme);
}
