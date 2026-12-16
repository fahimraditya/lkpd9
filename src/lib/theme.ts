export type ColorSchemePref = 'system' | 'light' | 'dark'

const KEY = 'color-scheme'

export function storedColorScheme(): ColorSchemePref {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

export function applyColorScheme(pref: ColorSchemePref) {
  const meta = document.querySelector('meta[name="color-scheme"]')
  if (meta) meta.setAttribute('content', pref === 'system' ? 'light dark' : pref)
  try {
    if (pref === 'system') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, pref)
  } catch {
    // Theme still applies for this session; it just cannot persist.
  }
}

export function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
}
