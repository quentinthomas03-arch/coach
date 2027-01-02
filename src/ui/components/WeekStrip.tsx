import { Link } from 'react-router-dom'
import { db } from '../../data/db'
import { addDays, mondayOf } from '../../domain/dates'
import { useDbQuery } from '../useDbQuery'

/** La semaine d'un coup d'œil : fait, prévu, repos. */
export function WeekStrip({ today }: { today: string }) {
  const start = mondayOf(today)
  const sessions = useDbQuery(() => db.sessions.where('date').between(start, addDays(start, 7), true, false).toArray(), [start])
  if (!sessions) return null
  return (
    <Link to="/semaine" className="grid grid-cols-7 gap-1" aria-label="Ma semaine">
      {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((l, i) => {
        const date = addDays(start, i)
        const list = sessions.filter((s) => s.date === date && s.kind !== 'repos' && s.status !== 'skipped')
        const done = list.some((s) => s.status === 'done')
        const planned = list.some((s) => s.status === 'planned')
        return (
          <span key={i} className={`flex flex-col items-center gap-1 py-1.5 rounded-btn ${date === today ? 'bg-surface shadow' : ''}`}>
            <span className="text-xs text-muted">{l}</span>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${done ? 'bg-accent text-on-accent' : planned ? 'border-2 border-ink' : 'bg-surface2'}`} aria-label={done ? 'fait' : planned ? 'prévu' : 'repos'}>
              {done ? '✓' : ''}
            </span>
          </span>
        )
      })}
    </Link>
  )
}
