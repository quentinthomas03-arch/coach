import { useEffect, useState } from 'react'
import { getEvaluations, saveEvaluation, saveTwelveMinutes, setRunAbility } from '../../app/evaluation'
import { getPlanConfig } from '../../app/config'
import { syncToWatch } from '../../app/sync'
import { todayISO } from '../../domain/dates'
import { EVAL_TESTS, profileFrom, QUALITY_LABEL, type EvalTest, type Profile } from '../../domain/evaluation'
import type { CurrentRunAbility } from '../../domain/reprise'
import { Choice } from '../components/Choice'
import { useDbQuery } from '../useDbQuery'
import { PageTitle } from '../Layout'

function Stopwatch({ onStop }: { onStop: (sec: number) => void }) {
  const [start, setStart] = useState<number>()
  const [now, setNow] = useState(0)
  useEffect(() => {
    if (!start) return
    const id = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(id)
  }, [start])
  const sec = start ? Math.max(0, Math.floor((now - start) / 1000)) : 0
  return (
    <button
      type="button"
      className={`${start ? 'btn-primary' : 'btn-secondary'} shrink-0 w-32 num`}
      onClick={() => {
        if (start) {
          onStop(Math.floor((Date.now() - start) / 1000))
          setStart(undefined)
        } else {
          setNow(Date.now())
          setStart(Date.now())
        }
      }}
    >
      {start ? `Stop ${sec} s` : '⏱ Chrono'}
    </button>
  )
}

function TestRow({ t, value, onChange }: { t: EvalTest; value: string; onChange: (v: string) => void }) {
  return (
    <li className="card space-y-2">
      <div>
        <p className="display text-lg">{t.name}</p>
        <p className="text-sm text-muted">{t.how}</p>
      </div>
      <div className="flex gap-2 items-center">
        <input className="field" type="number" inputMode="numeric" min={0} aria-label={`${t.name} (${t.unit})`} placeholder={t.unit === 's' ? 'secondes' : 'répétitions'} value={value} onChange={(e) => onChange(e.target.value)} />
        {t.unit === 's' && <Stopwatch onStop={(s) => onChange(String(s))} />}
      </div>
    </li>
  )
}

export function ProfileCard({ profile }: { profile: Profile }) {
  return (
    <section className="card space-y-3" aria-label="Mon profil">
      <div className="flex items-end justify-between">
        <h2 className="display text-xl">Mon profil</h2>
        <p className="poster text-4xl">
          {String(profile.average).replace('.', ',')}
          <span className="text-lg">/5</span>
        </p>
      </div>
      <ul className="space-y-2">
        {profile.scores.map((s) => (
          <li key={s.test.id}>
            <div className="flex justify-between text-sm">
              <span className="font-semibold">{QUALITY_LABEL[s.test.quality]}</span>
              <span className="num text-muted">
                {s.value} {s.test.unit}
                {s.delta ? ` (${s.delta > 0 ? '+' : ''}${s.delta})` : ''}
              </span>
            </div>
            <div className="flex gap-1 mt-1" aria-label={`${s.score} sur 5`} role="img">
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} className={`h-3 flex-1 ${n <= s.score ? (s === profile.weakest ? 'bg-ink' : 'bg-accent') : 'bg-surface2'}`} />
              ))}
            </div>
          </li>
        ))}
      </ul>
      <p className="text-sm">
        Priorité : <b>{QUALITY_LABEL[profile.weakest.test.quality].toLowerCase()}</b>. Niveau de renfo réglé sur {profile.strengthLevel}/5.
      </p>
    </section>
  )
}

export function Evaluation() {
  const today = todayISO()
  const evals = useDbQuery(() => getEvaluations(), [])
  const cfg = useDbQuery(() => getPlanConfig(), [])
  const [values, setValues] = useState<Record<string, string>>({})
  const [open, setOpen] = useState(false)
  const [ability, setAbility] = useState<CurrentRunAbility>()
  const [applied, setApplied] = useState('')
  const [km, setKm] = useState('')
  if (!evals) return null
  const last = evals.at(-1)
  const profile = last ? profileFrom(last, evals.at(-2)) : undefined
  const results = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== '' && Number(v) >= 0).map(([k, v]) => [k, Math.round(Number(v))]))
  const meters = Math.round(Number(km.replace(',', '.')) * 1000)
  const showTests = open || !profile
  return (
    <div className="space-y-4">
      <PageTitle sub="Quelques tests pour que le coach travaille à ton niveau">Évaluation</PageTitle>

      <section className="card space-y-3" aria-label="Niveau de course">
        <h2 className="display text-xl">Ta course aujourd’hui</h2>
        <Choice
          label="Sans t’arrêter, à allure tranquille, tu tiens…"
          value={ability}
          onChange={(v) => {
            setAbility(v)
            setApplied('')
          }}
          options={[
            { value: 'moins-5', label: 'Moins de 5 min' },
            { value: '5-10', label: '5 à 10 min' },
            { value: '10-20', label: '10 à 20 min' },
            { value: '20-30', label: '20 à 30 min' },
            { value: 'plus-30', label: '30 min et plus' },
          ]}
        />
        <p className="text-sm text-muted">{cfg?.mode === 'forme' ? 'Plan actuel : course continue.' : `Plan actuel : reprise, niveau ${cfg?.repriseLevel ?? 1}/9.`}</p>
        <button className="btn-primary w-full" disabled={!ability} onClick={() => ability && setRunAbility(ability, today).then(() => { setApplied('Plan ajusté.'); syncToWatch(today) })}>
          Ajuster mon plan
        </button>
        {applied && <p role="status" className="text-sm font-semibold text-ok">{applied}</p>}
        <details>
          <summary className="text-sm font-semibold min-h-[44px] flex items-center">Test 12 minutes (pour régler les allures)</summary>
          <p className="text-sm text-muted">
            À faire après 2 à 3 semaines de reprise, reposé, sur terrain plat, après un bon échauffement : la plus grande distance possible en 12 minutes à allure régulière. C’est un effort maximal : en cas de douleur dans la poitrine, de malaise ou
            d’essoufflement inhabituel, arrête. Après un arrêt du sport ou du tabac, un avis médical avant est prudent.
          </p>
          <div className="flex gap-2 mt-2">
            <input className="field" inputMode="decimal" aria-label="Distance en 12 minutes (km)" placeholder="Distance en km" value={km} onChange={(e) => setKm(e.target.value)} />
            <button className="btn-secondary shrink-0" disabled={!(meters >= 1000 && meters <= 5000)} onClick={() => saveTwelveMinutes(meters, today).then(() => { setKm(''); setApplied('Allures recalculées.') })}>
              Valider
            </button>
          </div>
        </details>
      </section>

      {profile && <ProfileCard profile={profile} />}
      {!showTests ? (
        <button className="btn-secondary w-full" onClick={() => setOpen(true)}>
          Refaire les tests
        </button>
      ) : (
        <>
          <p className="text-sm text-muted px-1">
            Renfo : environ 10 min. Échauffe-toi 3 min, repose-toi 1 min entre les tests, garde une technique propre et arrête si ça fait mal. Tu peux passer un test.
          </p>
          <ul className="space-y-3">
            {EVAL_TESTS.map((t) => (
              <TestRow key={t.id} t={t} value={values[t.id] ?? ''} onChange={(v) => setValues((x) => ({ ...x, [t.id]: v }))} />
            ))}
          </ul>
          <button
            className="btn-primary w-full"
            disabled={!Object.keys(results).length}
            onClick={() =>
              saveEvaluation({ date: today, results }, today).then(() => {
                setValues({})
                setOpen(false)
                window.scrollTo(0, 0)
              })
            }
          >
            Calculer mon profil
          </button>
        </>
      )}
    </div>
  )
}
