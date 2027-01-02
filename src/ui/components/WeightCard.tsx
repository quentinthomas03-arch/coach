import { useState } from 'react'
import { Link } from 'react-router-dom'
import { db, getSetting, setSetting } from '../../data/db'
import { todayISO } from '../../domain/dates'
import { useDbQuery } from '../useDbQuery'
import { Stepper } from './Choice'
import { LineChart } from './Charts'

export const CAREFUL_KEY = 'body.careful'

/** Le poids : une pesée en un geste, la tendance, et une reprise plus prudente si j'en ai pris. */
export function WeightCard() {
  const today = todayISO()
  const d = useDbQuery(async () => {
    const [list, profile, careful] = await Promise.all([db.bodyMetrics.orderBy('date').toArray(), db.profile.get('me'), getSetting<boolean>(CAREFUL_KEY)])
    return { list: list.filter((m) => m.weightKg), profile, careful: !!careful }
  }, [])
  const [kg, setKg] = useState<number>()
  const [msg, setMsg] = useState('')
  if (!d) return null
  const value = kg ?? d.list.at(-1)?.weightKg ?? d.profile?.weightKg ?? 75
  return (
    <section className="card space-y-3" aria-label="Mon poids">
      <h2 className="display text-lg">⚖️ Mon poids</h2>
      <Stepper label="Aujourd’hui" value={value} onChange={setKg} min={40} max={180} step={0.5} unit="kg" />
      <button
        className="btn-primary w-full"
        onClick={async () => {
          await db.bodyMetrics.put({ ...(await db.bodyMetrics.get(today)), date: today, weightKg: value })
          setMsg('Noté. Une pesée par semaine suffit, le même jour, le matin.')
        }}
      >
        Noter ma pesée
      </button>
      {msg && <p role="status" className="text-sm text-ok">{msg}</p>}
      <LineChart title="Tendance" unit="kg" data={d.list.slice(-12).map((m) => ({ label: m.date.split('-').reverse().slice(0, 2).join('/'), value: m.weightKg! }))} />
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 w-5 h-5" checked={d.careful} onChange={(e) => setSetting(CAREFUL_KEY, e.target.checked)} />
        <span>
          <b>J’ai pris du poids récemment</b> : reprise prudente. Aucun niveau de course sauté ; pense à la prévention après chaque sortie.
        </span>
      </label>
      <Link to="/nutrition" className="btn-secondary w-full">
        Objectif de poids et repas
      </Link>
    </section>
  )
}
