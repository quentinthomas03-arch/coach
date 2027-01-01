/**
 * Petit bonhomme qui montre le mouvement : il passe en boucle de la position A à la position B.
 * Dessin maison en SVG (aucune image externe, fonctionne hors ligne).
 * Repère 120 × 90, sol à y = 82. Chaque pose = tête puis traits (polylignes).
 */
type Pt = [number, number]
interface Pose {
  head: Pt
  lines: Pt[][]
}
interface Move {
  a: Pose
  b: Pose
  prop?: 'wall' | 'step'
}

/** dos (épaule → hanche), jambe (hanche → genou → pied), autre jambe, bras (épaule → coude → main). */
const p = (head: Pt, back: Pt[], leg: Pt[], leg2: Pt[], arm: Pt[]): Pose => ({ head, lines: [back, leg, leg2, arm] })

const MOVES: Record<string, Move> = {
  squat: {
    a: p([60, 14], [[60, 23], [60, 48]], [[60, 48], [62, 65], [62, 82]], [[60, 48], [58, 65], [56, 82]], [[60, 27], [64, 38], [68, 46]]),
    b: p([66, 30], [[63, 39], [48, 62]], [[48, 62], [70, 62], [62, 82]], [[48, 62], [66, 64], [56, 82]], [[63, 42], [76, 46], [88, 44]]),
  },
  pont: {
    a: p([18, 76], [[26, 78], [52, 78]], [[52, 78], [68, 60], [76, 82]], [[52, 78], [64, 60], [70, 82]], [[28, 80], [40, 81], [52, 81]]),
    b: p([18, 76], [[26, 76], [52, 62]], [[52, 62], [72, 60], [76, 82]], [[52, 62], [68, 60], [70, 82]], [[28, 80], [40, 81], [52, 81]]),
  },
  mollets: {
    a: p([60, 16], [[60, 25], [60, 50]], [[60, 50], [60, 66], [60, 82]], [[60, 50], [58, 66], [58, 82]], [[60, 29], [72, 34], [86, 32]]),
    b: p([60, 8], [[60, 17], [60, 42]], [[60, 42], [60, 58], [62, 74]], [[60, 42], [58, 58], [60, 74]], [[60, 21], [72, 30], [86, 32]]),
    prop: 'wall',
  },
  planche: {
    a: p([26, 58], [[34, 63], [62, 69]], [[62, 69], [80, 74], [98, 81]], [[62, 69], [80, 76], [96, 82]], [[34, 63], [34, 81], [20, 81]]),
    b: p([26, 55], [[34, 60], [62, 66]], [[62, 66], [80, 73], [98, 81]], [[62, 66], [80, 75], [96, 82]], [[34, 60], [34, 81], [20, 81]]),
  },
  lateral: {
    a: p([28, 54], [[34, 62], [60, 78]], [[60, 78], [80, 80], [100, 81]], [[60, 78], [80, 81], [100, 82]], [[34, 62], [34, 81], [48, 81]]),
    b: p([28, 44], [[34, 52], [62, 64]], [[62, 64], [82, 73], [100, 81]], [[62, 64], [82, 75], [100, 82]], [[34, 52], [34, 81], [48, 81]]),
  },
  deadbug: {
    a: p([24, 74], [[32, 78], [62, 78]], [[62, 78], [66, 56], [84, 58]], [[62, 78], [62, 56], [80, 56]], [[34, 76], [34, 60], [34, 46]]),
    b: p([24, 74], [[32, 78], [62, 78]], [[62, 78], [82, 72], [106, 72]], [[62, 78], [62, 56], [80, 56]], [[34, 76], [20, 66], [8, 60]]),
  },
  fente: {
    a: p([58, 14], [[58, 23], [58, 48]], [[58, 48], [60, 65], [60, 82]], [[58, 48], [56, 65], [54, 82]], [[58, 27], [64, 38], [62, 48]]),
    b: p([58, 30], [[58, 39], [58, 62]], [[58, 62], [78, 62], [78, 82]], [[58, 62], [50, 80], [32, 82]], [[58, 43], [64, 54], [62, 62]]),
  },
  marche: {
    a: p([46, 22], [[46, 31], [46, 54]], [[46, 54], [66, 54], [70, 70]], [[46, 54], [46, 68], [44, 82]], [[46, 35], [54, 44], [58, 52]]),
    b: p([70, 10], [[70, 19], [70, 42]], [[70, 42], [71, 56], [72, 70]], [[70, 42], [68, 56], [66, 70]], [[70, 23], [74, 34], [74, 44]]),
    prop: 'step',
  },
  chaise: {
    a: p([32, 24], [[32, 33], [32, 58]], [[32, 58], [54, 60], [56, 82]], [[32, 58], [50, 60], [50, 82]], [[32, 37], [40, 48], [50, 56]]),
    b: p([32, 28], [[32, 37], [32, 62]], [[32, 62], [56, 62], [56, 82]], [[32, 62], [52, 62], [50, 82]], [[32, 41], [40, 52], [50, 60]]),
    prop: 'wall',
  },
  equilibre: {
    a: p([60, 14], [[60, 23], [60, 49]], [[60, 49], [61, 66], [60, 82]], [[60, 49], [74, 58], [66, 72]], [[60, 27], [48, 36], [38, 34]]),
    b: p([64, 16], [[62, 25], [59, 49]], [[59, 49], [63, 66], [60, 82]], [[59, 49], [76, 55], [72, 70]], [[62, 29], [76, 32], [86, 26]]),
  },
  clamshell: {
    a: p([22, 66], [[30, 70], [56, 76]], [[56, 76], [76, 66], [64, 80]], [[56, 76], [78, 68], [64, 82]], [[30, 70], [40, 80], [52, 74]]),
    b: p([22, 66], [[30, 70], [56, 76]], [[56, 76], [70, 48], [66, 78]], [[56, 76], [78, 68], [64, 82]], [[30, 70], [40, 80], [52, 74]]),
  },
  pompes: {
    a: p([38, 24], [[44, 32], [62, 55]], [[62, 55], [73, 68], [84, 82]], [[62, 55], [71, 70], [80, 82]], [[44, 32], [32, 44], [22, 56]]),
    b: p([24, 36], [[31, 43], [55, 60]], [[55, 60], [70, 72], [84, 82]], [[55, 60], [68, 73], [80, 82]], [[31, 43], [36, 58], [22, 56]]),
    prop: 'step',
  },
  souleve: {
    a: p([74, 38], [[68, 45], [48, 56]], [[48, 56], [62, 66], [58, 82]], [[48, 56], [58, 68], [52, 82]], [[68, 47], [68, 60], [68, 72]]),
    b: p([58, 13], [[58, 22], [58, 48]], [[58, 48], [59, 65], [58, 82]], [[58, 48], [54, 65], [52, 82]], [[58, 26], [61, 40], [62, 52]]),
  },
  birddog: {
    a: p([28, 50], [[36, 56], [68, 58]], [[68, 58], [70, 81], [88, 81]], [[68, 58], [66, 81], [84, 82]], [[36, 56], [36, 68], [36, 81]]),
    b: p([28, 50], [[36, 56], [68, 58]], [[68, 58], [88, 56], [110, 52]], [[68, 58], [66, 81], [84, 82]], [[36, 56], [22, 50], [8, 46]]),
  },
}

const BY_EXERCISE: Record<string, string> = {
  squat: 'squat',
  'goblet-squat': 'squat',
  'pont-fessier': 'pont',
  'pont-ischios': 'pont',
  'mollets-marche': 'mollets',
  'mollets-sol': 'mollets',
  'mollets-excentriques': 'mollets',
  'gainage-ventral': 'planche',
  'gainage-lateral': 'lateral',
  'dead-bug': 'deadbug',
  'fente-arriere': 'fente',
  'step-up': 'marche',
  'descente-marche': 'marche',
  chaise: 'chaise',
  equilibre: 'equilibre',
  'short-foot': 'equilibre',
  clamshell: 'clamshell',
  'pompes-inclinees': 'pompes',
  'kb-deadlift': 'souleve',
  'bird-dog': 'birddog',
}

const path = (pose: Pose) => pose.lines.map((l) => 'M' + l.map(([x, y]) => `${x} ${y}`).join(' L')).join(' ')

export function ExerciseFigure({ id }: { id: string }) {
  const m = MOVES[BY_EXERCISE[id]]
  if (!m) return null
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const anim = (attr: string, a: string | number, b: string | number) =>
    still ? null : <animate attributeName={attr} values={`${a};${a};${b};${b};${a}`} keyTimes="0;0.15;0.5;0.65;1" dur="3.2s" repeatCount="indefinite" />
  return (
    <svg viewBox="0 0 120 90" className="w-full max-h-48 rounded-card bg-surface2" role="img" aria-label="Démonstration du mouvement">
      <line x1="4" x2="116" y1="84" y2="84" stroke="rgb(var(--line))" strokeWidth="2" />
      {m.prop === 'wall' && <rect x={m === MOVES.chaise ? 24 : 88} y="6" width="5" height="78" fill="rgb(var(--line))" />}
      {m.prop === 'step' && <rect x={m === MOVES.pompes ? 8 : 58} y={m === MOVES.pompes ? 58 : 72} width={m === MOVES.pompes ? 22 : 34} height={m === MOVES.pompes ? 26 : 12} fill="rgb(var(--line))" />}
      <g fill="none" stroke="rgb(var(--accent-ink))" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d={path(m.a)}>{anim('d', path(m.a), path(m.b))}</path>
      </g>
      <circle cx={m.a.head[0]} cy={m.a.head[1]} r="7" fill="rgb(var(--accent-ink))">
        {anim('cx', m.a.head[0], m.b.head[0])}
        {anim('cy', m.a.head[1], m.b.head[1])}
      </circle>
    </svg>
  )
}
