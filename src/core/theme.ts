const KEY = 'devtoolsTheme'

export type ThemeName = 'light' | 'dark'

export function loadTheme(): ThemeName {
  const saved = localStorage.getItem(KEY) || localStorage.getItem('theme')
  if (saved === 'dark' || saved === 'dark-theme') return 'dark'
  if (saved === 'light' || saved === 'light-theme') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applyTheme(theme: ThemeName): void {
  document.body.dataset.theme = theme
  localStorage.setItem(KEY, theme)
}

export function toggleTheme(): ThemeName {
  const next: ThemeName = document.body.dataset.theme === 'dark' ? 'light' : 'dark'
  applyTheme(next)
  return next
}
