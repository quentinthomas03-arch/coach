import { useEffect, useRef, useState } from 'react'
import { circuitResults, saveCircuitResult } from '../../app/training'
import { bestResult, CIRCUITS, clock, intervalPhases, movesFor, type Circuit, type Intensity } from '../../domain/circuits'
import { todayISO } from '../../domain/dates'
import { useSearchParams } from 'react-router-dom'
import { VoiceButton } from '../components/VoiceButton'
import { beep, say, useElapsed, useWakeLock } from '../hooks/voice'
import { useDbQuery } from '../useDbQuery'

const LEVELS: [Intensity, string][] = [['doux', 'Doux'], ['normal', 'Normal'], ['dur', 'Dur']]

export function Circuits() {
  const [params, setParams] = useSearchParams()
  const [level, setLevel] = useState<Intensity>(() => LEVELS.find(([v]) => v === params.get('n'))?.[0] ?? 'doux')
  const [open, setOpen] = useState<Circuit | null>(() => CIRCUITS.find((c) => c.id === params.get('c')) ?? null)
  const results = useDbQuery(circuitResults, [])
  if (open) return <Runner circuit={open} level={level} onClose={() => { setOpen(null); setParams({}, { replace: true }) }} />
  return (
    <div className="space-y-4">
      <h1 className="display text-3xl">Circuits</h1>
      <p className="text-muted text-sm">Sans matériel, avec un record à battre. Après une longue coupure, commence en « Doux », et arrête-toi en cas de douleur à la poitrine, de malaise ou d’essoufflement anormal.</p>
      <div className="grid grid-cols-3 gap-1.5">
        {LEVELS.map(([v, l]) => (
          <button key={v} aria-pressed={level === v} onClick={() => setLevel(v)} className={level === v ? 'btn-primary' : 'btn-secondary'}>
            {l}
          </button>
        ))}
      </div>
      {[...CIRCUITS].sort((a, b) => Number(!!a.travel) - Number(!!b.travel)).map((c) => {
        const best = bestResult(results ?? [], c, level)
        return (
          <button key={c.id} className="card w-full text-left block" onClick={() => setOpen(c)}>
            {c.travel && <p className="text-xs font-semibold">🧳 En déplacement · sans saut</p>}
            <h2 className="display text-xl">{c.name}</h2>
            <p className="text-sm">{c.blurb}</p>
            <p className="text-xs text-muted">{movesFor(c, level).map((m) => m.name).join(' · ')}</p>
            {best && <p className="num text-sm font-semibold mt-1">Record : {c.kind === 'tours' ? clock(best.sec) : `${best.rounds} tour(s)`}</p>}
          </button>
        )
      })}
    </div>
  )
}

function Runner({ circuit: c, level, onClose }: { circuit: Circuit; level: Intensity; onClose: () => void }) {
  useWakeLock()
  const [since, setSince] = useState<number | null>(null)
  const [done, setDone] = useState<{ sec: number; rounds: number } | null>(null)
  const [rounds, setRounds] = useState(0)
  const elapsed = useElapsed(done ? null : since)
  const moves = movesFor(c, level)
  const phases = c.kind === 'intervalles' ? intervalPhases(c, level) : []
  let index = 0
  let start = 0
  while (index < phases.length && start + phases[index].sec <= elapsed) start += phases[index++].sec
  const phase = phases[index]
  const left = phase ? start + phase.sec - elapsed : 0
  const spoken = useRef(-1)

  const finish = (sec: number, count: number) => {
    setDone({ sec, rounds: count })
    say('Terminé, bravo !')
    // Moins d'une minute : essai ou abandon, rien à enregistrer.
    if (sec >= 60) void saveCircuitResult({ id: c.id, level, date: todayISO(), sec, rounds: count })
  }

  useEffect(() => {
    if (since == null || done) return
    if (c.kind === 'intervalles') {
      if (!phase) return finish(start, c.rounds)
      if (spoken.current !== index) {
        spoken.current = index
        beep(1040, 250)
        say(phase.type === 'effort' ? phase.move : `Repos. Ensuite, ${phases[index + 1]?.move}`)
      } else if (left <= 3) beep(660, 80)
    }
    if (c.kind === 'max' && elapsed >= c.minutes! * 60) finish(c.minutes! * 60, rounds)
  }, [elapsed, since]) // eslint-disable-line react-hooks/exhaustive-deps

  const nextRound = () => {
    const n = rounds + 1
    setRounds(n)
    if (c.kind === 'tours' && n >= c.rounds) return finish(elapsed, n)
    say(c.kind === 'tours' ? `Tour ${n} sur ${c.rounds}` : `${n} tours`)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="display text-2xl">{c.name}</h1>
        <VoiceButton />
      </div>
      {done ? (
        <section className="card text-center space-y-2">
          <p className="poster text-6xl">{c.kind === 'tours' ? clock(done.sec) : done.rounds}</p>
          <p>{c.kind === 'tours' ? `${done.rounds} tours bouclés` : 'tours terminés'}</p>
          <p className="text-sm text-muted">{done.sec >= 60 ? 'Enregistré dans tes records.' : 'Trop court pour être enregistré.'}</p>
        </section>
      ) : c.kind === 'intervalles' && since != null && phase ? (
        <section className={`card text-center space-y-2 py-8 ${phase.type === 'effort' ? 'hero' : ''}`}>
          <p className="display text-xl">{phase.type === 'effort' ? 'Effort' : 'Repos'} · tour {phase.round}/{c.rounds}</p>
          <p className="poster text-8xl">{left}</p>
          <p className="display text-2xl">{phase.type === 'effort' ? phase.move : `Ensuite : ${phases[index + 1]?.move ?? ''}`}</p>
        </section>
      ) : (
        <section className="card space-y-3">
          {c.kind !== 'intervalles' && <p className="poster text-6xl text-center">{clock(c.kind === 'max' && since != null ? Math.max(0, c.minutes! * 60 - elapsed) : elapsed)}</p>}
          <ul className="space-y-1">
            {moves.map((m) => (
              <li key={m.name} className="font-semibold">
                {c.kind === 'intervalles' ? '' : `${m.reps} × `}
                {m.name}
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted">{c.blurb}</p>
        </section>
      )}
      {!done && since == null && (
        <button className="btn-primary w-full" onClick={() => { setSince(Date.now()); if (c.kind !== 'intervalles') say(`C’est parti. ${moves.map((m) => `${m.reps} ${m.name}`).join(', ')}`) }}>
          C’est parti
        </button>
      )}
      {!done && since != null && c.kind !== 'intervalles' && (
        <button className="btn-primary w-full min-h-[72px] text-lg" onClick={nextRound}>
          Tour fini ({rounds}{c.kind === 'tours' ? `/${c.rounds}` : ''})
        </button>
      )}
      <button className="btn-secondary w-full" onClick={onClose}>
        {done ? 'Retour aux circuits' : 'Quitter'}
      </button>
    </div>
  )
}
