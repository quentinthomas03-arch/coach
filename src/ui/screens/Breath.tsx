import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getBreath, saveBreath } from '../../app/extras'
import { breathDelta } from '../../domain/breath'
import { clock } from '../../domain/circuits'
import { formatLongFr, todayISO } from '../../domain/dates'
import { Stepper } from '../components/Choice'
import { useElapsed, useWakeLock } from '../hooks/voice'
import { useDbQuery } from '../useDbQuery'

const signed = (s: number) => `${s > 0 ? '+' : ''}${s} s`

export function Breath() {
  useWakeLock()
  const nav = useNavigate()
  const list = useDbQuery(getBreath, [])
  const [floors, setFloors] = useState<number>()
  const [since, setSince] = useState<number | null>(null)
  const [climb, setClimb] = useState<number>()
  const elapsed = useElapsed(since)
  if (!list) return null
  const n = floors ?? list.at(-1)?.floors ?? 3
  const delta = breathDelta(list)
  const step = () => {
    if (climb == null) {
      setClimb(elapsed)
      setSince(Date.now())
      return
    }
    void saveBreath({ date: todayISO(), floors: n, climbSec: climb, recoverySec: elapsed })
    setSince(null)
    setClimb(undefined)
  }
  return (
    <div className="space-y-4">
      <h1 className="display text-3xl">Test du souffle</h1>
      <p className="text-sm text-muted">Monte toujours les mêmes étages, d’un pas soutenu sans courir. En haut, chronomètre le temps pour reparler normalement. Arrête-toi en cas de douleur à la poitrine, de malaise ou d’essoufflement anormal.</p>
      {since == null ? (
        <section className="card space-y-3">
          <Stepper label="Étages" value={n} onChange={setFloors} min={1} max={10} />
          <button className="btn-primary w-full" onClick={() => setSince(Date.now())}>
            Je commence à monter
          </button>
        </section>
      ) : (
        <section className="card text-center space-y-3 py-6">
          <p className="display text-xl">{climb == null ? 'Montée' : 'Récupération'}</p>
          <p className="poster text-7xl">{clock(elapsed)}</p>
          <button className="btn-primary w-full min-h-[72px] text-lg" onClick={step}>
            {climb == null ? 'Je suis en haut' : 'Je reparle normalement'}
          </button>
          <button className="btn-secondary w-full" onClick={() => { setSince(null); setClimb(undefined) }}>
            Annuler
          </button>
        </section>
      )}
      {list.length > 0 && (
        <section className="card space-y-1">
          <h2 className="display text-lg">Mes tests</h2>
          {delta && (
            <p className="text-sm font-semibold">
              Depuis le premier : montée {signed(delta.climbSec)}, récupération {signed(delta.recoverySec)}.
            </p>
          )}
          {list.slice(-6).reverse().map((r) => (
            <p key={r.date} className="text-sm num">
              {formatLongFr(r.date)} · {r.floors} ét. · montée {clock(r.climbSec)} · récup. {clock(r.recoverySec)}
            </p>
          ))}
        </section>
      )}
      <button className="btn-secondary w-full" onClick={() => nav('/aujourdhui')}>
        Retour
      </button>
    </div>
  )
}
