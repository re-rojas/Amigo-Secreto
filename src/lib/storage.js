import { useEffect, useState } from 'react'

const KEY = 'amigo-secreto:v1'

export const emptyState = {
  group: { name: '', budget: '', date: '', people: [], exclusions: [] },
  result: null, // { pairs: [{ giverId, receiverId }], copied: { [id]: true } }
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...emptyState, ...JSON.parse(raw) } : emptyState
  } catch {
    return emptyState
  }
}

// Guarda el grupo y el sorteo en este navegador, para que recargar la página
// no haga perder los enlaces.
export function usePersistentState() {
  const [state, setState] = useState(load)
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      /* almacenamiento lleno o bloqueado: la app sigue funcionando en memoria */
    }
  }, [state])
  return [state, setState]
}

// getRandomValues funciona también fuera de HTTPS (p. ej. probando por IP local).
export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, '0')).join('')
