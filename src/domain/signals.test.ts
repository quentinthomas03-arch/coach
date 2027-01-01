import { describe, expect, it } from 'vitest'
import type { MorningCheckin } from '../data/types'
import { buildReminders } from './ics'
import { cigaretteLogs, hear, overlayCheckins, restartFrom, type Signal } from './signals'

const D = '2027-01-05'
const kinds = (t: string) => hear(t, D).map((h) => h.kind)
const sig = (kind: Signal['kind'], date = D, count = 1): Signal => ({ kind, date, count, at: `${date}T18:00:00` })

describe('dis-le à ton coach', () => {
  it('comprend les phrases courantes', () => {
    expect(kinds('J’ai envie de fumer')).toEqual(['envie'])
    expect(hear('j’ai fumé 2 clopes', D)).toEqual([{ kind: 'fume', count: 2 }])
    expect(hear('bu trois bières', D)).toEqual([{ kind: 'boit', count: 3 }])
    expect(kinds('je suis crevé')).toEqual(['creve'])
    expect(hear('mal au mollet', D)).toEqual([{ kind: 'douleur', zone: 'mollet' }])
    expect(hear('j’ai couru 30 min', D)).toEqual([{ kind: 'sport', sport: 'Run', minutes: 30 }])
  })
  it('ne se trompe pas sur les négations ni sur l’eau', () => {
    expect(kinds('je n’ai pas fumé')).toEqual([])
    expect(kinds('rien bu ce soir, pas mal non ?')).toEqual([])
    expect(kinds('j’ai bu de l’eau')).toEqual([])
    expect(kinds('pas fatigué du tout')).toEqual([])
  })
  it('compte les cigarettes, le check du matin faisant foi', () => {
    const signals = [sig('fume'), sig('fume'), sig('fume', '2027-01-06')]
    const check = { date: '2027-01-07', cigarettes: 0 } as MorningCheckin
    expect(cigaretteLogs([check], signals)).toEqual([
      { date: D, count: 2 },
      { date: '2027-01-06', count: 0 },
    ])
    expect(overlayCheckins([], [sig('boit', D, 3)])[0]).toMatchObject({ date: '2027-01-06', alcool: '3+' })
  })
  it('fait repartir la série au dernier signal', () => {
    const quit = new Date('2027-01-03T21:00:00')
    expect(restartFrom(quit, [sig('fume', '2027-01-02')], 'fume', quit)).toEqual(quit)
    expect(restartFrom(quit, [sig('fume')], 'fume', quit)).toEqual(new Date(`${D}T18:00:00`))
  })
})

describe('rappels', () => {
  it('commencent le lendemain de l’arrêt', () => {
    const ics = buildReminders({ from: '2027-01-02', quit: { date: '2027-01-03', time: '21:00' }, now: new Date('2027-01-02T00:00:00Z') })
    expect(ics).toContain('DTSTART:20270103T210000')
    expect(ics).toContain('DTSTART:20270104T073000')
    expect(ics).toContain('RRULE:FREQ=DAILY;COUNT=30')
  })
})
