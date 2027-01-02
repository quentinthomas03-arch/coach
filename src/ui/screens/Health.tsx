import { Link } from 'react-router-dom'
import { loadToday } from '../../app/daily'
import { loadDepart } from '../../app/depart'
import { db } from '../../data/db'
import { addDays, todayISO } from '../../domain/dates'
import { parseLocal, smokeFreeStart, soberStart } from '../../domain/nouveauDepart'
import { restartFrom } from '../../domain/signals'
import { healthTiles } from '../../domain/health'
import { BodyVisual } from '../components/BodyVisual'
import { WeightCard } from '../components/WeightCard'
import { NouveauDepart } from '../components/NouveauDepart'
import { StatTile } from '../components/Charts'
import { PageTitle } from '../Layout'
import { useDbQuery } from '../useDbQuery'
import { BreathDue, CheckinCard, NutritionCard, ReadinessBadge } from './Today'

export function Health() {
  const today = todayISO()
  const view = useDbQuery(() => loadToday(today), [today])
  const tiles = useDbQuery(async () => {
    const from = addDays(today, -30)
    const [well, body, depart] = await Promise.all([
      db.wellness.where('date').between(from, today, true, true).toArray(),
      db.bodyMetrics.where('date').between(from, today, true, true).toArray(),
      loadDepart(),
    ])
    const now = new Date()
    const days = (d: Date | undefined) => (d && d <= now ? Math.floor((now.getTime() - d.getTime()) / 86400000) : undefined)
    return healthTiles({
      today,
      wellness: well,
      weights: body.filter((b) => b.weightKg).map((b) => ({ date: b.date, kg: b.weightKg! })),
      smokeFreeDays: depart.tabac ? days(restartFrom(smokeFreeStart(depart.tabac, depart.checkins), depart.signals, 'fume', parseLocal(`${depart.tabac.quitDate}T${depart.tabac.quitTime ?? '00:00'}`))) : undefined,
      soberDays: depart.alcool ? days(restartFrom(soberStart(depart.alcool, depart.checkins), depart.signals, 'boit', parseLocal(depart.alcool.since))) : undefined,
    })
  }, [today])
  if (!view) return null
  return (
    <div className="space-y-4">
      <PageTitle sub="Les 7 derniers jours">Ma santé</PageTitle>
      {tiles && tiles.length > 0 ? (
        <div className="grid grid-cols-2 gap-2">
          {tiles.map((t) => (
            <StatTile key={t.label} label={t.label} value={t.value} sub={t.sub} />
          ))}
        </div>
      ) : (
        <p className="card text-sm text-muted">Sommeil, cœur au repos et poids s’afficheront ici dès que ta montre ou tes saisies les auront donnés.</p>
      )}
      <WeightCard />
      <BodyVisual />
      <ReadinessBadge view={view} />
      <CheckinCard key={view.checkin?.at ?? 'new'} today={today} initial={view.checkin} tabacPrep={!!view.tabac} />
      <NouveauDepart />
      <NutritionCard today={today} />
      <BreathDue today={today} />
      <Link to="/soir" className="btn-secondary w-full">
        🌙 Rituel du soir
      </Link>
    </div>
  )
}
