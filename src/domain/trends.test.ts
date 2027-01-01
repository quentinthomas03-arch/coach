import { describe, expect, it } from 'vitest'
import { dailyAdvice } from './advice'
import { qualityAdjustment } from './autoAdjust'
import { efficiencyTrend, habitEffects, shortSleepWeek } from './trends'

const run = (date: string, distanceM: number) => ({ id: date, date, type: 'Run', durationSec: 1800, distanceM, avgHr: 130 })

describe('tendances', () => {
  it('allure à cardio égal : plus de distance au même cardio = allure plus basse', () => {
    const t = efficiencyTrend([run('2027-01-05', 4000), run('2027-01-12', 4400)], 190)
    expect(t).toHaveLength(2)
    expect(t[1].pace).toBeLessThan(t[0].pace)
  })

  it('habitudes : rien sans assez de séances, un constat quand l’écart est net', () => {
    const days = ['01', '02', '03', '04', '05', '06'].map((d) => `2027-02-${d}`)
    const fb = days.map((date, i) => ({ id: date, date, rpe: i < 3 ? 7 : 4, at: date }))
    const wellness = days.map((date, i) => ({ date, sleepHours: i < 3 ? 5 : 8 }))
    expect(habitEffects(fb.slice(0, 4), [], wellness)).toEqual([])
    expect(habitEffects(fb, [], wellness)[0].text).toMatch(/plus dures/)
  })

  it('semaine de sommeil court', () => {
    const w = ['04', '05', '06', '07'].map((d) => ({ date: `2027-01-${d}`, sleepHours: 5.5 }))
    expect(shortSleepWeek(w, '2027-01-04')).toBe(true)
    expect(shortSleepWeek(w.slice(1), '2027-01-04')).toBe(false)
  })

  it('un seul conseil, la douleur passe avant tout', () => {
    expect(dailyAdvice({ painLevel: 2, sleepLastNight: 4, intensity: [] }).title).toMatch(/ménage/)
    expect(dailyAdvice({ intensity: [], daysSinceSession: 6 }).to).toBe('/maintenant')
  })

  it('fractionné : allures revues après deux séances dans le même sens', () => {
    const q = (date: string, slow: number, rpe: number) => ({ date, judged: 5, tooSlow: slow, rpe })
    expect(qualityAdjustment([q('2027-03-01', 4, 8)])).toBeUndefined()
    expect(qualityAdjustment([q('2027-03-01', 4, 8), q('2027-03-08', 3, 8)])?.delta).toBe(5)
    expect(qualityAdjustment([q('2027-03-01', 0, 4), q('2027-03-08', 0, 5)])?.delta).toBe(-5)
  })
})
