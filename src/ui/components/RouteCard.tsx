import { useState } from 'react'
import { currentLevels } from '../../app/manualLevel'
import { syncToWatch } from '../../app/sync'
import { placeFromTest } from '../../app/training.roadmap'
import { REPRISE_LEVELS } from '../../domain/reprise'
import { weeksLeft } from '../../domain/roadmap'
import { Stepper } from './Choice'
import { useDbQuery } from '../useDbQuery'

/** La frise des 9 niveaux vers 30 min, et le test pour sauter les étapes déjà acquises. */
export function RouteCard({ today }: { today: string }) {
  const l = useDbQuery(() => currentLevels(today), [today])
  const [minutes, setMinutes] = useState(20)
  const [effort, setEffort] = useState(5)
  const [msg, setMsg] = useState('')
  if (!l) return null
  const done = l.mode === 'forme'
  return (
    <section className="card space-y-3" aria-label="Ma route vers 30 minutes">
      <h2 className="display text-lg">Ma route vers 30 min</h2>
      <p className="text-sm text-muted">
        {done ? 'Objectif atteint : place à la forme continue.' : `Environ ${weeksLeft(l.repriseLevel)} semaines si elles se passent bien, moins si c’est facile.`}
      </p>
      {!done && (
      <ol className="space-y-1">
        {REPRISE_LEVELS.map((r) => {
          const past = r.level < l.repriseLevel
          const here = r.level === l.repriseLevel
          return (
            <li key={r.level} className={`flex items-center gap-2 rounded-btn px-2 py-1.5 text-sm ${here ? 'bg-accent text-on-accent font-semibold' : past ? 'text-muted' : ''}`} aria-current={here ? 'step' : undefined}>
              <span className="num w-5 shrink-0" aria-hidden>
                {past ? '✓' : r.level}
              </span>
              {r.label}
              {here ? ' · tu es ici' : ''}
            </li>
          )
        })}
      </ol>
      )}
      <details>
        <summary className="text-sm font-semibold min-h-[44px] flex items-center">{done ? 'Pas si sûr après la coupure ? Faire le test' : 'Je pense être plus loin : faire le test'}</summary>
        <div className="space-y-2">
          <p className="text-sm">Après 5 min de marche, cours tranquillement, en pouvant parler. Arrête dès que ce n’est plus le cas, ou à 30 min. Aucune douleur tolérée.</p>
          <Stepper label="J’ai tenu" value={minutes} onChange={setMinutes} min={1} max={30} unit="min" />
          <Stepper label="Effort ressenti" value={effort} onChange={setEffort} min={1} max={10} unit="/10" />
          <button
            className="btn-primary w-full"
            disabled={l.hurt}
            onClick={async () => {
              await placeFromTest(minutes, effort, today)
              await syncToWatch(today)
              setMsg('Niveau et plan mis à jour.')
            }}
          >
            Placer mon niveau
          </button>
          {l.hurt && <p className="text-sm text-muted">Douleur signalée cette semaine : le test attendra.</p>}
          {msg && <p className="text-sm" role="status">{msg}</p>}
        </div>
      </details>
    </section>
  )
}
