// Sorteo con exclusiones mutuas.
// people: [{ id, name }]
// exclusions: [[idA, idB], ...] — A y B no pueden tocarse entre sí.
// Devuelve [{ giverId, receiverId }] o null si no existe reparto posible.

export const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`)

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(randomUnit() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function randomUnit() {
  const buf = new Uint32Array(1)
  crypto.getRandomValues(buf)
  return buf[0] / 2 ** 32
}

const MAX_STEPS = 250_000

export function draw(people, exclusions = []) {
  const ids = people.map((p) => p.id)
  if (ids.length < 3) return null

  const blocked = new Set(exclusions.map(([a, b]) => pairKey(a, b)))
  const allowed = (giver, receiver) => giver !== receiver && !blocked.has(pairKey(giver, receiver))

  // Empieza por quien tiene menos opciones: poda mucho antes.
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
