import { describe, expect, it } from 'vitest'
import { EVAL_TESTS, offsetsFrom, profileFrom, retestDue, scoreOf } from './evaluation'
import { EXERCISES } from './strength'

const planche = EVAL_TESTS.find((t) => t.id === 'planche')!

describe('évaluation', () => {
  it('note de 1 à 5 selon les seuils', () => {
    expect(scoreOf(planche, 0)).toBe(1)
    expect(scoreOf(planche, 20)).toBe(2)
    expect(scoreOf(planche, 44)).toBe(2)
    expect(scoreOf(planche, 45)).toBe(3)
    expect(scoreOf(planche, 500)).toBe(5)
  })

  it('chaque exercice cité existe', () => {
    const ids = new Set(EXERCISES.map((e) => e.id))
    for (const t of EVAL_TESTS) for (const e of t.exercises) expect(ids.has(e)).toBe(true)
  })

  it('profil : niveau, point faible, progrès', () => {
    const p = profileFrom({ date: '2027-02-15', results: { planche: 80, chaise: 30, pompes: 12 } }, { date: '2027-01-02', results: { planche: 60 } })!
    expect(p.weakest.test.id).toBe('chaise')
    expect(p.strongest.test.id).toBe('planche')
    expect(p.strengthLevel).toBe(3)
    expect(p.scores.find((s) => s.test.id === 'planche')!.delta).toBe(20)
  })

  it('pas de résultat : pas de profil', () => {
    expect(profileFrom({ date: '2027-01-02', results: {} })).toBeUndefined()
  })

  it('ajuste les exercices autour du niveau global, sans toucher aux autres', () => {
    const p = profileFrom({ date: '2027-01-02', results: { planche: 130, chaise: 10 } })!
    const o = offsetsFrom(p, { 'bird-dog': -1, 'pompes-inclinees': 1 })
    expect(p.strengthLevel).toBe(3)
    expect(o['gainage-ventral']).toBe(2)
    expect(o.chaise).toBe(-2)
    expect(o['bird-dog']).toBe(2)
    expect(o['pompes-inclinees']).toBe(1)
  })

  it('refaire les tests après 6 semaines', () => {
    expect(retestDue(undefined, '2027-01-02')).toBe(true)
    expect(retestDue({ date: '2027-01-02', results: {} }, '2027-02-01')).toBe(false)
    expect(retestDue({ date: '2027-01-02', results: {} }, '2027-02-13')).toBe(true)
  })
})
