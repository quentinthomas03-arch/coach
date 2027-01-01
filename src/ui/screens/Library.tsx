import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LIBRARY, MOBILITY, searchLibrary } from '../../domain/library'

const MUSCLES = [...new Set(LIBRARY.map((e) => e.muscle))].sort((a, b) => a.localeCompare(b, 'fr'))
const CATEGORIES = [...new Set(LIBRARY.map((e) => e.category))]
const LEVEL = ['', 'Facile', 'Intermédiaire', 'Avancé']

export function Library() {
  const [text, setText] = useState('')
  const [muscle, setMuscle] = useState('')
  const [category, setCategory] = useState('')
  const list = searchLibrary({ text, muscle, category })
  return (
    <div className="space-y-4">
      <h1 className="display text-3xl">Exercices</h1>
      <section className="card space-y-2">
        <h2 className="display text-xl">Souplesse guidée</h2>
        {Object.entries(MOBILITY).map(([id, r]) => (
          <Link key={id} to={`/routine/${id}`} className="btn-secondary w-full">
            {r.name}
          </Link>
        ))}
      </section>
      <input type="search" className="w-full min-h-[44px] rounded-btn border border-line bg-surface px-3" placeholder="Chercher un exercice" aria-label="Chercher un exercice" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="grid grid-cols-2 gap-2">
        <select className="min-h-[44px] rounded-btn border border-line bg-surface px-2" aria-label="Muscle" value={muscle} onChange={(e) => setMuscle(e.target.value)}>
          <option value="">Tous les muscles</option>
          {MUSCLES.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
        <select className="min-h-[44px] rounded-btn border border-line bg-surface px-2" aria-label="Type" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Tous les types</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <p className="text-sm text-muted">{list.length} exercice(s)</p>
      <ul className="space-y-2">
        {list.map((e) => (
          <li key={e.name} className="card">
            <p className="font-semibold">{e.name}</p>
            <p className="text-xs text-muted">
              {e.muscle} · {e.category} · {LEVEL[e.level]}
              {e.sides ? ' · des deux côtés' : ''}
            </p>
            <p className="text-sm mt-1">{e.description}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
