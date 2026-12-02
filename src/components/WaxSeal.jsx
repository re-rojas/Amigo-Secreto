// Sello de lacre: borde irregular de cera derramada, anillo estampado e inicial.
// Se dibuja dos veces recortado por la mitad para poder "romperlo".

function blobPath(cx, cy, r, seed = 3) {
  const pts = []
  const n = 22
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const wobble = Math.sin(a * 5 + seed) * 2.6 + Math.sin(a * 9 + seed * 2) * 1.6 + Math.cos(a * 3) * 1.2
    pts.push([cx + Math.cos(a) * (r + wobble), cy + Math.sin(a) * (r + wobble)])
  }
  // Curva suave que pasa por los puntos (Catmull-Rom → Bézier)
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(2)},${c1[1].toFixed(2)} ${c2[0].toFixed(2)},${c2[1].toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`
  }
  return d + 'Z'
}

const OUTER = blobPath(50, 50, 42)

function SealFace({ initial }) {
  return (
    <>
      <path d={OUTER} fill="var(--color-lacre)" />
      {/* brillo de cera */}
      <path d={OUTER} fill="url(#seal-sheen)" />
      <circle cx="50" cy="50" r="29" fill="none" stroke="var(--color-carbon)" strokeOpacity=".35" strokeWidth="2.5" />
      <circle cx="50" cy="50" r="29" fill="none" stroke="var(--color-kraft)" strokeOpacity=".22" strokeWidth="1" transform="translate(.6 .9)" />
      <circle cx="50" cy="50" r="23" fill="var(--color-carbon)" fillOpacity=".14" />
      <text
        x="50"
        y="51"
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="var(--font-hand)"
        fontWeight="700"
        fontSize="30"
        fill="var(--color-carbon)"
        fillOpacity=".45"
      >
        {initial}
      </text>
      <text
        x="50"
        y="50"
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="var(--font-hand)"
        fontWeight="700"
        fontSize="30"
        fill="var(--color-kraft)"
        fillOpacity=".38"
      >
        {initial}
      </text>
    </>
  )
}

export default function WaxSeal({ initial = '·', cracked = false, size = 88, className = '' }) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      aria-hidden="true"
      className={`${cracked ? 'is-cracked' : ''} ${className}`}
      style={{ filter: 'drop-shadow(0 3px 3px rgb(42 38 34 / .45))', overflow: 'visible' }}
    >
      <defs>
        <radialGradient id="seal-sheen" cx="35%" cy="30%" r="70%">
          <stop offset="0" stopColor="var(--color-kraft)" stopOpacity=".28" />
          <stop offset=".45" stopColor="var(--color-kraft)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--color-carbon)" stopOpacity=".35" />
        </radialGradient>
        {/* línea de fractura en zigzag */}
        <clipPath id="seal-left">
          <path d="M0,0 H52 L46,22 L55,40 L45,58 L54,78 L48,100 H0Z" />
        </clipPath>
        <clipPath id="seal-right">
          <path d="M100,0 H52 L46,22 L55,40 L45,58 L54,78 L48,100 H100Z" />
        </clipPath>
      </defs>
      <g className="seal-half seal-half--l" clipPath="url(#seal-left)" style={{ transformOrigin: '50% 60%' }}>
        <SealFace initial={initial} />
      </g>
      <g className="seal-half seal-half--r" clipPath="url(#seal-right)" style={{ transformOrigin: '50% 60%' }}>
        <SealFace initial={initial} />
      </g>
    </svg>
  )
}
