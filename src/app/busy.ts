import { db, getSetting, setSetting } from '../data/db'
import type { DayAvailability, ISODate } from '../data/types'
import { mondayOf } from '../domain/dates'
import { getAvailability } from './config'
import { regenerate } from './plan'

/** SEMAINE CHARGÉE : séances de 30 min maximum cette semaine, sans monter de niveau. */
interface Busy {
  week: ISODate
  previous: DayAvailability[] | null
}
const KEY = 'week.busy'
export const BUSY_MINUTES = 30

export async function busyThisWeek(today: ISODate) {
  return (await getSetting<Busy>(KEY))?.week === mondayOf(today)
}

export async function setBusy(on: boolean, today: ISODate) {
  const week = mondayOf(today)
  const saved = await getSetting<Busy>(KEY)
  if (on) {
    if (saved?.week === week) return
    const { days, specific } = await getAvailability(week)
    await setSetting(KEY, { week, previous: specific ? days : null })
    await db.availability.put({ weekStart: week, days: days.map((d) => ({ ...d, maxMinutes: Math.min(d.maxMinutes, BUSY_MINUTES) })), updatedAt: new Date().toISOString() })
    await setSetting('level.manualWeek', week)
  } else {
    if (saved?.week !== week) return
    if (saved.previous) await db.availability.put({ weekStart: week, days: saved.previous, updatedAt: new Date().toISOString() })
    else await db.availability.delete(week)
    await setSetting(KEY, undefined)
  }
  await regenerate(on ? 'Semaine chargée' : 'Retour à la semaine normale', today, db, { force: 'auto' })
}
