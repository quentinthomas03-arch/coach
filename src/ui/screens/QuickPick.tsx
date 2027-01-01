import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { startExpressStrength } from '../../app/depart'
import { todayISO } from '../../domain/dates'
import { quickPick, type Energy, type Minutes, type Place } from '../../domain/quickPick'
import { Choice } from '../components/Choice'

export function QuickPick() {
  const nav = useNavigate()
  const [minutes, setMinutes] = useState<Minutes>(12)
  const [energy, setEnergy] = useState<Energy>('normal')
  const [place, setPlace] = useState<Place>('maison')
  const pick = quickPick(minutes, energy, place)
  const go = () => (pick.to === 'express' ? startExpressStrength(todayISO()).then((id) => nav(`/renfo/${id}`)) : nav(pick.to))
  return (
    <div className="space-y-4">
      <h1 className="display text-3xl">Je fais quoi ?</h1>
      <Choice label="Où" cols={3} value={place} onChange={setPlace} options={[{ value: 'maison', label: 'Maison' }, { value: 'bureau', label: 'Bureau' }, { value: 'hotel', label: 'Hôtel' }]} />
      {place !== 'bureau' && (
        <>
          <Choice label="J’ai" cols={4} value={minutes} onChange={setMinutes} options={[{ value: 5, label: '5 min' }, { value: 12, label: '12 min' }, { value: 20, label: '20 min' }, { value: 30, label: '30 +' }]} />
          <Choice label="Énergie" cols={3} value={energy} onChange={setEnergy} options={[{ value: 'plat', label: 'À plat' }, { value: 'normal', label: 'Normale' }, { value: 'forme', label: 'En forme' }]} />
        </>
      )}
      <section className="card tint tint-course space-y-2" aria-live="polite">
        <h2 className="display text-2xl">{pick.title}</h2>
        <p className="text-sm">{pick.why}</p>
        <button className="btn-primary w-full min-h-[56px] text-lg" onClick={go}>
          C’est parti
        </button>
      </section>
    </div>
  )
}
