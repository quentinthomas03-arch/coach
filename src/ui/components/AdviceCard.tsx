import { Link } from 'react-router-dom'
import { todayAdvice } from '../../app/insights'
import { useDbQuery } from '../useDbQuery'

export function AdviceCard({ today }: { today: string }) {
  const a = useDbQuery(() => todayAdvice(today), [today])
  if (!a) return null
  return (
    <section className="card tint tint-course space-y-2" aria-label="Le conseil du jour">
      <p className="text-sm text-muted">Le conseil du jour</p>
      <h2 className="display text-xl">{a.title}</h2>
      <p className="text-sm">{a.why}</p>
      {a.to !== '/aujourdhui' && (
        <Link to={a.to} className="btn-secondary w-full">
          {a.action}
        </Link>
      )}
    </section>
  )
}
