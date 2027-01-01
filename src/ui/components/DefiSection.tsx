import { restartFrom, overlayCheckins } from '../../domain/signals'
import { parseLocal } from '../../domain/nouveauDepart'
import { useDbQuery } from '../useDbQuery'
import { loadDepart } from '../../app/depart'
import { badges, challenge, counter, smokeFreeStart, soberStart } from '../../domain/nouveauDepart'
import { rhrTrend } from '../../domain/tabac'
import { db } from '../../data/db'
import { addDays, todayISO } from '../../domain/dates'
import { LineChart } from './Charts'

/** Progrès : défi 30 jours, paliers et cœur au repos depuis l'arrêt. */
export function DefiSection() {
  const today = todayISO()
  const data = useDbQuery(async () => {
    const d = await loadDepart()
    const well = d.tabac ? await db.wellness.where('date').between(addDays(d.tabac.quitDate, -14), today, true, true).toArray() : []
    return { d, rhr: d.tabac ? rhrTrend(well, d.tabac.quitDate, today) : undefined }
  }, [today])
  if (!data) return null
  const { d, rhr } = data
  const now = new Date()
  const smoke = d.tabac ? counter(restartFrom(smokeFreeStart(d.tabac, d.checkins), d.signals, 'fume', parseLocal(`${d.tabac.quitDate}T${d.tabac.quitTime ?? '00:00'}`)), now) : undefined
  const sober = d.alcool ? counter(restartFrom(soberStart(d.alcool, d.checkins), d.signals, 'boit', parseLocal(d.alcool.since)), now) : undefined
  // Le défi démarre au premier jour entier après le dernier des deux départs prévus.
  const starts = [d.tabac?.quitDate, d.alcool?.since.slice(0, 10)].filter((x): x is string => !!x).sort()
  const start = starts.length ? addDays(starts[starts.length - 1], 1) : undefined
  const days = start ? challenge(start, today, overlayCheckins(d.checkins, d.signals)) : []
  const list = badges({
    smokeDays: smoke ? (smoke.started ? smoke.days : 0) : undefined,
    soberDays: sober ? (sober.started ? sober.days : 0) : undefined,
  })
  return (
    <section className="space-y-3" aria-label="Nouveau départ">
      {start && (
        <div className="card">
          <h2 className="display text-lg">Défi 30 jours</h2>
          <p className="text-sm text-muted mb-2">
            {days.filter((x) => x === 'reussi').length} jour(s) réussi(s). Un jour compte s’il n’y a ni cigarette ni verre déclaré.
          </p>
          <div className="grid grid-cols-10 gap-1.5">
            {days.map((x, i) => (
              <span
                key={i}
                aria-label={`Jour ${i + 1} : ${x === 'reussi' ? 'réussi' : x === 'rate' ? 'raté' : 'à venir'}`}
                className={`aspect-square rounded-full flex items-center justify-center text-[10px] num ${x === 'reussi' ? 'bg-accent text-on-accent font-bold' : x === 'rate' ? 'bg-warn/30' : 'bg-surface2 text-muted'}`}
              >
                {i + 1}
              </span>
            ))}
          </div>
        </div>
      )}
      {list.length > 0 && (
      <div className="card">
        <h2 className="display text-lg mb-2">Paliers</h2>
        <ul className="grid grid-cols-3 gap-2">
          {list.map((b) => (
            <li key={b.id} className={`rounded-card p-2 text-center ${b.done ? 'bg-accent text-on-accent' : 'bg-surface2'}`}>
              <span className={`block text-2xl ${b.done ? '' : 'grayscale opacity-50'}`} aria-hidden>
                {b.emoji}
              </span>
              <span className="block text-xs font-semibold leading-tight">{b.label}</span>
              <span className="block text-[11px]">{b.done ? 'gagné' : b.left}</span>
            </li>
          ))}
        </ul>
      </div>
      )}
      {rhr && rhr.weekly.length >= 2 && (
        <LineChart title="Ton cœur au repos depuis l’arrêt" unit="bpm" data={rhr.weekly.map((w) => ({ label: `${Number(w.weekStart.slice(8))}/${Number(w.weekStart.slice(5, 7))}`, value: w.avg }))} />
      )}
    </section>
  )
}
