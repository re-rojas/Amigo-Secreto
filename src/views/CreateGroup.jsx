import { useState } from 'react'
import WaxSeal from '../components/WaxSeal'
import { blockKey } from '../lib/draw'
import { newId } from '../lib/storage'
import { cleanText } from '../lib/codec'
import { groupDigits, onlyDigits, todayIso } from '../lib/format'

export default function CreateGroup({ group, onChange, onDraw, error, busy = false }) {
  const [draft, setDraft] = useState('')
  const [inputError, setInputError] = useState('')
  const [openRow, setOpenRow] = useState(null)

  // Exclusiones con dirección: [quién regala, a quién no puede regalarle]
  const { people, blocks } = group
  const blocked = new Set(blocks.map(([g, r]) => blockKey(g, r)))
  const isBlocked = (giver, receiver) => blocked.has(blockKey(giver, receiver))
  const othersOf = (id) => people.filter((o) => o.id !== id)
  const cannotGiveTo = (id) => othersOf(id).filter((o) => isBlocked(id, o.id))
  const cannotReceiveFrom = (id) => othersOf(id).filter((o) => isBlocked(o.id, id))

  const set = (patch) => onChange({ ...group, ...patch })

  const addPerson = (e) => {
    e.preventDefault()
    // Sin caracteres invisibles ni de control: el nombre que se ve es el que se cifra
    const name = cleanText(draft)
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
      blocks: blocks.filter(([g, r]) => g !== id && r !== id),
    })
    if (openRow === id) setOpenRow(null)
  }

  const toggleBlock = (giver, receiver) => {
    set({
      blocks: isBlocked(giver, receiver)
        ? blocks.filter(([g, r]) => !(g === giver && r === receiver))
        : [...blocks, [giver, receiver]],
    })
  }

  const missing = Math.max(0, 3 - people.length)

  return (
    <main className="mx-auto max-w-md px-5 pt-16 pb-6 min-[380px]:px-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-[2.5rem] leading-none font-extrabold tracking-tight min-[380px]:text-5xl">Amigo secreto</h1>
          <p className="mt-4 text-ink/80 text-pretty">
            Anota a quienes participan y marca quién no puede regalarle a quién. Cada persona recibe un enlace con su
            sobre cerrado.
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
        <div className="grid grid-cols-1 gap-6 min-[380px]:grid-cols-2 min-[380px]:gap-5">
          <label className="block">
            <span className="block text-sm font-medium">Presupuesto</span>
            {/* Solo dígitos: se guarda "20000" y se muestra "20.000" con el $ fijo delante */}
            <span className="relative block">
              <span className="pointer-events-none absolute top-1/2 left-0 -translate-y-1/2 pt-0.5 text-ink/75" aria-hidden="true">
                $
              </span>
              <input
                className="field pl-4"
                inputMode="numeric"
                autoComplete="off"
                enterKeyHint="next"
                value={groupDigits(group.budget)}
                onChange={(e) => set({ budget: onlyDigits(e.target.value) })}
                onPaste={(e) => {
                  e.preventDefault()
                  set({ budget: onlyDigits(e.clipboardData.getData('text')) })
                }}
                placeholder="20.000"
                aria-label="Presupuesto en pesos"
              />
            </span>
          </label>
          <div className="relative">
            <label htmlFor="fecha" className="block text-sm font-medium">
              Fecha del intercambio
            </label>
            <input
              id="fecha"
              type="date"
              className="field field-date"
              data-empty={!group.date}
              value={group.date}
              min={todayIso()}
              onChange={(e) => set({ date: e.target.value })}
              // Abre el calendario al tocar cualquier parte del campo, no solo el icono
              onClick={(e) => {
                try {
                  e.currentTarget.showPicker()
                } catch {
                  /* navegadores sin showPicker abren el suyo igual */
                }
              }}
            />
            {/* Fuera del flujo, en el hueco bajo el campo: no empuja ni descuadra la fila.
                Hace falta porque el selector de iOS no trae botón para borrar. */}
            {group.date && (
              <button
                type="button"
                className="link-quiet absolute top-full right-0 mt-1.5 text-ink/75"
                onClick={() => set({ date: '' })}
              >
                Quitar fecha
              </button>
            )}
          </div>
        </div>
        <p className="!mt-9 text-sm text-ink/75">Los tres son opcionales y aparecen al abrir cada sobre.</p>
      </section>

      <section className="mt-12" aria-labelledby="participantes">
        <div className="flex items-baseline justify-between">
          <h2 id="participantes" className="text-lg font-bold">
            Participantes
          </h2>
          {people.length > 0 && <span className="text-sm text-ink/75">{people.length} en total</span>}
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
              autoComplete="off"
              autoCapitalize="words"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="enter"
              aria-invalid={!!inputError}
              aria-describedby={inputError ? 'name-error' : undefined}
            />
          </label>
          <button type="submit" className="btn-ink" disabled={!draft.trim()}>
            Añadir
          </button>
        </form>
        {inputError && (
          <p id="name-error" className="mt-2 text-sm font-medium text-lacre-ink" role="alert">
            {inputError}
          </p>
        )}

        {people.length === 0 ? (
          <p className="mt-6 text-ink/75">Empieza por ti y sigue con el resto.</p>
        ) : (
          <ul className="mt-4">
            {people.map((p) => {
              const expanded = openRow === p.id
              const others = othersOf(p.id)
              const noGive = cannotGiveTo(p.id)
              const noReceive = cannotReceiveFrom(p.id)
              const rules = noGive.length + noReceive.length
              return (
                <li key={p.id} className="rule-dotted py-2">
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
                      {rules ? `${rules} ${rules === 1 ? 'exclusión' : 'exclusiones'}` : 'Exclusiones'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removePerson(p.id)}
                      className="-mr-2.5 grid size-11 shrink-0 place-items-center rounded-full text-ink/70 hover:bg-ink/10 hover:text-ink"
                      aria-label={`Quitar a ${p.name}`}
                    >
                      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                        <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>

                  {!expanded && rules > 0 && (
                    <div className="mt-0.5 space-y-0.5 text-sm text-ink/75">
                      {noGive.length > 0 && <p>No le regala a {noGive.map((o) => o.name).join(', ')}</p>}
                      {noReceive.length > 0 && <p>No recibe de {noReceive.map((o) => o.name).join(', ')}</p>}
                    </div>
                  )}
                  {!expanded && <Constraint person={p} others={others} noGive={noGive} noReceive={noReceive} />}

                  {expanded && (
                    <div id={`excl-${p.id}`} className="mt-3 mb-2 space-y-5">
                      <ChipGroup
                        legend={`${p.name} no puede regalarle a:`}
                        people={others}
                        isOn={(o) => isBlocked(p.id, o.id)}
                        onToggle={(o) => toggleBlock(p.id, o.id)}
                      />
                      <ChipGroup
                        legend={`No pueden regalarle a ${p.name}:`}
                        people={others}
                        isOn={(o) => isBlocked(o.id, p.id)}
                        onToggle={(o) => toggleBlock(o.id, p.id)}
                      />
                      <p className="text-sm text-ink/75">
                        Cada marca va en un solo sentido. Para que dos personas no se regalen entre sí, márcala en
                        las dos listas.
                      </p>
                      <Constraint person={p} others={others} noGive={noGive} noReceive={noReceive} />
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <div className="sticky bottom-0 -mx-5 mt-10 bg-linear-to-t from-paper from-70% to-transparent px-5 pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] min-[380px]:-mx-6 min-[380px]:px-6">
        {error && (
          <p className="mb-4 font-medium text-lacre-ink" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="btn-lacre w-full text-base" disabled={missing > 0 || busy} onClick={onDraw}>
          {busy ? 'Cerrando los sobres…' : 'Sortear y cerrar los sobres'}
        </button>
        {missing > 0 && (
          <p className="mt-3 text-center text-sm text-ink/75">
            {missing === 1 ? 'Falta 1 persona' : `Faltan ${missing} personas`} para poder sortear.
          </p>
        )}
      </div>
    </main>
  )
}

// Chips que se activan para marcar una exclusión en un sentido.
function ChipGroup({ legend, people, isOn, onToggle }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {people.map((o) => {
          const on = isOn(o)
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(o)}
              className={`min-h-10 rounded-full border-[1.5px] px-3.5 py-1.5 text-sm font-medium transition-colors ${
                on ? 'border-ink bg-ink text-paper line-through decoration-paper/60' : 'border-ink/40 hover:border-ink'
              }`}
            >
              {o.name}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

// Avisa cuando las exclusiones dejan a alguien sin opciones o con una sola,
// para que quien organiza vea la consecuencia antes de sortear.
function Constraint({ person, others, noGive, noReceive }) {
  const canGive = others.filter((o) => !noGive.includes(o))
  const canReceive = others.filter((o) => !noReceive.includes(o))
  const notes = []
  if (canReceive.length === 0) notes.push({ bad: true, text: `Nadie puede regalarle a ${person.name}.` })
  else if (canReceive.length === 1 && noReceive.length > 0)
    notes.push({ bad: false, text: `Solo ${canReceive[0].name} puede regalarle a ${person.name}.` })
  if (canGive.length === 0) notes.push({ bad: true, text: `${person.name} no tiene a quién regalarle.` })
  else if (canGive.length === 1 && noGive.length > 0)
    notes.push({ bad: false, text: `${person.name} solo puede regalarle a ${canGive[0].name}.` })
  if (!notes.length) return null
  return (
    <div className="mt-1 space-y-0.5 text-sm">
      {notes.map((n) => (
        <p key={n.text} className={n.bad ? 'font-medium text-lacre-ink' : 'font-medium'}>
          {n.text}
        </p>
      ))}
    </div>
  )
}
