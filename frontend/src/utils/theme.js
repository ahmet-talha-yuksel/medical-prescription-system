const storageKey = 'prescripta-theme';

export function initializeTheme() {
  const saved = localStorage.getItem(storageKey);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme =
    saved === 'light' || saved === 'dark' ? saved : prefersDark ? 'dark' : 'light';
}

export function toggleTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  localStorage.setItem(storageKey, next);
  return next;
}
