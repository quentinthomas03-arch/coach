import { Link } from 'react-router-dom'
import { loadToday } from '../../app/daily'
import { todayISO } from '../../domain/dates'
import { AdviceCard } from '../components/AdviceCard'
import { BusyCard } from '../components/BusyCard'
import { ChallengeCard } from '../components/ChallengeCard'
import { FrequencyCard } from '../components/FrequencyCard'
import { TellCoach } from '../components/TellCoach'
import { PageTitle } from '../Layout'
import { useDbQuery } from '../useDbQuery'
import { EvaluationDue, Messages } from './Today'

export function CoachHub() {
  const today = todayISO()
  const view = useDbQuery(() => loadToday(today), [today])
  if (!view) return null
  return (
    <div className="space-y-4">
      <PageTitle>Coach</PageTitle>
      <TellCoach view={view} startOpen />
      <AdviceCard today={today} />
      <Messages list={view.messages} today={today} />
      <ChallengeCard today={today} />
      <FrequencyCard today={today} />
      <BusyCard today={today} />
      <EvaluationDue today={today} />
      <div className="grid grid-cols-2 gap-2">
        <Link to="/bilan" className="btn-secondary px-2">
          Mon bilan
        </Link>
        <Link to="/notes" className="btn-secondary px-2">
          Mes notes
        </Link>
      </div>
    </div>
  )
}
