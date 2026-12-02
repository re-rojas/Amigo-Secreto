import { useEffect, useState } from 'react'
import { LIMITS, cleanText } from './codec'
import { isIsoDate, onlyDigits } from './format'

const KEY = 'amigo-secreto:v1'

export const emptyState = {
  group: { name: '', budget: '', date: '', people: [], blocks: [] },
  result: null, // { pairs: [{ giverId, receiverId, code }], copied: { [id]: true } }
}

const isStr = (v) => typeof v === 'string'
const clip = (v, max) => cleanText(v).slice(0, max)

// localStorage puede estar corrupto, editado a mano o venir de una versión
// anterior. Se valida la forma completa y se descarta lo que no cuadre, en vez
// de dejar que un dato raro tumbe la página.
function sanitize(raw) {
  const g = raw?.group ?? {}
  const seen = new Set()
  const people = (Array.isArray(g.people) ? g.people : [])
    .filter((p) => isStr(p?.id) && /^[0-9a-f]{8}$/.test(p.id) && isStr(p.name) && cleanText(p.name))
    .filter((p) => !seen.has(p.id) && seen.add(p.id))
    .map((p) => ({ id: p.id, name: clip(p.name, LIMITS.to) }))
  const ids = new Set(people.map((p) => p.id))
  const validPair = (e) => Array.isArray(e) && e.length === 2 && ids.has(e[0]) && ids.has(e[1]) && e[0] !== e[1]
  // blocks: exclusiones con dirección [quién regala, a quién no].
  // Grupos guardados con la versión anterior traen `exclusions` mutuas: se
  // convierten a las dos direcciones para que signifiquen exactamente lo mismo.
  const rawBlocks = Array.isArray(g.blocks)
    ? g.blocks.filter(validPair)
    : (Array.isArray(g.exclusions) ? g.exclusions : []).filter(validPair).flatMap(([a, b]) => [[a, b], [b, a]])
  const seenBlocks = new Set()
  const blocks = rawBlocks
    .map(([a, b]) => [a, b])
    .filter(([a, b]) => !seenBlocks.has(`${a}>${b}`) && seenBlocks.add(`${a}>${b}`))
  const group = {
    name: isStr(g.name) ? g.name.slice(0, LIMITS.group) : '',
    // Versiones anteriores guardaban texto libre ("$25.000", "24 de diciembre"):
    // el presupuesto se reduce a dígitos y una fecha que no sea AAAA-MM-DD se descarta.
    budget: onlyDigits(g.budget),
    date: isIsoDate(g.date) ? g.date : '',
    people,
    blocks,
  }

  let result = null
  const r = raw?.result
  if (r && Array.isArray(r.pairs) && r.pairs.length === people.length) {
    const givers = new Set(r.pairs.map((p) => p?.giverId))
    const receivers = new Set(r.pairs.map((p) => p?.receiverId))
    const valid =
      givers.size === ids.size &&
      receivers.size === ids.size &&
      [...givers].every((id) => ids.has(id)) &&
      [...receivers].every((id) => ids.has(id)) &&
      r.pairs.every((p) => p.giverId !== p.receiverId)
    if (valid) {
      result = {
        // Si el presupuesto o la fecha cambiaron de formato, los sobres ya cifrados
        // llevan el valor antiguo: se quitan los códigos para volver a sellarlos.
        pairs: r.pairs.map((p) => ({
          giverId: p.giverId,
          receiverId: p.receiverId,
          ...(isStr(p.code) && group.budget === (g.budget ?? '') && group.date === (g.date ?? '')
            ? { code: p.code }
            : {}),
        })),
        copied: Object.fromEntries(
          Object.entries(r.copied && typeof r.copied === 'object' ? r.copied : {}).filter(
            ([id, v]) => ids.has(id) && v === true,
          ),
        ),
      }
    }
  }
  return { group, result }
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? sanitize(JSON.parse(raw)) : emptyState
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
