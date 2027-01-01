import { describe, expect, it } from 'vitest'
import { hrZones } from './hrZones'
import { LIBRARY, MOBILITY, searchLibrary } from './library'

describe('bibliothèque', () => {
  it('noms uniques et routines complètes', () => {
    expect(new Set(LIBRARY.map((e) => e.name)).size).toBe(LIBRARY.length)
    expect(Object.keys(MOBILITY)).toHaveLength(4)
  })

  it('recherche sans accents et par muscle', () => {
    expect(searchLibrary({ text: 'fleches' })).toHaveLength(0)
    expect(searchLibrary({ text: 'flechisseurs' }).length).toBeGreaterThan(0)
    expect(searchLibrary({ muscle: 'Mollets' }).every((e) => e.muscle === 'Mollets')).toBe(true)
  })
})

describe('zones cardiaques', () => {
  it('Karvonen avec la FC de repos', () => {
    expect(hrZones(190, 50)[1]).toMatchObject({ fromBpm: 134, toBpm: 148 })
    expect(hrZones(190)[1]).toMatchObject({ fromBpm: 114, toBpm: 133 })
  })
})
