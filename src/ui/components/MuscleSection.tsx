import { recoveryToday } from '../../app/training'
import { todayISO } from '../../domain/dates'
import { useDbQuery } from '../useDbQuery'

export function MuscleSection() {
  const today = todayISO()
  const list = useDbQuery(() => recoveryToday(today), [today])
  if (!list) return null
  return (
    <section className="card space-y-2 mb-4" aria-label="Récupération des muscles">
      <h2 className="display text-xl">Mes muscles</h2>
      <p className="text-xs text-muted">Estimation d’après tes séances d’hier et d’aujourd’hui. 100 % = frais.</p>
      <ul className="space-y-1.5">
        {list.map((m) => (
          <li key={m.muscle} className="flex items-center gap-2 text-sm">
            <span className="w-28 shrink-0">{m.muscle}</span>
            <span className="flex-1 h-3 rounded-full bg-surface2 overflow-hidden" aria-hidden>
              <span className={`block h-full ${m.pct >= 70 ? 'bg-accent' : 'bg-warn'}`} style={{ width: `${Math.max(4, m.pct)}%` }} />
            </span>
            <span className="num w-10 text-right">{m.pct} %</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
