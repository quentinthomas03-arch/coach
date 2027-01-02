import { useState } from 'react'
import { BUSY_MINUTES, busyThisWeek, setBusy } from '../../app/busy'
import { syncToWatch } from '../../app/sync'
import { useDbQuery } from '../useDbQuery'

const MEALS = ['Omelette, salade, pain', 'Pâtes, thon, tomates, fromage râpé', 'Riz, œufs, légumes surgelés', 'Skyr, fruit, poignée de noix']

export function BusyCard({ today }: { today: string }) {
  const on = useDbQuery(() => busyThisWeek(today), [today])
  const [wait, setWait] = useState(false)
  if (on === undefined) return null
  return (
    <section className="card space-y-2" aria-label="Semaine chargée">
      <h2 className="display text-lg">🗓️ Semaine chargée {on ? '· activée' : ''}</h2>
      <p className="text-sm text-muted">
        {on ? 'Séances raccourcies et niveau gelé jusqu’à dimanche.' : `Beaucoup de boulot ? Les séances passent à ${BUSY_MINUTES} min maximum, sans monter de niveau.`}
      </p>
      {on && (
        <>
          <p className="text-sm font-semibold">Repas express</p>
          <ul className="list-disc pl-5 text-sm">
            {MEALS.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </>
      )}
      <button
        className={`${on ? 'btn-secondary' : 'btn-primary'} w-full`}
        disabled={wait}
        onClick={async () => {
          setWait(true)
          await setBusy(!on, today)
          await syncToWatch(today)
          setWait(false)
        }}
      >
        {on ? 'Revenir à la normale' : 'Alléger ma semaine'}
      </button>
    </section>
  )
}
