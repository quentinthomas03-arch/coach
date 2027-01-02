import { acceptThirdRun, postponeThirdRun, thirdRunSuggested } from '../../app/frequency'
import { syncToWatch } from '../../app/sync'
import { useDbQuery } from '../useDbQuery'

/** Le coach propose une 3e sortie quand les 2 premières passent bien. */
export function FrequencyCard({ today }: { today: string }) {
  const suggested = useDbQuery(() => thirdRunSuggested(today), [today])
  if (!suggested) return null
  return (
    <section className="card tint tint-course space-y-2" aria-label="Proposition du coach">
      <h2 className="display text-lg">Prêt pour une 3e sortie ?</h2>
      <p className="text-sm">3 semaines complètes, un effort modéré et aucune douleur : tu peux passer à 3 courses par semaine.</p>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-secondary" onClick={() => postponeThirdRun(today)}>
          Pas encore
        </button>
        <button className="btn-primary" onClick={() => acceptThirdRun(today).then(() => syncToWatch(today))}>
          Passer à 3
        </button>
      </div>
    </section>
  )
}
