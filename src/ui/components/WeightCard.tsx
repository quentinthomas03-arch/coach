import { useState } from 'react'
import { startFiveKilos, weightGoal } from '../../app/weightGoal'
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
    return { list: list.filter((m) => m.weightKg), profile, careful: !!careful, goal: await weightGoal() }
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
      {d.goal ? (
        <div>
          <p className="font-semibold">
            Objectif : {d.goal.target} kg{d.goal.date ? ` au ${d.goal.date.split('-').reverse().slice(0, 2).join('/')}` : ''}
          </p>
          <progress className="w-full" max={d.goal.start.kg - d.goal.target} value={Math.max(0, d.goal.start.kg - (d.list.at(-1)?.weightKg ?? d.goal.start.kg))} aria-label="Avancement de l’objectif de poids" />
          <p className="text-sm text-muted">Environ 0,6 kg par semaine. Arrêter de fumer peut faire prendre un peu : si ça ralentit, on ne lâche rien sur le tabac.</p>
        </div>
      ) : (
        <button
          className="btn-secondary w-full"
          onClick={async () => {
            await db.bodyMetrics.put({ ...(await db.bodyMetrics.get(today)), date: today, weightKg: value })
            const warn = await startFiveKilos(value, today, d.profile?.heightCm)
            setMsg(warn.length ? warn.join(' ') : 'Objectif réglé : les repas proposés suivent.')
          }}
        >
          🎯 Perdre 5 kg en 2 mois (depuis {value} kg)
        </button>
      )}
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
