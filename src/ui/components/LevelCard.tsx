import { useState } from 'react'
import { Link } from 'react-router-dom'
import { askLevel, currentLevels } from '../../app/manualLevel'
import { syncToWatch } from '../../app/sync'
import { levelText, type Sport } from '../../domain/manualLevel'
import { useDbQuery } from '../useDbQuery'

/** Mon niveau, et la main pour demander plus ou moins. */
export function LevelCard({ today }: { today: string }) {
  const [busy, setBusy] = useState(false)
  const l = useDbQuery(() => currentLevels(today), [today])
  if (!l) return null
  const ask = async (sport: Sport, step: 1 | -1) => {
    setBusy(true)
    await askLevel(sport, step, today)
    await syncToWatch(today)
    setBusy(false)
  }
  return (
    <section className="card space-y-3" aria-label="Mon niveau">
      <h2 className="display text-lg">Mon niveau</h2>
      {(['course', 'renfo'] as const).map((sport) => (
        <div key={sport} className="space-y-1.5">
          <p className="text-sm">
            <span className="font-semibold">{sport === 'course' ? '🏃 Course' : '💪 Renfo'} : </span>
            {levelText(l, sport)}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-secondary" disabled={busy} onClick={() => ask(sport, -1)}>
              Trop dur
            </button>
            <button className="btn-secondary" disabled={busy || l.hurt} onClick={() => ask(sport, 1)}>
              J’en veux plus
            </button>
          </div>
        </div>
      ))}
      <p className="text-xs text-muted">{l.hurt ? 'Douleur signalée ces 7 derniers jours : pas de hausse pour l’instant.' : 'Un cran à la fois. Essaie une séance avant d’en redemander.'}</p>
      <Link to="/evaluation" className="btn-secondary w-full">
        Refaire mes tests
      </Link>
    </section>
  )
}
