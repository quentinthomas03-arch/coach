import { Link } from 'react-router-dom'

export function MiniButtons({ afterRun }: { afterRun: boolean }) {
  return (
    <div className={`grid gap-2 ${afterRun ? 'grid-cols-2' : ''}`}>
      {afterRun && (
        <Link to="/routine/prevention" className="btn-secondary px-2">
          🦵 Prévention 8 min
        </Link>
      )}
      <Link to="/routine/dix" className="btn-secondary px-2">
        ⏱️ Juste 10 min
      </Link>
    </div>
  )
}
