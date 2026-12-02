import { useEffect, useState } from 'react'

// El tema inicial lo pone el script de index.html antes de pintar (sin destello).
// Si la persona nunca eligió, se sigue el modo del sistema y sus cambios.
const KEY = 'amigo-secreto:tema'
const COLORS = { light: '#e4d5b7', dark: '#2a2622' }

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)')

function apply(theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORS[theme])
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')

  useEffect(() => {
    const mq = systemDark()
    const onChange = (e) => {
      if (localStorage.getItem(KEY)) return
      const next = e.matches ? 'dark' : 'light'
      apply(next)
      setTheme(next)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const dark = theme === 'dark'
  const toggle = () => {
    const next = dark ? 'light' : 'dark'
    apply(next)
    setTheme(next)
    try {
      localStorage.setItem(KEY, next)
    } catch {
      /* sin almacenamiento: el cambio vale para esta visita */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label="Modo oscuro"
      title={dark ? 'Volver al modo claro' : 'Cambiar a modo oscuro'}
      className="pointer-events-auto grid size-11 place-items-center rounded-full text-ink/80 transition-colors hover:bg-ink/10 hover:text-ink"
      style={{ touchAction: 'manipulation' }}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4.2" />
            <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
          </>
        ) : (
          <path d="M20 14.6A8.3 8.3 0 0 1 9.4 4a8.3 8.3 0 1 0 10.6 10.6Z" />
        )}
      </svg>
    </button>
  )
}
