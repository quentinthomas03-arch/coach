import { describe, expect, it } from 'vitest'
import { changeLevel, levelText } from './manualLevel'

const l = { mode: 'reprise' as const, repriseLevel: 1, strengthLevel: 5 }

describe('niveau à la demande', () => {
  it('bouge d’un cran et reste dans les bornes', () => {
    expect(changeLevel(l, 'course', 1)).toEqual({ repriseLevel: 2 })
    expect(changeLevel(l, 'course', -1)).toEqual({ repriseLevel: 1 })
    expect(changeLevel(l, 'renfo', 1)).toEqual({ strengthLevel: 5 })
    expect(changeLevel({ ...l, mode: 'forme', formeBaseMinutes: 120 }, 'course', 1)).toEqual({ formeBaseMinutes: 132 })
  })
  it('se lit en clair', () => expect(levelText(l, 'course')).toContain('Niveau 1/9'))
})
