import { useEffect, useRef, useState } from 'react'
import Envelope from '../components/Envelope'
import { decodeEnvelope } from '../lib/codec'
import { formatBudget, formatDate } from '../lib/format'

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// El nombre va escrito a mano en la tarjeta: los nombres largos se escriben más pequeños
// para no partirse a mitad de palabra en un teléfono angosto.
function nameSize(name) {
  const longestWord = Math.max(...name.split(/\s+/).map((w) => w.length))
  if (longestWord > 11 || name.length > 22) return 'text-[1.75rem] leading-tight min-[380px]:text-3xl'
  if (longestWord > 8 || name.length > 14) return 'text-3xl leading-tight min-[380px]:text-[2.5rem]'
  return 'text-[2.5rem] leading-none min-[380px]:text-5xl'
}

const PROBLEMS = {
  invalid: {
    title: 'Este sobre llegó roto',
    body: 'El enlace está incompleto, se cortó al copiarlo o fue modificado. Pide a quien organizó el sorteo que te lo vuelva a enviar.',
  },
  unsupported: {
    title: 'Este navegador no puede abrir el sobre',
    body: 'Abre el enlace desde Chrome, Safari o Firefox actualizados. Si lo pegaste a mano, revisa que empiece por https://.',
  },
}

export default function Reveal({ code }) {
  const [decoded, setDecoded] = useState(null) // null mientras se descifra
  const [phase, setPhase] = useState('sealed')
  const timers = useRef([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  useEffect(() => {
    let cancelled = false
    decodeEnvelope(code).then((r) => !cancelled && setDecoded(r))
    return () => {
      cancelled = true
    }
  }, [code])

  // Descifrar tarda milisegundos: no hace falta un indicador de carga.
  if (!decoded) return <main className="min-h-dvh" aria-busy="true" />

  if (!decoded.ok) {
    const problem = PROBLEMS[decoded.reason] ?? PROBLEMS.invalid
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-16 min-[380px]:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">{problem.title}</h1>
        <p className="mt-4 text-ink/80">{problem.body}</p>
      </main>
    )
  }

  const data = decoded.data

  const open = () => {
    if (phase !== 'sealed') return
    if (navigator.vibrate) navigator.vibrate(12) // un "crac" táctil en Android
    if (reduceMotion()) return setPhase('open')
    setPhase('cracked')
    timers.current.push(setTimeout(() => setPhase('flap'), 380))
    timers.current.push(setTimeout(() => setPhase('open'), 1000))
  }

  const initial = [...data.to][0]?.toUpperCase() || '·'
  const isOpen = phase === 'open'

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 pt-16 pb-[max(2.5rem,env(safe-area-inset-bottom))] min-[380px]:px-6">
      <header className="mb-8 min-[380px]:mb-10">
        {data.group && <p className="text-sm font-medium text-ink/75">{data.group}</p>}
        <h1 className="mt-1 text-[2rem] leading-[1.05] font-extrabold tracking-tight text-balance min-[380px]:text-3xl">
          {isOpen ? `${data.to}, ya lo sabes.` : `${data.to}, tienes un sobre.`}
        </h1>
      </header>

      <Envelope phase={phase} initial={initial} onOpen={open}>
        {/* La tarjeta es papel: su tinta es carbón en cualquier tema */}
        <div className={`text-center text-carbon ${isOpen ? 'ink-in' : 'invisible'}`} style={{ animationDelay: '250ms' }}>
          <p className="text-sm text-carbon/75">Te toca regalarle a</p>
          <p className={`mt-1.5 font-hand font-bold break-words ${nameSize(data.gift)}`}>{data.gift}</p>
        </div>
      </Envelope>

      <div className="mt-8 min-h-16 min-[380px]:mt-10" aria-live="polite">
        {isOpen ? (
          <div className="ink-in" style={{ animationDelay: '600ms' }}>
            <p className="sr-only">Te toca regalarle a {data.gift}.</p>
            {(data.budget || data.date) && (
              <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                {data.budget && (
                  <>
                    <dt className="text-ink/75">Presupuesto</dt>
                    <dd className="font-bold">{formatBudget(data.budget)}</dd>
                  </>
                )}
                {data.date && (
                  <>
                    <dt className="text-ink/75">Intercambio</dt>
                    <dd className="font-bold">{formatDate(data.date)}</dd>
                  </>
                )}
              </dl>
            )}
            <p className="text-ink/80">
              Guárdalo en secreto hasta el día del intercambio. Puedes volver a este enlace cuando quieras.
            </p>
          </div>
        ) : (
          <>
            <p className="font-medium">Toca el sello para abrirlo.</p>
            <p className="mt-1 text-sm text-ink/75">¿No eres {data.to}? Cierra esta página sin abrirlo.</p>
          </>
        )}
      </div>
    </main>
  )
}
