import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { TodayView } from '../../app/daily'
import { addFragileZone } from '../../app/daily'
import { applyProposal } from '../../app/plan'
import { getSignals, tell, untell } from '../../app/signals'
import { syncToWatch } from '../../app/sync'
import { proposeAdjustment, type Readiness } from '../../domain/readiness'
import { ZONE_LABEL, type FragileZone } from '../../domain/routines'
import { hear, type Heard, type Signal, type SportType } from '../../domain/signals'
import { db } from '../../data/db'
import { useDbQuery } from '../useDbQuery'

const SPORT_LABEL: Record<SportType, string> = { Run: 'Course', Walk: 'Marche', Ride: 'Vélo', WeightTraining: 'Renfo' }

/** La réponse immédiate du coach à ce que je viens de lui dire. */
function reply(s: Signal, today: Signal[]): string {
  const total = (k: Signal['kind']) => today.filter((x) => x.kind === k).reduce((n, x) => n + (x.count ?? 1), 0)
  switch (s.kind) {
    case 'envie':
      return `Bien joué. ${total('envie')} envie(s) tenue(s) aujourd’hui. Elle retombe en quelques minutes : bois un verre d’eau et change de pièce.`
    case 'fume':
      return `C’est noté (${total('fume')} aujourd’hui). Ça n’efface pas le reste : jette ce qui traîne et repars maintenant.`
    case 'boit':
      return `C’est noté (${total('boit')} verre(s)). Un grand verre d’eau avant de dormir, et demain j’en tiens compte.`
    case 'creve':
      return 'Compris. Vise une soirée calme et couche-toi tôt.'
    case 'douleur':
      return `Douleur notée${s.zone ? ` (${ZONE_LABEL[s.zone].toLowerCase()})` : ''}. On ne force pas dessus. Si elle dure plus de 3 jours, vois un médecin ou un kiné.`
    case 'sport':
      return s.sessionId ? `Bravo. J’ai coché ta séance du jour (${s.minutes} min).` : `Bravo. ${SPORT_LABEL[s.sport!]} de ${s.minutes} min ajoutée à ta charge.`
  }
}

/** Saisie en un geste ou en une phrase ; le coach répond et adapte la séance du jour. */
export function TellCoach({ view, startOpen = false }: { view: TodayView; startOpen?: boolean }) {
  const [text, setText] = useState('')
  const [pick, setPick] = useState<'douleur' | 'sport'>()
  const [sport, setSport] = useState<SportType>('Walk')
  const [lost, setLost] = useState(false)
  const [open, setOpen] = useState(startOpen)
  const all = useDbQuery(() => getSignals(), [])
  if (!all) return null
  const mine = all.filter((s) => s.date === view.today)
  const last = mine[mine.length - 1]
  const send = async (h: Heard) => {
    setPick(undefined)
    setLost(false)
    await tell(h)
  }
  const submit = async () => {
    const heard = hear(text, view.today)
    // La phrase est gardée dans mes notes, comprise ou non.
    await db.notes.add({ date: view.today, text: text.trim(), at: new Date().toISOString() })
    setText('')
    for (const h of heard) await send(h)
    setLost(!heard.length)
  }

  // Fatigue ou douleur signalée aujourd'hui : proposer d'adapter les séances encore prévues.
  const pain = mine.some((s) => s.kind === 'douleur')
  const tired = mine.some((s) => s.kind === 'creve')
  const state: Readiness | undefined = pain ? { score: 0, color: 'rouge', pain: true, reasons: ['Douleur signalée à ton coach.'] } : tired ? { score: 45, color: 'orange', pain: false, reasons: ['Tu m’as dit être fatigué.'] } : undefined
  const proposals = state
    ? view.todaySessions
        .filter((s) => s.status === 'planned')
        .map((s) => proposeAdjustment(s, state))
        .filter((p) => p.change !== 'aucun')
    : []
  const zone = [...mine].reverse().find((s) => s.kind === 'douleur')?.zone

  const quick: [string, () => void][] = [
    ['💪 Envie tenue', () => send({ kind: 'envie' })],
    ['🚬 J’ai fumé', () => send({ kind: 'fume', count: 1 })],
    ['🍺 Un verre', () => send({ kind: 'boit', count: 1 })],
    ['🏃 J’ai bougé', () => setPick(pick === 'sport' ? undefined : 'sport')],
    ['🥱 Crevé', () => send({ kind: 'creve' })],
    ['🤕 J’ai mal', () => setPick(pick === 'douleur' ? undefined : 'douleur')],
  ]

  if (!open && !proposals.length)
    return (
      <button className="btn-primary w-full min-h-[56px] text-lg" onClick={() => setOpen(true)}>
        💬 Dis-le à ton coach
      </button>
    )

  return (
    <section className="card space-y-3" aria-label="Dis-le à ton coach">
      <h2 className="display text-lg">Dis-le à ton coach</h2>
      <div className="grid grid-cols-3 gap-2">
        {quick.map(([label, onClick]) => (
          <button key={label} className="btn-secondary px-1 min-h-[52px] text-sm" onClick={onClick}>
            {label}
          </button>
        ))}
      </div>
      {pick === 'douleur' && (
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(ZONE_LABEL) as FragileZone[]).map((z) => (
            <button key={z} className="btn-secondary text-sm" onClick={() => send({ kind: 'douleur', zone: z })}>
              {ZONE_LABEL[z]}
            </button>
          ))}
          <button className="btn-secondary text-sm" onClick={() => send({ kind: 'douleur' })}>
            Ailleurs
          </button>
        </div>
      )}
      {pick === 'sport' && (
        <div className="space-y-2">
          <div className="grid grid-cols-4 gap-1.5">
            {(Object.keys(SPORT_LABEL) as SportType[]).map((s) => (
              <button key={s} className={`${sport === s ? 'btn-primary' : 'btn-secondary'} px-1 text-sm`} aria-pressed={sport === s} onClick={() => setSport(s)}>
                {SPORT_LABEL[s]}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {[15, 30, 45, 60].map((m) => (
              <button key={m} className="btn-secondary px-1 text-sm" onClick={() => send({ kind: 'sport', sport, minutes: m })}>
                {m} min
              </button>
            ))}
          </div>
          <p className="text-xs text-muted">Seulement si ta montre ne l’a pas enregistré.</p>
        </div>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim()) submit()
        }}
      >
        <input className="field" placeholder="ou écris / dicte une phrase" aria-label="Message au coach" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn-primary shrink-0" disabled={!text.trim()}>
          OK
        </button>
      </form>
      <div aria-live="polite" className="space-y-2">
        {lost && <p className="text-sm">Je l’ai gardé dans tes notes, mais je n’ai rien reconnu à compter.</p>}
        {!lost && last && (
          <div className="rounded-card bg-surface2 p-3">
            <p className="text-sm">{reply(last, mine)}</p>
            <div className="flex flex-wrap gap-x-4">
              <button className="text-sm underline text-muted min-h-[40px]" onClick={() => untell(last)}>
                Annuler
              </button>
              {last.kind === 'envie' && (
                <Link to="/tabac?sos" className="text-sm underline min-h-[40px] flex items-center">
                  Respirer 2 min
                </Link>
              )}
            </div>
          </div>
        )}
        {proposals.map((p) => (
          <button
            key={p.session.id}
            className="btn-primary w-full"
            onClick={async () => {
              await applyProposal(p.session, pain ? 'Douleur signalée' : 'Fatigue signalée')
              syncToWatch(view.today)
            }}
          >
            {p.change === 'repos' ? 'Remplacer la séance par du repos' : `Alléger ma séance (${p.session.durationMin} min)`}
          </button>
        ))}
        {zone && (
          <button className="btn-secondary w-full" onClick={() => addFragileZone(zone, view.today).then(() => syncToWatch(view.today))}>
            Protéger cette zone dans mes prochaines séances
          </button>
        )}
      </div>
    </section>
  )
}
