import { restartFrom } from '../../domain/signals'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDbQuery } from '../useDbQuery'
import { loadDepart, setAlcool } from '../../app/depart'
import { counter, parseLocal, savedMoney, smokeFreeStart, soberStart, toLocal, type Counter } from '../../domain/nouveauDepart'

/** Rafraîchit l'affichage chaque minute. */
function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(id)
  }, [])
  return now
}

function Tile({ emoji, label, c }: { emoji: string; label: string; c: Counter }) {
  return (
    <div className="border-t-[3px] border-ink pt-2">
      <p className="poster text-5xl">
        {c.days}
        <span className="text-2xl">j </span>
        {c.hours}
        <span className="text-2xl">h</span>
      </p>
      <p className="text-sm font-bold">
        <span aria-hidden>{emoji}</span> {c.started ? label.toLowerCase() : `${label.toLowerCase()} dans`}
      </p>
    </div>
  )
}

function AlcoolStart({ suggested, onCancel }: { suggested: string; onCancel: () => void }) {
  const [v, setV] = useState(suggested)
  return (
    <div className="rounded-card bg-surface/90 p-3 space-y-2">
      <label className="label" htmlFor="alc">
        Pause alcool à partir de
      </label>
      <input id="alc" type="datetime-local" className="field" value={v} onChange={(e) => setV(e.target.value)} />
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-secondary" onClick={onCancel}>
          Annuler
        </button>
        <button className="btn-primary" disabled={!v} onClick={() => setAlcool({ since: v }).then(onCancel)}>
          C’est parti
        </button>
      </div>
    </div>
  )
}

/** Carte en tête d'Aujourd'hui : compteurs, argent économisé, SOS envie. */
export function NouveauDepart() {
  const now = useNow()
  const [editing, setEditing] = useState(false)
  const d = useDbQuery(() => loadDepart(), [])
  if (!d) return null
  const smoke = d.tabac ? counter(restartFrom(smokeFreeStart(d.tabac, d.checkins), d.signals, 'fume', parseLocal(`${d.tabac.quitDate}T${d.tabac.quitTime ?? '00:00'}`)), now) : undefined
  const sober = d.alcool ? counter(restartFrom(soberStart(d.alcool, d.checkins), d.signals, 'boit', parseLocal(d.alcool.since)), now) : undefined
  const quit = d.tabac ? parseLocal(`${d.tabac.quitDate}T${d.tabac.quitTime ?? '00:00'}`) : undefined
  const sinceQuit = quit ? counter(quit, now) : undefined
  const money = d.tabac && sinceQuit?.started ? savedMoney(d.tabac, sinceQuit.totalHours) : 0
  return (
    <section className="hero -mx-4 -mt-3 border px-4 pt-4 pb-3 space-y-3" aria-label="Nouveau départ">
      <div className="flex items-baseline justify-between">
        <h2 className="display text-xl">Nouveau départ</h2>
        {money >= 1 && <p className="num text-sm font-semibold">💶 {Math.round(money)} € gardés</p>}
      </div>
      {(smoke || sober) && (
        <div className="grid grid-cols-2 gap-3">
          {smoke && <Tile emoji="🚭" label="Sans tabac" c={smoke} />}
          {sober && <Tile emoji="💧" label="Sans alcool" c={sober} />}
        </div>
      )}
      {d.tabac && (
        <Link to="/tabac?sos=1" className="btn-primary w-full text-lg">
          🆘 Envie de fumer
        </Link>
      )}
      {editing ? (
        <AlcoolStart suggested={d.alcool?.since ?? toLocal(new Date())} onCancel={() => setEditing(false)} />
      ) : (
        <div className="flex flex-wrap gap-x-4 text-sm underline font-medium">
          <Link to="/tabac" className="min-h-[36px] flex items-center">
            {d.tabac ? 'Date et heure d’arrêt' : 'Arrêter de fumer'}
          </Link>
          <button className="min-h-[36px] underline" onClick={() => setEditing(true)}>
            {d.alcool ? 'Modifier la pause alcool' : 'Commencer une pause alcool'}
          </button>
          <Link to="/suivi" className="min-h-[36px] flex items-center">
            Mes paliers
          </Link>
        </div>
      )}
    </section>
  )
}
