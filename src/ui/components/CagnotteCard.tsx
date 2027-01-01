import { useState } from 'react'
import { getCagnotte, saveCagnotte } from '../../app/extras'
import { cagnotteStatus } from '../../domain/cagnotte'
import { useDbQuery } from '../useDbQuery'

export function CagnotteCard({ saved, perDay }: { saved: number; perDay: number }) {
  const c = useDbQuery(() => getCagnotte(), [])
  const [label, setLabel] = useState('')
  const [price, setPrice] = useState('')
  if (!c) return null
  const st = cagnotteStatus(c, saved, perDay)
  const n = Number(price.replace(',', '.'))
  return (
    <section className="card tint tint-tabac space-y-2" aria-label="Ma cagnotte">
      <h2 className="display text-lg">Ma cagnotte</h2>
      {c.price ? (
        <>
          <p className="font-semibold">
            {c.label} · <span className="num">{Math.min(st.available, c.price)} / {c.price} €</span>
          </p>
          <div className="h-3 rounded-full bg-surface2 overflow-hidden" role="progressbar" aria-label="Cagnotte" aria-valuemin={0} aria-valuemax={100} aria-valuenow={st.pct}>
            <div className="h-full bg-accent-ink" style={{ width: `${st.pct}%` }} />
          </div>
          {st.reached ? (
            <button className="btn-primary w-full" onClick={() => saveCagnotte({ spent: c.spent + c.price! })}>
              🎁 Je me l’offre
            </button>
          ) : (
            <p className="text-sm text-muted">Dans environ {st.daysLeft} jour{st.daysLeft! > 1 ? 's' : ''} sans fumer.</p>
          )}
          <button className="text-sm underline text-muted min-h-[40px]" onClick={() => saveCagnotte({ spent: c.spent })}>
            Changer d’envie
          </button>
        </>
      ) : (
        <>
          <p className="text-sm">
            <strong className="num">{st.available} €</strong> disponibles. Qu’est-ce que tu veux t’offrir ?
          </p>
          <input className="field" aria-label="Ce que je veux m’offrir" placeholder="ex. une montre" value={label} onChange={(e) => setLabel(e.target.value)} />
          <input className="field" aria-label="Prix en euros" inputMode="decimal" placeholder="Prix en €" value={price} onChange={(e) => setPrice(e.target.value)} />
          <button className="btn-primary w-full" disabled={!label.trim() || !(n > 0)} onClick={() => saveCagnotte({ label: label.trim(), price: Math.round(n), spent: c.spent })}>
            C’est mon objectif
          </button>
        </>
      )}
    </section>
  )
}
