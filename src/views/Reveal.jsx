import { useEffect, useRef, useState } from 'react'
import Envelope from '../components/Envelope'
import { decodeEnvelope } from '../lib/codec'

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Reveal({ code }) {
  const data = decodeEnvelope(code)
  const [phase, setPhase] = useState('sealed')
  const timers = useRef([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  if (!data) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
        <h1 className="text-3xl font-extrabold tracking-tight">Este sobre llegó roto</h1>
        <p className="mt-4 text-carbon/80">
          El enlace está incompleto o se cortó al copiarlo. Pide a quien organizó el sorteo que te lo vuelva a
          enviar.
        </p>
      </main>
    )
  }

  const open = () => {
    if (phase !== 'sealed') return
    if (reduceMotion()) return setPhase('open')
    setPhase('cracked')
    timers.current.push(setTimeout(() => setPhase('flap'), 380))
    timers.current.push(setTimeout(() => setPhase('open'), 1000))
  }

  const initial = data.to.trim().charAt(0).toUpperCase() || '·'
  const isOpen = phase === 'open'

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
      <header className="mb-10">
        {data.group && <p className="text-sm font-medium text-carbon/75">{data.group}</p>}
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-balance">
          {isOpen ? `${data.to}, ya lo sabes.` : `${data.to}, tienes un sobre.`}
        </h1>
      </header>

      <Envelope phase={phase} initial={initial} onOpen={open}>
        <div className={isOpen ? 'ink-in' : 'invisible'} style={{ animationDelay: '250ms' }}>
          <p className="text-sm text-carbon/75">Te toca regalarle a</p>
          <p className="mt-2 font-hand text-5xl font-bold leading-none break-words">{data.gift}</p>
          {(data.budget || data.date) && (
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
              {data.budget && (
                <>
                  <dt className="text-carbon/75">Presupuesto</dt>
                  <dd className="font-medium">{data.budget}</dd>
                </>
              )}
              {data.date && (
                <>
                  <dt className="text-carbon/75">Intercambio</dt>
                  <dd className="font-medium">{data.date}</dd>
                </>
              )}
            </dl>
          )}
        </div>
      </Envelope>

      <div className="mt-10 min-h-16" aria-live="polite">
        {isOpen ? (
          <p className="ink-in text-carbon/80" style={{ animationDelay: '600ms' }}>
            <span className="sr-only">Te toca regalarle a {data.gift}. </span>
            Guárdalo en secreto hasta el día del intercambio. Puedes volver a este enlace cuando quieras.
          </p>
        ) : (
          <>
            <p className="font-medium">Toca el sello para abrirlo.</p>
            <p className="mt-1 text-sm text-carbon/75">¿No eres {data.to}? Cierra esta página sin abrirlo.</p>
          </>
        )}
      </div>
    </main>
  )
}
