import { useState } from 'react'
import { db, getSetting, setSetting } from '../../data/db'
import { todayISO } from '../../domain/dates'
import { useDbQuery } from '../useDbQuery'
import { Stepper } from './Choice'

const PHOTOS_KEY = 'body.photos'
interface Photo {
  date: string
  data: string
}
const short = (d: string) => d.split('-').reverse().slice(0, 2).join('/')

/** Photo réduite à 600 px de haut, gardée sur le téléphone. */
async function shrink(file: File): Promise<string> {
  const img = await createImageBitmap(file)
  const h = Math.min(600, img.height)
  const canvas = document.createElement('canvas')
  canvas.height = h
  canvas.width = Math.round((img.width * h) / img.height)
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.75)
}

/** Ce que la balance ne dit pas : le tour de taille et les photos avant / maintenant. */
export function BodyVisual() {
  const today = todayISO()
  const d = useDbQuery(async () => {
    const [metrics, photos] = await Promise.all([db.bodyMetrics.orderBy('date').toArray(), getSetting<Photo[]>(PHOTOS_KEY)])
    return { waist: metrics.filter((m) => m.waistCm), photos: photos ?? [] }
  }, [])
  const [cm, setCm] = useState<number>()
  if (!d) return null
  const first = d.waist[0]
  const last = d.waist.at(-1)
  const value = cm ?? last?.waistCm ?? 90
  const shown = d.photos.length > 1 ? [d.photos[0], d.photos[d.photos.length - 1]] : d.photos
  return (
    <section className="card space-y-3" aria-label="Ce que ça change">
      <h2 className="display text-lg">👀 Ce que ça change</h2>
      <p className="text-sm text-muted">La balance bouge d’un jour à l’autre. La taille et les photos racontent mieux l’histoire.</p>
      <Stepper label="Tour de taille" value={value} onChange={setCm} min={50} max={160} unit="cm" />
      <button className="btn-secondary w-full" onClick={async () => db.bodyMetrics.put({ ...(await db.bodyMetrics.get(today)), date: today, waistCm: value })}>
        Noter mon tour de taille
      </button>
      {first && last && first !== last && (
        <p className="font-semibold">
          {last.waistCm! - first.waistCm! > 0 ? '+' : ''}
          {last.waistCm! - first.waistCm!} cm depuis le {short(first.date)}
        </p>
      )}
      {shown.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {shown.map((p, i) => (
            <figure key={p.date}>
              <img src={p.data} alt={`Photo du ${short(p.date)}`} className="w-full rounded-btn" />
              <figcaption className="text-xs text-muted text-center">
                {i === 0 ? 'Départ' : 'Maintenant'} · {short(p.date)}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      <label className="btn-secondary w-full cursor-pointer">
        📷 Ajouter la photo du jour
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            const data = await shrink(file)
            // Le départ est gardé, plus les 11 dernières.
            const all = [...d.photos.filter((p) => p.date !== today), { date: today, data }]
            await setSetting(PHOTOS_KEY, all.length > 12 ? [all[0], ...all.slice(-11)] : all)
          }}
        />
      </label>
      <p className="text-xs text-muted">Les photos restent sur ton iPhone. Même lieu, même lumière, toutes les 2 semaines.</p>
    </section>
  )
}
