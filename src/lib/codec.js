// Codifica el resultado de cada participante dentro de la URL (en el #hash,
// que nunca viaja a ningún servidor).
//
// Es ofuscación, no cifrado: basta para que el nombre no se lea a simple vista
// en la vista previa de WhatsApp, pero alguien con conocimientos técnicos
// podría decodificarlo.

const KEY = new TextEncoder().encode('sobre-de-papel-kraft')

function xor(bytes) {
  return bytes.map((b, i) => b ^ KEY[i % KEY.length])
}

function toBase64Url(bytes) {
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '==='.slice((b64.length + 3) % 4))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

// payload: { to: quien abre, gift: a quién regala, group?, budget?, date? }
export function encodeEnvelope({ to, gift, group, budget, date }) {
  const compact = { v: 1, t: to, g: gift }
  if (group) compact.n = group
  if (budget) compact.b = budget
  if (date) compact.d = date
  const bytes = new TextEncoder().encode(JSON.stringify(compact))
  return toBase64Url(xor(bytes))
}

export function decodeEnvelope(code) {
  try {
    const json = new TextDecoder().decode(xor(fromBase64Url(code)))
    const c = JSON.parse(json)
    if (c.v !== 1 || typeof c.t !== 'string' || typeof c.g !== 'string') return null
    return { to: c.t, gift: c.g, group: c.n ?? '', budget: c.b ?? '', date: c.d ?? '' }
  } catch {
    return null
  }
}

export function envelopeUrl(code) {
  const { origin, pathname } = window.location
  return `${origin}${pathname}#s=${code}`
}
