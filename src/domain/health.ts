import { addDays } from './dates'

/** Les chiffres « Ma santé » : moyenne sur 7 jours et tendance face aux 7 précédents. */
export interface HealthInput {
  today: string
  wellness: { date: string; sleepHours?: number; restingHr?: number }[]
  weights: { date: string; kg: number }[]
  smokeFreeDays?: number
  soberDays?: number
}

export interface HealthTile {
  label: string
  value: string
  sub?: string
}

const fr = (n: number) => n.toFixed(1).replace('.', ',')
const mean = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : undefined)
const trend = (now: number, prev: number | undefined, unit: string, step: number) =>
  prev == null ? '7 jours' : Math.abs(now - prev) < step ? '→ stable' : `${now > prev ? '↗ +' : '↘ −'}${fr(Math.abs(now - prev))} ${unit}`

export function healthTiles(i: HealthInput): HealthTile[] {
  const cut = addDays(i.today, -7)
  const out: HealthTile[] = []
  const pick = (k: 'sleepHours' | 'restingHr', recent: boolean) =>
    mean(i.wellness.filter((w) => (recent ? w.date > cut : w.date <= cut && w.date > addDays(cut, -7))).flatMap((w) => w[k] ?? []))
  const sleep = pick('sleepHours', true)
  if (sleep != null) out.push({ label: 'Sommeil', value: `${fr(sleep)} h`, sub: trend(sleep, pick('sleepHours', false), 'h', 0.2) })
  const hr = pick('restingHr', true)
  if (hr != null) out.push({ label: 'Cœur au repos', value: `${Math.round(hr)}`, sub: trend(hr, pick('restingHr', false), 'bpm', 1) })
  const w = [...i.weights].sort((a, b) => (a.date < b.date ? -1 : 1))
  if (w.length) out.push({ label: 'Poids', value: `${fr(w[w.length - 1].kg)} kg`, sub: w.length > 1 ? trend(w[w.length - 1].kg, w[0].kg, 'kg', 0.3) : undefined })
  if (i.smokeFreeDays != null) out.push({ label: 'Sans tabac', value: `${i.smokeFreeDays} j` })
  if (i.soberDays != null) out.push({ label: 'Sans alcool', value: `${i.soberDays} j` })
  return out
}
