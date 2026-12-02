// Presupuesto y fecha se guardan en forma canónica (solo dígitos / AAAA-MM-DD)
// y se formatean para mostrar. Así el dato es siempre válido y el formato, uno solo.

export const MAX_BUDGET_DIGITS = 9

// "$ 25.000" → "25000". Quita todo lo que no sea dígito y los ceros a la izquierda.
export const onlyDigits = (value) =>
  String(value ?? '')
    .replace(/\D/g, '')
    .replace(/^0+/, '')
    .slice(0, MAX_BUDGET_DIGITS)

export const isBudget = (v) => typeof v === 'string' && /^[1-9]\d{0,8}$/.test(v)

const thousands = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 })

// "25000" → "25.000"
export const groupDigits = (digits) => (digits ? thousands.format(Number(digits)) : '')

// "25000" → "$25.000"
export const formatBudget = (digits) => (isBudget(digits) ? `$${groupDigits(digits)}` : '')

// Fecha ISO real (rechaza 2026-02-30). Se interpreta como fecha local, sin hora.
export function parseIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [y, m, d] = value.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? date : null
}

export const isIsoDate = (value) => parseIsoDate(value) !== null

export function todayIso() {
  const t = new Date()
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}

const longDate = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

// "2026-12-24" → "Jueves, 24 de diciembre de 2026"
export function formatDate(iso) {
  const date = parseIsoDate(iso)
  if (!date) return ''
  const text = longDate.format(date)
  return text.charAt(0).toUpperCase() + text.slice(1)
}
