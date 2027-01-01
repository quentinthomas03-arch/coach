import { describe, expect, it } from 'vitest'
import type { Activity, PlannedSession } from '../data/types'
import { easyPaceAdjustment } from './autoAdjust'
import { scoreSession } from './sessionScore'
import { computeReadiness } from './readiness'

const session = { id: 's', date: '2027-01-05', kind: 'endurance', title: 'Endurance facile', durationMin: 40 } as PlannedSession
const act = (min: number, avgHr?: number): Activity => ({ id: 'a', date: '2027-01-05', type: 'Run', durationSec: min * 60, avgHr })

describe('note de séance', () => {
  it('séance faite comme demandé', () => {
    const r = scoreSession(session, act(38, 135), 185, 3)
    expect(r.score).toBe(100)
    expect(r.parts.map((p) => p.label)).toEqual(['Durée', 'Intensité', 'Ressenti'])
  })

  it('écourtée, trop intense et dure : note basse et conseil', () => {
    const r = scoreSession(session, act(20, 170), 185, 8)
    expect(r.score).toBeLessThan(50)
    expect(r.advice).toMatch(/ralentis/i)
  })

  it('sans FC ni effort, seule la durée compte', () => {
    expect(scoreSession(session, act(40), 185).score).toBe(100)
  })
})

describe('allure automatique', () => {
  const hard = ['2027-01-05', '2027-01-07', '2027-01-09'].map((date) => ({ date, rpe: 7 }))

  it('3 sorties faciles dures : on ralentit', () => {
    expect(easyPaceAdjustment(hard)?.fb).toBe('trop-rapide')
  })

  it('très faciles, effort et cardio : on accélère', () => {
    expect(easyPaceAdjustment(hard.map((r) => ({ ...r, rpe: 2, hrPct: 0.65 })))?.fb).toBe('trop-lent')
    expect(easyPaceAdjustment(hard.map((r) => ({ ...r, rpe: 2 })))).toBeUndefined()
  })

  it('pas assez de sorties depuis le dernier ajustement : rien', () => {
    expect(easyPaceAdjustment(hard, '2027-01-06')).toBeUndefined()
    expect(easyPaceAdjustment(hard.slice(0, 2))).toBeUndefined()
  })
})

describe('forme du jour et variabilité cardiaque', () => {
  const checkin = { date: '2027-01-05', physique: 3, moral: 3, travail: 3, viePerso: 3, at: '' }

  it('HRV nettement sous ma moyenne : score abaissé et raison donnée', () => {
    const normal = computeReadiness(checkin, { date: '2027-01-05', hrv: 60 }, undefined, { hrvBaseline: 60 })
    const low = computeReadiness(checkin, { date: '2027-01-05', hrv: 45 }, undefined, { hrvBaseline: 60 })
    expect(low.score).toBe(normal.score - 10)
    expect(low.reasons.join(' ')).toMatch(/Variabilité/)
  })
})
