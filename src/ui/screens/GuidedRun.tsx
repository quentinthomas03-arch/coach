import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useParams } from 'react-router-dom'
import { markDone } from '../../app/plan'
import { db } from '../../data/db'
import { clock } from '../../domain/circuits'
import { flattenSteps } from '../../domain/laps'
import { formatPace } from '../../domain/workout'
import { VoiceButton } from '../components/VoiceButton'
import { beep, say, useElapsed, useWakeLock } from '../hooks/voice'

/** Séance de course guidée à la voix par le téléphone, sans montre. */
export function GuidedRun() {
  const { id } = useParams()
  const nav = useNavigate()
  const session = useLiveQuery(() => db.sessions.get(id ?? ''), [id])
  const [i, setI] = useState(-1)
  const [since, setSince] = useState<number | null>(null)
  const spoken = useRef(-1)
  useWakeLock()
  const elapsed = useElapsed(since)
  const steps = session?.workout ? flattenSteps(session.workout) : []
  const step = steps[i]
  const left = step?.durationSec != null ? step.durationSec - elapsed : undefined

  const go = (n: number) => {
    setI(n)
    setSince(Date.now())
  }

  useEffect(() => {
    if (!step) {
      if (i >= 0 && steps.length && spoken.current !== i) {
        spoken.current = i
        say('Séance terminée, bravo !')
      }
      return
    }
    if (spoken.current !== i) {
      spoken.current = i
      beep(1040, 300)
      const dur = step.durationSec ? (step.durationSec >= 60 ? `${Math.round(step.durationSec / 60)} minutes` : `${step.durationSec} secondes`) : ''
      say(`${step.label}. ${dur}`)
    } else if (step.durationSec && step.durationSec > 120 && elapsed === Math.floor(step.durationSec / 2)) say('Mi-temps.')
    else if (left != null && left <= 3 && left > 0) beep(660, 80)
    if (left != null && left <= 0) go(i + 1)
  }, [i, elapsed, step?.label]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!session?.workout) return <p className="p-4">Séance introuvable.</p>
  const target = step?.target?.kind === 'pace' ? `${formatPace(step.target.fastSecPerKm)} à ${formatPace(step.target.slowSecPerKm)} /km` : undefined

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="display text-2xl">{session.title}</h1>
        <VoiceButton />
      </div>
      {i < 0 ? (
        <section className="card space-y-3">
          <p>Le téléphone t’annonce chaque étape. Garde l’appli ouverte, écran allumé : l’iPhone coupe la voix si tu le verrouilles.</p>
          <p className="text-sm text-muted">{steps.length} étapes · ~{session.durationMin} min. Le GPS et la distance restent sur ta montre.</p>
          <button className="btn-primary w-full" onClick={() => go(0)}>
            C’est parti
          </button>
        </section>
      ) : step ? (
        <>
          <section className="card hero text-center space-y-2 py-8">
            <p className="display text-xl">Étape {i + 1}/{steps.length}{step.rep ? ` · répétition ${step.rep}` : ''}</p>
            <p className="poster text-8xl">{clock(left ?? elapsed)}</p>
            <p className="display text-2xl">{step.label}</p>
            {target && <p className="num">{target}</p>}
          </section>
          <p className="text-sm text-muted text-center">Ensuite : {steps[i + 1]?.label ?? 'fin de séance'}</p>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-secondary" disabled={i === 0} onClick={() => go(i - 1)}>
              Précédente
            </button>
            <button className="btn-secondary" onClick={() => go(i + 1)}>
              Suivante
            </button>
          </div>
        </>
      ) : (
        <section className="card space-y-3">
          <h2 className="display text-2xl">Bien joué !</h2>
          <p>C’était comment ? (1 = très facile, 10 = à bloc)</p>
          <div className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <button key={n} className="h-12 rounded-btn bg-surface2 border border-line num font-semibold" onClick={async () => { await markDone(session.id, n); nav('/aujourdhui') }}>
                {n}
              </button>
            ))}
          </div>
        </section>
      )}
      <button className="btn-secondary w-full" onClick={() => nav('/aujourdhui')}>
        Quitter
      </button>
    </div>
  )
}
