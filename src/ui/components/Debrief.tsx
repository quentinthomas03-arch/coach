import { askLevel } from '../../app/manualLevel'
import { syncToWatch } from '../../app/sync'
import { runDebrief } from '../../app/training.roadmap'
import { formatLongFr } from '../../domain/dates'
import { useDbQuery } from '../useDbQuery'

/** Après la course : ce que ton effort dit, et ce qui vient. */
export function Debrief({ today }: { today: string }) {
  const d = useDbQuery(() => runDebrief(today), [today])
  if (!d || d.rpe == null) return null
  const hard = d.rpe >= 7
  return (
    <section className="card tint tint-course space-y-2" aria-label="Débrief">
      <h2 className="display text-lg">Débrief · effort {d.rpe}/10</h2>
      <p className="text-sm">
        {d.rpe <= 3
          ? 'Très facile. Si toute la semaine ressemble à ça, tu sauteras un niveau lundi.'
          : hard
            ? 'C’était dur. Je ne monterai pas le niveau sur une semaine comme ça ; ralentis et garde de quoi parler.'
            : 'Bien dosé : c’est exactement l’effort qui fait progresser.'}
      </p>
      {d.next && (
        <p className="text-sm text-muted">
          Prochaine : {d.next.title}, {formatLongFr(d.next.date)}.
        </p>
      )}
      {hard && (
        <button className="btn-secondary w-full" onClick={() => askLevel('course', -1, today).then(() => syncToWatch(today))}>
          Baisser d’un cran
        </button>
      )}
    </section>
  )
}
