import { useEffect, useState } from 'react'
import CreateGroup from './views/CreateGroup'
import LinkList from './views/LinkList'
import Reveal from './views/Reveal'
import ThemeToggle from './components/ThemeToggle'
import { diagnose, draw } from './lib/draw'
import { cryptoAvailable, encodeEnvelope, isCurrentFormat } from './lib/codec'
import { usePersistentState } from './lib/storage'

// Vista 3 se abre con #s=<código>. Las vistas 1 y 2 dependen de si ya hay sorteo.
const readCode = () => new URLSearchParams(window.location.hash.slice(1)).get('s')

export default function App() {
  const [code, setCode] = useState(readCode)
  useEffect(() => {
    const onHash = () => setCode(readCode())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  return (
    <>
      {/* Alineado a la columna, no al borde de la ventana; se va con el scroll */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 mx-auto flex max-w-md justify-end px-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <ThemeToggle />
      </div>
      {code !== null ? <Reveal key={code} code={code} /> : <Organizer />}
    </>
  )
}

const listNames = (people) => {
  const names = people.map((p) => p.name)
  return names.length < 2 ? names[0] : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`
}

// Mensaje concreto cuando el sorteo no tiene solución: dice a quién afecta y qué hacer.
function explainImpossible(group) {
  const { cannotGive, cannotReceive } = diagnose(group.people, group.blocks)
  if (cannotReceive.length)
    return `Nadie puede regalarle a ${listNames(cannotReceive)}. Abre sus exclusiones y deja al menos a una persona que sí pueda.`
  if (cannotGive.length)
    return `${listNames(cannotGive)} no ${cannotGive.length > 1 ? 'tienen' : 'tiene'} a quién regalarle. Abre sus exclusiones y deja al menos a una persona libre.`
  return 'Las exclusiones se contradicen: por ejemplo, dos personas que solo pueden regalarle a la misma. Quita alguna e inténtalo otra vez.'
}

const NO_CRYPTO =
  'Este navegador no permite cifrar los sobres. Abre la página desde su dirección https:// o usa un navegador actualizado.'

// Cifra un sobre por participante. Se hace una sola vez por sorteo y se guarda,
// para que los enlaces no cambien al recargar.
async function sealPairs(group, pairs) {
  const byId = Object.fromEntries(group.people.map((p) => [p.id, p]))
  return Promise.all(
    pairs.map(async (p) => ({
      ...p,
      code: await encodeEnvelope({
        to: byId[p.giverId].name,
        gift: byId[p.receiverId].name,
        group: group.name,
        budget: group.budget,
        date: group.date,
      }),
    })),
  )
}

function Organizer() {
  const [state, setState] = usePersistentState()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { group, result } = state

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [!!result])

  // Sorteos guardados por versiones anteriores (sin código o con el formato XOR, que ya no se abre):
  // se vuelven a sellar con AES-GCM conservando el mismo reparto.
  const needsSealing = result?.pairs.some((p) => !isCurrentFormat(p.code))
  useEffect(() => {
    if (!needsSealing || !cryptoAvailable()) return
    let cancelled = false
    sealPairs(group, result.pairs)
      .then((pairs) => !cancelled && setState((s) => ({ ...s, result: { ...s.result, pairs } })))
      .catch(() => !cancelled && setError('No se pudieron preparar los enlaces. Vuelve a sortear.'))
    return () => {
      cancelled = true
    }
  }, [needsSealing]) // eslint-disable-line react-hooks/exhaustive-deps

  const runDraw = async () => {
    if (busy) return
    if (!cryptoAvailable()) return setError(NO_CRYPTO)
    const pairs = draw(group.people, group.blocks)
    if (!pairs) {
      setError(explainImpossible(group))
      return
    }
    setBusy(true)
    try {
      const sealed = await sealPairs(group, pairs)
      setError('')
      setState((s) => ({ ...s, result: { pairs: sealed, copied: {} } }))
    } catch {
      setError('No se pudieron cerrar los sobres. Revisa que ningún nombre esté vacío e inténtalo otra vez.')
    } finally {
      setBusy(false)
    }
  }

  if (result) {
    return (
      <LinkList
        group={group}
        result={result}
        error={error}
        onCopied={(id) =>
          setState((s) => ({ ...s, result: { ...s.result, copied: { ...s.result.copied, [id]: true } } }))
        }
        onEdit={() => {
          if (confirm('Si editas el grupo tendrás que sortear de nuevo y enviar enlaces nuevos. ¿Continuar?')) {
            setError('')
            setState((s) => ({ ...s, result: null }))
          }
        }}
        onRedraw={() => {
          if (confirm('Se hará un sorteo nuevo y todos los enlaces cambiarán. ¿Continuar?')) runDraw()
        }}
      />
    )
  }

  return (
    <CreateGroup
      group={group}
      error={error}
      busy={busy}
      onChange={(g) => {
        setError('')
        setState((s) => ({ ...s, group: g }))
      }}
      onDraw={runDraw}
    />
  )
}
