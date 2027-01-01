import { progressData } from '../../app/insights'
import { todayISO } from '../../domain/dates'
import { formatPace } from '../../domain/workout'
import { useDbQuery } from '../useDbQuery'
import { LineChart } from './Charts'

export function ProgressTrends() {
  const today = todayISO()
  const d = useDbQuery(() => progressData(today), [today])
  if (!d) return null
  const e = d.efficiency
  const gain = e.length >= 2 ? e[0].pace - e[e.length - 1].pace : 0
  return (
    <section className="card space-y-3 mb-4" aria-label="Mes tendances">
      <h2 className="display text-xl">Mes tendances</h2>
      <h3 className="font-semibold">Allure à cardio égal</h3>
      {e.length < 2 ? (
        <p className="text-sm text-muted">Il faut des sorties avec la montre sur au moins deux semaines différentes.</p>
      ) : (
        <>
          <p className="text-sm">
            {formatPace(e[e.length - 1].pace)}/km à 70 % de ta FC max · {gain > 0 ? `${gain} s/km de mieux` : gain < 0 ? `${-gain} s/km de moins bien` : 'stable'} depuis le début.
          </p>
          <LineChart title="Plus c’est bas, mieux c’est" unit="s/km" data={e.map((p) => ({ label: `${Number(p.weekStart.slice(8))}/${Number(p.weekStart.slice(5, 7))}`, value: p.pace }))} />
        </>
      )}
      <h3 className="font-semibold">Renfo</h3>
      {!d.strength.length && <p className="text-sm text-muted">Termine une séance de renfo pour démarrer le suivi.</p>}
      {d.strength.slice(0, 8).map((s) => (
        <p key={s.name + s.unit} className="text-sm flex justify-between gap-3">
          <span>{s.name}</span>
          <span className="num font-semibold shrink-0">
            {s.times > 1 ? `${s.first} → ` : ''}
            {s.last} {s.unit === 's' ? 's' : 'rép.'}
          </span>
        </p>
      ))}
      <h3 className="font-semibold">Tes habitudes</h3>
      {d.effects.length ? (
        d.effects.map((x) => (
          <p key={x.habit} className="text-sm">
            {x.text}
          </p>
        ))
      ) : (
        <p className="text-sm text-muted">Rien de net pour l’instant : il faut plusieurs séances notées et des checks du matin.</p>
      )}
    </section>
  )
}
