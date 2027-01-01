import { describe, expect, it } from 'vitest'
import { bestResult, CIRCUITS, intervalPhases, movesFor } from './circuits'
import { muscleRecovery } from './muscles'
import { EXERCISES } from './strength'

const byId = (id: string) => CIRCUITS.find((c) => c.id === id)!

describe('circuits', () => {
  it('le niveau doux réduit les répétitions et propose des variantes', () => {
    const easy = movesFor(byId('defi'), 'doux')
    expect(easy[0].name).toMatch(/sans saut/)
    expect(easy[0].reps).toBeLessThan(movesFor(byId('defi'), 'dur')[0].reps)
  })

  it('intervalles : pas de repos après le dernier effort', () => {
    const c = byId('reveil')
    const p = intervalPhases(c, 'normal')
    expect(p).toHaveLength(c.rounds * c.moves.length * 2 - 1)
    expect(p[p.length - 1].type).toBe('effort')
  })

  it('record : temps le plus court sur un circuit complet, même niveau', () => {
    const r = (sec: number, rounds: number, level: 'doux' | 'dur' = 'doux') => ({ id: 'jambes', level, date: '2027-01-05', sec, rounds })
    expect(bestResult([r(600, 4), r(500, 4), r(100, 1), r(200, 4, 'dur')], byId('jambes'), 'doux')?.sec).toBe(500)
  })
})

describe('récupération musculaire', () => {
  it('fatigue le jour même, moitié le lendemain, rien ensuite', () => {
    const e = [{ date: '2027-01-05', sets: [{ exerciseId: 'squat', sets: 3 }] }]
    const at = (d: string) => muscleRecovery(e, d).find((m) => m.muscle === 'Cuisses')!.pct
    expect([at('2027-01-05'), at('2027-01-06'), at('2027-01-07')]).toEqual([64, 82, 100])
  })

  it('tous les exercices de renfo sont rattachés à un muscle', () => {
    for (const ex of EXERCISES) {
      const r = muscleRecovery([{ date: '2027-01-05', sets: [{ exerciseId: ex.id, sets: 1 }] }], '2027-01-05')
      expect(r.some((m) => m.pct < 100), ex.id).toBe(true)
    }
  })
})
