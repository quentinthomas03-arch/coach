import { weekChallenge } from '../../app/training.roadmap'
import { CHALLENGE_TIERS } from '../../domain/challenge'
import { useDbQuery } from '../useDbQuery'

export function ChallengeCard({ today }: { today: string }) {
  const c = useDbQuery(() => weekChallenge(today), [today])
  if (!c) return null
  return (
    <section className="card space-y-1.5" aria-label="Défi de la semaine">
      <p className="text-xs font-semibold text-muted">
        Défi de la semaine · difficulté {c.tier}/{CHALLENGE_TIERS}
      </p>
      <p className="font-semibold">
        {c.success ? '✅ ' : '🎯 '}
        {c.text}
      </p>
      <progress className="w-full" value={Math.min(c.done, c.target)} max={c.target} aria-label="Avancement du défi" />
      <p className="text-sm text-muted num">
        {c.done} / {c.target}
        {c.success ? ' · réussi, le prochain sera plus costaud.' : ''}
      </p>
    </section>
  )
}
