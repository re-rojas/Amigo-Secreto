// Codifica el resultado de cada participante dentro del fragmento (#) de la URL.
// El fragmento nunca se envía al servidor (GitHub Pages), ni aparece en sus logs,
// ni viaja en la cabecera Referer.
//
// Formato v2:  #s=2.<base64url( clave[16] | iv[12] | AES-GCM(ciphertext + tag[16]) )>
//
// Modelo de amenazas, sin rodeos: la app no tiene backend, así que la clave
// viaja en el mismo enlace que el texto cifrado. Quien tenga el enlace puede
// abrirlo (es su propósito). Lo que aporta AES-GCM:
//   · el nombre no se puede leer en el enlace ni en la vista previa del chat
//     sin ejecutar el descifrado;
//   · integridad: si el enlace llega truncado o alguien cambia un solo carácter,
//     la etiqueta GCM no coincide y el sobre se rechaza en vez de mostrar un
//     nombre equivocado.
// Lo que NO aporta: impedir que alguien fabrique un enlace falso desde cero con
// su propia clave. Eso exigiría un secreto que el participante no tenga, y sin
// servidor no hay dónde guardarlo.

import { isBudget, isIsoDate } from './format'

const PREFIX_V2 = '2.'
const KEY_BYTES = 16 // AES-128
const IV_BYTES = 12 // recomendado para GCM
const TAG_BYTES = 16
const AAD = new TextEncoder().encode('amigo-secreto/sobre/v2') // ata el cifrado a esta app

// Límites de longitud (coinciden con los maxLength del formulario)
export const LIMITS = { to: 40, gift: 40, group: 60 }
const MAX_CODE_LENGTH = 1024 // ningún sobre legítimo se acerca a esto

// ── Texto ─────────────────────────────────────────────────────

// Quita caracteres de control y de formato bidireccional (p. ej. U+202E),
// que podrían usarse para disfrazar visualmente un nombre, y normaliza espacios.
const INVISIBLE = /[\u0000-\u001F\u007F-\u009F­؜᠎​-‏‪-‮⁠-⁯﻿]/g

export function cleanText(value) {
  if (typeof value !== 'string') return ''
  return value.normalize('NFC').replace(INVISIBLE, '').replace(/\s+/g, ' ').trim()
}

function field(value, max, required) {
  if (value === undefined && !required) return ''
  if (typeof value !== 'string') throw new Error('campo inválido')
  const s = cleanText(value)
  if (required && !s) throw new Error('campo vacío')
  if ([...s].length > max) throw new Error('campo demasiado largo')
  return s
}

function validate(c) {
  if (!c || typeof c !== 'object' || Array.isArray(c)) throw new Error('payload inválido')
  return {
    to: field(c.t, LIMITS.to, true),
    gift: field(c.g, LIMITS.gift, true),
    group: field(c.n, LIMITS.group, false),
    // Presupuesto (solo dígitos) y fecha (AAAA-MM-DD) son opcionales: si no tienen
    // la forma esperada se descartan en vez de mostrarse tal cual.
    budget: isBudget(c.b) ? c.b : '',
    date: isIsoDate(c.d) ? c.d : '',
  }
}

// ── base64url estricto ────────────────────────────────────────

function toBase64Url(bytes) {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(str) {
  if (!/^[A-Za-z0-9_-]+$/.test(str) || str.length % 4 === 1) throw new Error('base64url inválido')
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '==='.slice((b64.length + 3) % 4))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

// ── API ───────────────────────────────────────────────────────

export const cryptoAvailable = () => Boolean(globalThis.isSecureContext && globalThis.crypto?.subtle)

export async function encodeEnvelope({ to, gift, group, budget, date }) {
  // Se cifra el texto ya limpio y validado: nunca se genera un sobre que luego no se pueda abrir.
  const clean = validate({ t: to, g: gift, n: group || undefined, b: budget || undefined, d: date || undefined })
  const compact = { t: clean.to, g: clean.gift }
  if (clean.group) compact.n = clean.group
  if (clean.budget) compact.b = clean.budget
  if (clean.date) compact.d = clean.date

  const rawKey = crypto.getRandomValues(new Uint8Array(KEY_BYTES))
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const key = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['encrypt'])
  const plain = new TextEncoder().encode(JSON.stringify(compact))
  const sealed = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: AAD, tagLength: TAG_BYTES * 8 }, key, plain),
  )

  const out = new Uint8Array(KEY_BYTES + IV_BYTES + sealed.length)
  out.set(rawKey, 0)
  out.set(iv, KEY_BYTES)
  out.set(sealed, KEY_BYTES + IV_BYTES)
  return PREFIX_V2 + toBase64Url(out)
}

// Devuelve { ok: true, data } o { ok: false, reason: 'invalid' | 'unsupported' }.
// Nunca lanza: cualquier enlace corrupto, truncado o manipulado termina en 'invalid'.
export async function decodeEnvelope(code) {
  try {
    if (typeof code !== 'string' || !code || code.length > MAX_CODE_LENGTH) throw new Error('longitud')
    if (code.startsWith(PREFIX_V2)) {
      if (!cryptoAvailable()) return { ok: false, reason: 'unsupported' }
      return { ok: true, data: await decodeV2(code.slice(PREFIX_V2.length)) }
    }
    // Cualquier otro formato (incluido el antiguo v1 con XOR, sin integridad) se rechaza.
    return { ok: false, reason: 'invalid' }
  } catch {
    return { ok: false, reason: 'invalid' }
  }
}

async function decodeV2(body) {
  const bytes = fromBase64Url(body)
  if (bytes.length < KEY_BYTES + IV_BYTES + TAG_BYTES + 2) throw new Error('truncado')
  const key = await crypto.subtle.importKey('raw', bytes.slice(0, KEY_BYTES), 'AES-GCM', false, ['decrypt'])
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: bytes.slice(KEY_BYTES, KEY_BYTES + IV_BYTES), additionalData: AAD, tagLength: TAG_BYTES * 8 },
    key,
    bytes.slice(KEY_BYTES + IV_BYTES),
  ) // lanza OperationError si un solo bit cambió
  const json = new TextDecoder('utf-8', { fatal: true }).decode(plain)
  return validate(JSON.parse(json))
}

export function envelopeUrl(code) {
  const { origin, pathname } = window.location
  // Solo origen + ruta: nunca arrastra query params ni otro fragmento
  return `${origin}${pathname}#s=${code}`
}

export const isCurrentFormat = (code) => typeof code === 'string' && code.startsWith(PREFIX_V2)
