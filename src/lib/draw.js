// Sorteo con exclusiones con dirección.
// people: [{ id, name }]
// blocks: [[giverId, receiverId], ...] — exclusiones con dirección: el primero no
// puede regalarle al segundo. La inversa NO queda prohibida salvo que también se marque.
// Devuelve [{ giverId, receiverId }] o null si no existe reparto posible.
//
// Justicia del sorteo: se generan permutaciones uniformes (Fisher–Yates con
// crypto.getRandomValues y muestreo por rechazo, sin sesgo de módulo) y se
// descartan las que violan una regla. Así cada reparto válido tiene exactamente
// la misma probabilidad. Solo si las exclusiones son tan estrictas que casi
// ninguna permutación sirve, se recurre a una búsqueda con vuelta atrás.

export const blockKey = (giver, receiver) => `${giver}>${receiver}`

// Explica por qué un sorteo es imposible en los casos evidentes:
// alguien sin nadie a quien regalar, o alguien a quien nadie puede regalarle.
export function diagnose(people, blocks = []) {
  const blocked = new Set(blocks.map(([g, r]) => blockKey(g, r)))
  const can = (g, r) => g !== r && !blocked.has(blockKey(g, r))
  return {
    cannotGive: people.filter((g) => !people.some((r) => can(g.id, r.id))),
    cannotReceive: people.filter((r) => !people.some((g) => can(g.id, r.id))),
  }
}

// Entropía en lotes: una llamada a getRandomValues por cada 256 números.
const pool = new Uint32Array(256)
let poolIndex = pool.length
function random32() {
  if (poolIndex === pool.length) {
    crypto.getRandomValues(pool)
    poolIndex = 0
  }
  return pool[poolIndex++]
}

// Entero uniforme en [0, n), rechazando el tramo final que causaría sesgo de módulo.
export function randomInt(n) {
  const limit = Math.floor(0x100000000 / n) * n
  let x
  do x = random32()
  while (x >= limit)
  return x % n
}

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const REJECTION_ATTEMPTS = 20_000
const MAX_STEPS = 250_000

export function draw(people, blocks = []) {
  const ids = people.map((p) => p.id)
  if (ids.length < 3 || new Set(ids).size !== ids.length) return null

  const blocked = new Set(blocks.map(([g, r]) => blockKey(g, r)))
  const allowed = (giver, receiver) => giver !== receiver && !blocked.has(blockKey(giver, receiver))

  // 1. Muestreo por rechazo: uniforme sobre todos los repartos válidos.
  for (let attempt = 0; attempt < REJECTION_ATTEMPTS; attempt++) {
    const receivers = shuffle(ids)
    if (ids.every((giver, i) => allowed(giver, receivers[i]))) {
      return ids.map((giverId, i) => ({ giverId, receiverId: receivers[i] }))
    }
  }

  // 2. Respaldo para casos muy restringidos: búsqueda aleatorizada.
  const givers = shuffle(ids).sort(
    (x, y) => ids.filter((r) => allowed(x, r)).length - ids.filter((r) => allowed(y, r)).length,
  )
  const taken = new Set()
  const result = new Map()
  let steps = 0

  function assign(i) {
    if (i === givers.length) return true
    if (++steps > MAX_STEPS) return false
    const giver = givers[i]
    for (const receiver of shuffle(ids)) {
      if (taken.has(receiver) || !allowed(giver, receiver)) continue
      taken.add(receiver)
      result.set(giver, receiver)
      if (assign(i + 1)) return true
      taken.delete(receiver)
      result.delete(giver)
    }
    return false
  }

  if (!assign(0)) return null
  return ids.map((giverId) => ({ giverId, receiverId: result.get(giverId) }))
}
