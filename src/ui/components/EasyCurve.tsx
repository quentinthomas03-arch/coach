import { db } from '../../data/db'
import { addDays, parseISODate, todayISO } from '../../domain/dates'
import { easyWeeks } from '../../domain/easy'
import { buildLoadEntries } from '../../domain/load'
import { useDbQuery } from '../useDbQuery'
import { LineChart } from './Charts'

const label = (d: string) => `${parseISODate(d).getDate()}/${parseISODate(d).getMonth() + 1}`
const pace = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} /km`

export function EasyCurve() {
  const weeks = useDbQuery(async () => {
    const today = todayISO()
    const from = addDays(today, -90)
    const [acts, sessions, fb] = await Promise.all([
      db.activities.where('date').between(from, today, true, true).toArray(),
      db.sessions.where('date').between(from, today, true, true).toArray(),
      db.feedback.where('date').between(from, today, true, true).toArray(),
    ])
    return easyWeeks(buildLoadEntries(acts, sessions, fb), acts, today)
  }, [])
  if (!weeks) return null
  const effort = weeks.filter((w) => w.effort != null).map((w) => ({ label: `Semaine du ${label(w.start)}`, value: w.effort! }))
  const speed = weeks.filter((w) => w.pace != null).map((w) => ({ label: `Semaine du ${label(w.start)}`, value: Math.round((3600 / w.pace!) * 10) / 10, detail: pace(w.pace!) }))
  return (
    <section className="space-y-2" aria-label="Ça devient facile">
      <h2 className="display text-lg">Ça devient facile ?</h2>
      {effort.length < 2 ? (
        <p className="card text-sm text-muted">La courbe apparaît après deux semaines de course avec ton effort noté.</p>
      ) : (
        <p className="text-sm text-muted">L’effort qui baisse ou la courbe d’allure qui monte : les deux sont des progrès.</p>
      )}
      <LineChart title="Effort moyen en course" unit="/10" data={effort} />
      <LineChart title="Allure moyenne (plus haut = plus vite)" unit="km/h" data={speed} />
    </section>
  )
}
