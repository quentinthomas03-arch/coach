import { useState } from 'react'
import { Link } from 'react-router-dom'
import { loadToday } from '../../app/daily'
import { db } from '../../data/db'
import { todayISO } from '../../domain/dates'
import { PageTitle } from '../Layout'
import { useDbQuery } from '../useDbQuery'

const DAYS = ['😮‍💨 Lourde', '🙂 Correcte', '😄 Bonne']

/** Rituel du soir : heure de coucher, détente guidée, deux questions. */
export function Evening() {
  const today = todayISO()
  const view = useDbQuery(() => loadToday(today), [today])
  const [day, setDay] = useState('')
  const [good, setGood] = useState('')
  const [saved, setSaved] = useState(false)
  return (
    <div className="space-y-4">
      <PageTitle sub="5 minutes pour bien finir">Rituel du soir</PageTitle>
      {view?.bedtimeTonight && (
        <section className="card tint tint-sommeil">
          <p className="text-sm text-muted">Au lit vers</p>
          <p className="poster text-6xl">{view.bedtimeTonight.time}</p>
          <p className="text-sm text-muted">{view.bedtimeTonight.why}</p>
        </section>
      )}
      <Link to="/routine/soir" className="btn-secondary w-full">
        🧘 Détente guidée
      </Link>
      <section className="card space-y-3">
        <p className="font-semibold">Ta journée ?</p>
        <div className="grid grid-cols-3 gap-2">
          {DAYS.map((d) => (
            <button key={d} className={`pill px-1 ${day === d ? 'pill-on' : ''}`} aria-pressed={day === d} onClick={() => setDay(d)}>
              {d}
            </button>
          ))}
        </div>
        <label className="label" htmlFor="good">Une chose bien aujourd’hui</label>
        <input id="good" className="field" value={good} onChange={(e) => setGood(e.target.value)} />
        <button
          className="btn-primary w-full"
          disabled={!day && !good.trim()}
          onClick={async () => {
            const text = [day && `Journée : ${day}`, good.trim() && `Bien : ${good.trim()}`].filter(Boolean).join(' · ')
            await db.notes.add({ date: today, text, at: new Date().toISOString() })
            setSaved(true)
            setGood('')
            setDay('')
          }}
        >
          Enregistrer
        </button>
        {saved && <p role="status" className="text-sm text-ok">Noté. Bonne nuit.</p>}
      </section>
    </div>
  )
}
