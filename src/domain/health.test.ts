import { describe, expect, it } from 'vitest'
import { healthTiles } from './health'

describe('ma santé', () => {
  it('moyennes et tendances', () => {
    const t = healthTiles({
      today: '2027-01-20',
      wellness: [
        { date: '2027-01-10', sleepHours: 6, restingHr: 60 },
        { date: '2027-01-18', sleepHours: 7, restingHr: 57 },
      ],
      weights: [],
      smokeFreeDays: 3,
    })
    expect(t.map((x) => x.label)).toEqual(['Sommeil', 'Cœur au repos', 'Sans tabac'])
    expect(t[0].sub).toBe('↗ +1,0 h')
    expect(t[1].sub).toBe('↘ −3,0 bpm')
  })
})
