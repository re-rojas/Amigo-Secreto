import WaxSeal from './WaxSeal'

// phase: 'sealed' → 'cracked' → 'flap' → 'open'
// El sobre es puro CSS: fondo, tarjeta, bolsillo frontal y solapa con giro 3D.
export default function Envelope({ phase, initial, onOpen, children }) {
  const cracked = phase !== 'sealed'
  const flapOpen = phase === 'flap' || phase === 'open'
  const cardOut = phase === 'open'

  return (
    <div
      className="transition-[padding] duration-[650ms] ease-[var(--ease-paper)]"
      // espacio para que la tarjeta salga por arriba del sobre
      style={{ paddingTop: flapOpen ? '42%' : '0%' }}
    >
      <div className="envelope">
        <div className="envelope__back" />

        <div
          className="envelope__card px-[7%] pt-[6%]"
          style={{ transform: cardOut ? 'translateY(-66%)' : 'translateY(0)', zIndex: 2 }}
        >
          {children}
        </div>

        <div className="envelope__front" style={{ zIndex: 3 }} />

        <div className="envelope__flap-shadow" style={{ zIndex: flapOpen ? 1 : 4, opacity: flapOpen ? 0 : 1 }} />
        <div
          className="envelope__flap"
          style={{
            transform: flapOpen ? 'rotateX(180deg)' : 'rotateX(0deg)',
            // la solapa abierta queda detrás de la tarjeta
            zIndex: flapOpen ? 1 : 5,
          }}
        />

        {phase !== 'open' && (
          <button
            type="button"
            onClick={onOpen}
            disabled={cracked}
            aria-label="Romper el sello y abrir el sobre"
            className="seal-button absolute left-1/2 top-[58%] cursor-pointer rounded-full disabled:cursor-default"
            style={{ transform: 'translate(-50%, -50%)', zIndex: 6 }}
          >
            <WaxSeal initial={initial} cracked={cracked} size={92} />
          </button>
        )}
      </div>
    </div>
  )
}
