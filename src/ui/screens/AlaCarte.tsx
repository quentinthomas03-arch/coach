import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { addRunToday, addStrengthToday, alaCarteContext } from '../../app/evaluation'
import { syncToWatch } from '../../app/sync'
import { todayISO } from '../../domain/dates'
import { buildFocusStrength, buildRun, RUN_CHOICE_LABEL, type Feeling, type RunChoice, type StrengthFocusChoice } from '../../domain/alacarte'
import { QUALITY_LABEL, type Quality } from '../../domain/evaluation'
import { describeWorkout } from '../../domain/sessionPaces'
import { formatPrescription } from '../../domain/strength'
import { Choice } from '../components/Choice'
import { useDbQuery } from '../useDbQuery'
import { PageTitle } from '../Layout'

export function AlaCarte() {
  const today = todayISO()
  const nav = useNavigate()
  const ctx = useDbQuery(() => alaCarteContext(today), [today])
  const [family, setFamily] = useState<'course' | 'renfo'>('course')
  const [choice, setChoice] = useState<RunChoice>('footing')
  const [focus, setFocus] = useState<StrengthFocusChoice>('complet')
  const [runMin, setRunMin] = useState(40)
  const [strengthMin, setStrengthMin] = useState(15)
  const [feeling, setFeeling] = useState<Feeling>('normal')
  const [busy, setBusy] = useState(false)
  if (!ctx) return null

  const request = { choice, minutes: runMin, feeling, canRunContinuously: ctx.canRunContinuously, repriseLevel: ctx.repriseLevel, hardRecently: ctx.hardRecently, paces: ctx.paces, zones: ctx.zones }
  const run = family === 'course' ? buildRun(request) : undefined
  const strength = family === 'renfo' ? buildFocusStrength({ focus, minutes: strengthMin, level: ctx.strengthLevel, feeling, equipment: ctx.equipment, offsets: ctx.offsets, zones: ctx.zones }) : undefined
  const strengthTitle = focus === 'complet' ? 'Renfo complet' : `Renfo ${QUALITY_LABEL[focus].toLowerCase()}`

  const add = async () => {
    setBusy(true)
    const s = run ? await addRunToday(request, today) : await addStrengthToday(strength!, strengthTitle, today)
    syncToWatch(today)
    nav(run ? '/aujourdhui' : `/renfo/${s.id}`)
  }

  return (
    <div className="space-y-4">
      <PageTitle sub="Tu choisis, le coach dose">Séance à la carte</PageTitle>
      <Choice cols={2} value={family} onChange={setFamily} options={[{ value: 'course', label: '🏃 Course' }, { value: 'renfo', label: '💪 Renfo' }]} />
      <Choice label="Ta forme" cols={3} value={feeling} onChange={setFeeling} options={[{ value: 'fatigue', label: 'Fatigué' }, { value: 'normal', label: 'Normal' }, { value: 'forme', label: 'En forme' }]} />
      {family === 'course' ? (
        <>
          <Choice label="Envie de…" cols={3} value={choice} onChange={setChoice} options={(Object.keys(RUN_CHOICE_LABEL) as RunChoice[]).map((value) => ({ value, label: RUN_CHOICE_LABEL[value] }))} />
          <Choice label="Temps disponible (min)" cols={4} value={runMin} onChange={setRunMin} options={[30, 40, 50, 70].map((value) => ({ value, label: String(value) }))} />
        </>
      ) : (
        <>
          <Choice
            label={ctx.profile ? `À travailler (priorité : ${QUALITY_LABEL[ctx.profile.weakest.test.quality].toLowerCase()})` : 'À travailler'}
            cols={2}
            value={focus}
            onChange={setFocus}
            options={[{ value: 'complet', label: 'Complet' }, ...(Object.keys(QUALITY_LABEL) as Quality[]).map((value) => ({ value, label: QUALITY_LABEL[value] }))]}
          />
          <Choice label="Temps disponible (min)" cols={4} value={strengthMin} onChange={setStrengthMin} options={[10, 15, 20, 30].map((value) => ({ value, label: String(value) }))} />
        </>
      )}

      <section className="card space-y-2" aria-label="Séance proposée" aria-live="polite">
        <div className="flex items-end justify-between gap-2">
          <h2 className="display text-2xl">{run ? run.title : strengthTitle}</h2>
          <p className="poster text-4xl shrink-0">
            {run ? run.durationMin : strength!.durationMin}
            <span className="text-lg"> min</span>
          </p>
        </div>
        {run ? (
          <>
            <ul className="text-[15px] divide-y divide-line">
              {describeWorkout(run.workout).map((l, i) => (
                <li key={i} className="py-1.5">
                  {l.repeat ? `${l.repeat} × (${l.text})` : l.text}
                  {l.target && <span className="num block text-sm text-muted">{l.target}</span>}
                </li>
              ))}
            </ul>
            {run.reasons.map((r) => (
              <p key={r} className="text-sm text-muted">
                {r}
              </p>
            ))}
          </>
        ) : (
          <ul className="text-[15px] divide-y divide-line">
            {strength!.items.map((i) => (
              <li key={i.exerciseId} className="py-1.5">
                <span className="font-semibold">{i.name}</span>
                <span className="num block text-sm text-muted">{formatPrescription(i)}</span>
              </li>
            ))}
          </ul>
        )}
        <button className="btn-primary w-full" disabled={busy} onClick={add}>
          {run ? 'Ajouter à aujourd’hui' : 'C’est parti'}
        </button>
      </section>
    </div>
  )
}
