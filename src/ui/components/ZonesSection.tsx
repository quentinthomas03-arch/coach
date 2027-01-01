import { db } from '../../data/db'
import { addDays, todayISO } from '../../domain/dates'
import { hrMaxOf } from '../../domain/fitness'
import { hrZones } from '../../domain/hrZones'
import { useDbQuery } from '../useDbQuery'

export function ZonesSection() {
  const today = todayISO()
  const data = useDbQuery(async () => {
    const p = await db.profile.get('me')
    const rhr = (await db.wellness.where('date').between(addDays(today, -30), today, true, true).toArray()).map((w) => w.restingHr).filter((x): x is number => x != null)
    const rest = rhr.length >= 5 ? Math.round(rhr.reduce((a, b) => a + b, 0) / rhr.length) : undefined
    const max = hrMaxOf(p?.hrMax, p ? new Date(today).getFullYear() - p.birthYear : 35)
    return { max, rest, measured: !!p?.hrMax }
  }, [today])
  if (!data) return null
  return (
    <section className="card space-y-2 mb-4" aria-label="Zones cardiaques">
      <h2 className="display text-xl">Mes zones cardiaques</h2>
      <p className="text-xs text-muted">
        FC max {data.max} ({data.measured ? 'la tienne' : 'estimée d’après ton âge'}){data.rest ? `, repos ${data.rest} (moyenne de ta montre)` : ''}. Des repères, pas une mesure médicale.
      </p>
      <ul className="text-sm">
        {hrZones(data.max, data.rest).map((z) => (
          <li key={z.zone} className="flex justify-between py-0.5">
            <span>
              Z{z.zone} · {z.name}
            </span>
            <span className="num font-semibold">
              {z.fromBpm}–{z.toBpm}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
