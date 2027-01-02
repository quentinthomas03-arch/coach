import { describe, expect, it } from 'vitest'
import { suggestThirdRun } from './frequency'

const good = { planned: 2, done: 2, avgRpe: 4, pain: false }
const base = { runsPerWeek: 2, mode: 'reprise', level: 4, weeks: [good, good, good] }

describe('passage à 3 sorties', () => {
  it('se propose après 3 semaines à l’aise', () => expect(suggestThirdRun(base)).toBe(true))
  it('attend sinon', () => {
    expect(suggestThirdRun({ ...base, level: 3 })).toBe(false)
    expect(suggestThirdRun({ ...base, weeks: [good, good] })).toBe(false)
    expect(suggestThirdRun({ ...base, weeks: [good, good, { ...good, avgRpe: 7 }] })).toBe(false)
    expect(suggestThirdRun({ ...base, weeks: [good, good, { ...good, pain: true }] })).toBe(false)
    expect(suggestThirdRun({ ...base, weeks: [good, good, { ...good, done: 1 }] })).toBe(false)
    expect(suggestThirdRun({ ...base, runsPerWeek: 3 })).toBe(false)
  })
})
