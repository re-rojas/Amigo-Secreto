import { useState } from 'react'
import WaxSeal from '../components/WaxSeal'
import { pairKey } from '../lib/draw'
import { newId } from '../lib/storage'

export default function CreateGroup({ group, onChange, onDraw, error }) {
  const [draft, setDraft] = useState('')
  const [inputError, setInputError] = useState('')
  const [openRow, setOpenRow] = useState(null)

  const { people, exclusions } = group
  const blocked = new Set(exclusions.map(([a, b]) => pairKey(a, b)))
  const exclusionsOf = (id) => people.filter((p) => p.id !== id && blocked.has(pairKey(id, p.id)))

  const set = (patch) => onChange({ ...group, ...patch })

  const addPerson = (e) => {
    e.preventDefault()
    const name = draft.trim().replace(/\s+/g, ' ')
    if (!name) return
    if (people.some((p) => p.name.toLocaleLowerCase('es') === name.toLocaleLowerCase('es'))) {
      setInputError(`Ya hay alguien llamado ${name}. Añade una inicial para distinguirlos.`)
      return
    }
    set({ people: [...people, { id: newId(), name }] })
    setDraft('')
    setInputError('')
  }

  const removePerson = (id) => {
    set({
      people: people.filter((p) => p.id !== id),
      exclusions: exclusions.filter(([a, b]) => a !== id && b !== id),
    })
    if (openRow === id) setOpenRow(null)
  }

  const toggleExclusion = (a, b) => {
    const key = pairKey(a, b)
    set({
      exclusions: blocked.has(key)
        ? exclusions.filter(([x, y]) => pairKey(x, y) !== key)
        : [...exclusions, [a, b]],
    })
  }

  const missing = Math.max(0, 3 - people.length)

  return (
    <main className="mx-auto max-w-md px-6 pt-14 pb-20">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-5xl font-extrabold tracking-tight">Amigo secreto</h1>
          <p className="mt-4 text-carbon/80 text-pretty">
            Anota a quienes participan y marca quiénes no deben tocarse entre sí. Cada persona recibe un enlace con
            su sobre cerrado.
          </p>
        </div>
        <WaxSeal initial="A" size={64} className="mt-1 shrink-0 -rotate-12" />
      </header>

      <section className="mt-12 space-y-6" aria-label="Datos del intercambio">
        <label className="block">
          <span className="text-sm font-medium">Nombre del grupo</span>
          <input
            className="field"
            value={group.name}
            onChange={(e) => set({ name: e.target.value })}
            placeholder="La familia, la oficina…"
            maxLength={60}
          />
        </label>
        <div className="grid grid-cols-2 gap-5">
          <label className="block">
            <span className="text-sm font-medium">Presupuesto</span>
            <input
              className="field"
              value={group.budget}
              onChange={(e) => set({ budget: e.target.value })}
              placeholder="$20.000"
              maxLength={30}
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium">Fecha del intercambio</span>
            <input
              className="field"
              value={group.date}
              onChange={(e) => set({ date: e.target.value })}
              placeholder="24 de diciembre"
              maxLength={40}
            />
          </label>
        </div>
        <p className="text-sm text-carbon/75">Los tres son opcionales y aparecen dentro de cada sobre.</p>
      </section>

      <section className="mt-12" aria-labelledby="participantes">
        <div className="flex items-baseline justify-between">
          <h2 id="participantes" className="text-lg font-bold">
            Participantes
          </h2>
          {people.length > 0 && <span className="text-sm text-carbon/75">{people.length} en total</span>}
        </div>

        <form onSubmit={addPerson} className="mt-3 flex items-end gap-3">
          <label className="flex-1">
            <span className="sr-only">Nombre de la persona</span>
            <input
              className="field font-hand text-lg"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value)
                if (inputError) setInputError('')
              }}
              placeholder="Escribe un nombre"
              maxLength={40}
              aria-invalid={!!inputError}
              aria-describedby={inputError ? 'name-error' : undefined}
            />
          </label>
          <button type="submit" className="btn-ink" disabled={!draft.trim()}>
            Añadir
          </button>
        </form>
        {inputError && (
          <p id="name-error" className="mt-2 text-sm font-medium text-lacre" role="alert">
            {inputError}
          </p>
        )}

        {people.length === 0 ? (
          <p className="mt-6 text-carbon/75">Empieza por ti y sigue con el resto. Pulsa Enter para añadir más rápido.</p>
        ) : (
          <ul className="mt-4">
            {people.map((p) => {
              const excluded = exclusionsOf(p.id)
              const expanded = openRow === p.id
              const others = people.filter((o) => o.id !== p.id)
              return (
                <li key={p.id} className="rule-dotted py-3">
                  <div className="flex items-center gap-3">
                    <span className="min-w-0 flex-1 truncate font-hand text-lg">{p.name}</span>
                    <button
                      type="button"
                      className="link-quiet shrink-0"
                      aria-expanded={expanded}
                      aria-controls={`excl-${p.id}`}
                      onClick={() => setOpenRow(expanded ? null : p.id)}
                      disabled={others.length === 0}
                    >
                      {excluded.length ? `No con ${excluded.length}` : 'Exclusiones'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removePerson(p.id)}
                      className="grid size-8 shrink-0 place-items-center rounded-full text-carbon/70 hover:bg-carbon/10 hover:text-carbon"
                      aria-label={`Quitar a ${p.name}`}
                    >
                      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                        <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>

                  {!expanded && excluded.length > 0 && (
                    <p className="mt-1 text-sm text-carbon/75">
                      No se tocan con {excluded.map((o) => o.name).join(', ')}
                    </p>
                  )}

                  {expanded && (
                    <div id={`excl-${p.id}`} className="mt-3">
                      <p className="text-sm text-carbon/80">
                        Marca a quienes no deben tocarse con {p.name}, en ningún sentido:
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {others.map((o) => {
                          const on = blocked.has(pairKey(p.id, o.id))
                          return (
                            <button
                              key={o.id}
                              type="button"
                              aria-pressed={on}
                              onClick={() => toggleExclusion(p.id, o.id)}
                              className={`rounded-full border-[1.5px] px-3 py-1 text-sm font-medium transition-colors ${
                                on
                                  ? 'border-carbon bg-carbon text-kraft'
                                  : 'border-carbon/40 hover:border-carbon'
                              }`}
                            >
                              {o.name}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <div className="mt-12">
        {error && (
          <p className="mb-4 font-medium text-lacre" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="btn-lacre w-full text-base" disabled={missing > 0} onClick={onDraw}>
          Sortear y cerrar los sobres
        </button>
        {missing > 0 && (
          <p className="mt-3 text-center text-sm text-carbon/75">
            {missing === 1 ? 'Falta 1 persona' : `Faltan ${missing} personas`} para poder sortear.
          </p>
        )}
      </div>
    </main>
  )
}
