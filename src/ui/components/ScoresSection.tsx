import { recentScores } from '../../app/coaching'
import { todayISO } from '../../domain/dates'
import { useDbQuery } from '../useDbQuery'

const day = (d: string) => new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(d + 'T12:00:00'))

/** Note de chaque séance courue avec la montre. */
export function ScoresSection() {
  const today = todayISO()
  const list = useDbQuery(() => recentScores(today), [today])
  if (!list) return null
  return (
    <section className="card space-y-3 mb-4" aria-label="Mes dernières séances">
      <h2 className="display text-xl">Mes dernières séances</h2>
      {!list.length && <p className="text-sm text-muted">Chaque sortie enregistrée avec ta montre (connectée dans Réglages) sera notée sur 100 ici.</p>}
      <ul className="divide-y divide-line">
        {list.map((s) => (
          <li key={s.sessionId} className="py-2 flex items-start gap-3">
            <p className="poster text-4xl w-14 shrink-0">{s.score}</p>
            <div>
              <p className="font-semibold">
                {s.title} <span className="text-muted font-normal">· {day(s.date)}</span>
              </p>
              <p className="num text-xs text-muted">{s.parts.map((p) => `${p.label} ${p.pct} %`).join(' · ')}</p>
              <p className="text-sm">{s.advice}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
