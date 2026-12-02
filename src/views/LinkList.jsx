import { useState } from 'react'
import WaxSeal from '../components/WaxSeal'
import { encodeEnvelope, envelopeUrl } from '../lib/codec'

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Fallback para navegadores sin Clipboard API o fuera de HTTPS
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}

export default function LinkList({ group, result, onCopied, onEdit, onRedraw }) {
  const [justCopied, setJustCopied] = useState(null)
  const byId = Object.fromEntries(group.people.map((p) => [p.id, p]))

  const envelopes = result.pairs.map(({ giverId, receiverId }) => {
    const to = byId[giverId]?.name ?? ''
    const code = encodeEnvelope({
      to,
      gift: byId[receiverId]?.name ?? '',
      group: group.name.trim(),
      budget: group.budget.trim(),
      date: group.date.trim(),
    })
    const url = envelopeUrl(code)
    const message = `Hola ${to}, este es tu sobre del amigo secreto${
      group.name.trim() ? ` de ${group.name.trim()}` : ''
    }. Ábrelo solo tú: ${url}`
    return { id: giverId, to, url, message }
  })

  const copied = result.copied ?? {}
  const done = envelopes.filter((e) => copied[e.id]).length

  const copy = async (env) => {
    if (await copyText(env.url)) {
      onCopied(env.id)
      setJustCopied(env.id)
      setTimeout(() => setJustCopied((c) => (c === env.id ? null : c)), 1800)
    }
  }

  return (
    <main className="mx-auto max-w-md px-6 pt-14 pb-20">
      <header>
        {group.name.trim() && <p className="text-sm font-medium text-carbon/75">{group.name.trim()}</p>}
        <h1 className="mt-1 text-5xl font-extrabold tracking-tight">Sobres cerrados</h1>
        <p className="mt-4 text-carbon/80 text-pretty">
          Envía a cada persona su enlace: solo verá a quién le toca regalar. Si tú también participas, no abras los
          sobres de los demás.
        </p>
      </header>

      <p className="mt-10 text-sm font-medium" aria-live="polite">
        {done === envelopes.length
          ? 'Todos los enlaces copiados.'
          : `${done} de ${envelopes.length} enlaces copiados`}
      </p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-carbon/12" aria-hidden="true">
        <div
          className="h-full rounded-full bg-carbon transition-[width] duration-500"
          style={{ width: `${(done / envelopes.length) * 100}%` }}
        />
      </div>

      <ul className="mt-6">
        {envelopes.map((env) => {
          const isCopied = !!copied[env.id]
          const flash = justCopied === env.id
          return (
            <li key={env.id} className="rule-dotted flex items-center gap-3 py-3.5">
              <WaxSeal
                initial={env.to.charAt(0).toUpperCase()}
                size={34}
                className={`shrink-0 transition-opacity ${isCopied ? 'opacity-40' : ''}`}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-hand text-lg leading-tight">
                  <span className="sr-only">Sobre para </span>
                  {env.to}
                </p>
                <p className="text-sm text-carbon/75">{isCopied ? 'Enlace copiado' : 'Sin enviar'}</p>
              </div>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(env.message)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onCopied(env.id)}
                className="grid size-10 shrink-0 place-items-center rounded-md text-carbon/80 hover:bg-carbon/10 hover:text-carbon"
                aria-label={`Enviar el sobre de ${env.to} por WhatsApp`}
                title="Enviar por WhatsApp"
              >
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor">
                  <path d="M12 2.2A9.8 9.8 0 0 0 3.6 17l-1.3 4.8 4.9-1.3A9.8 9.8 0 1 0 12 2.2Zm0 17.9c-1.5 0-2.9-.4-4.2-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8.1 8.1 0 1 1 12 20.1Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.9 2.3 1 2.5c.1.2 1.7 2.6 4.1 3.6 1.5.7 2.1.7 2.9.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.2Z" />
                </svg>
              </a>
              <button
                type="button"
                onClick={() => copy(env)}
                className={`btn-ink w-[7.5rem] shrink-0 ${flash ? 'border-carbon bg-carbon text-kraft hover:bg-carbon' : ''}`}
              >
                {flash ? 'Copiado' : 'Copiar enlace'}
              </button>
            </li>
          )
        })}
      </ul>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4">
        <button type="button" className="link-quiet" onClick={onEdit}>
          Editar participantes
        </button>
        <button type="button" className="link-quiet" onClick={onRedraw}>
          Volver a sortear
        </button>
      </div>
      <p className="mt-3 text-sm text-carbon/75">
        Ambas opciones cambian todos los enlaces. Los que ya enviaste dejarán de coincidir con el nuevo sorteo.
      </p>
    </main>
  )
}
