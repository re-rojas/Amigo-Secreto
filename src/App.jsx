import { useEffect, useState } from 'react'
import CreateGroup from './views/CreateGroup'
import LinkList from './views/LinkList'
import Reveal from './views/Reveal'
import { draw } from './lib/draw'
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

  if (code) return <Reveal code={code} />
  return <Organizer />
}

function Organizer() {
  const [state, setState] = usePersistentState()
  const [error, setError] = useState('')
  const { group, result } = state

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [!!result])

  const runDraw = () => {
    const pairs = draw(group.people, group.exclusions)
    if (!pairs) {
      setError('Con estas exclusiones no hay forma de repartir los sobres. Quita alguna e inténtalo otra vez.')
      return
    }
    setError('')
    setState((s) => ({ ...s, result: { pairs, copied: {} } }))
  }

  if (result) {
    return (
      <LinkList
        group={group}
        result={result}
        onCopied={(id) =>
          setState((s) => ({ ...s, result: { ...s.result, copied: { ...s.result.copied, [id]: true } } }))
        }
        onEdit={() => {
          if (confirm('Si editas el grupo tendrás que sortear de nuevo y enviar enlaces nuevos. ¿Continuar?'))
            setState((s) => ({ ...s, result: null }))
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
      onChange={(g) => {
        setError('')
        setState((s) => ({ ...s, group: g }))
      }}
      onDraw={runDraw}
    />
  )
}
