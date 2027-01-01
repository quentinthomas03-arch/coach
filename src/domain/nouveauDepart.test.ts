import { describe, expect, it } from 'vitest'
import type { MorningCheckin } from '../data/types'
import { badges, challenge, counter, parseLocal, savedMoney, smokeFreeStart, soberStart, toLocal } from './nouveauDepart'
import type { TabacSettings } from './tabac'

const s: TabacSettings = { quitDate: '2027-01-03', quitTime: '21:00', cigsPerDayBefore: 10, packPrice: 12.5, cigsPerPack: 20, reasons: [] }
const check = (date: string, over: Partial<MorningCheckin> = {}): MorningCheckin => ({ date, physique: 3, moral: 3, travail: 3, viePerso: 3, at: '', ...over })

describe('nouveau départ', () => {
  it('compte à rebours puis temps écoulé', () => {
    const quit = parseLocal('2027-01-03T21:00')
    expect(counter(quit, parseLocal('2027-01-01T21:00'))).toMatchObject({ started: false, days: 2, hours: 0 })
    expect(counter(quit, parseLocal('2027-01-05T00:00'))).toMatchObject({ started: true, days: 1, hours: 3 })
    expect(toLocal(quit)).toBe('2027-01-03T21:00')
  })
  it('fumer avant l’heure d’arrêt le jour J n’est pas une rechute', () => {
    expect(toLocal(smokeFreeStart(s, [check('2027-01-04', { cigarettes: 6 })]))).toBe('2027-01-03T21:00')
    expect(toLocal(smokeFreeStart(s, [check('2027-01-06', { cigarettes: 1 })]))).toBe('2027-01-06T00:00')
  })
  it('un verre déclaré fait repartir la série sans alcool', () => {
    const a = { since: '2027-01-01T08:00' }
    expect(toLocal(soberStart(a, [check('2027-01-02', { alcool: '3+' })]))).toBe('2027-01-01T08:00')
    expect(toLocal(soberStart(a, [check('2027-01-09', { alcool: '1-2' })]))).toBe('2027-01-09T00:00')
  })
  it('argent, paliers et défi', () => {
    expect(savedMoney(s, 48)).toBe(12.5)
    const b = badges({ smokeDays: 3, sessionsDone: 0, strengthDone: 0 })
    expect(b.find((x) => x.id === 'tabac-3')!.done).toBe(true)
    expect(b.find((x) => x.id === 'tabac-7')!.left).toBe('encore 4 j')
    const c = challenge('2027-01-04', '2027-01-07', [check('2027-01-06', { cigarettes: 2 })])
    expect(c.slice(0, 4)).toEqual(['reussi', 'rate', 'reussi', 'avenir'])
  })
})
