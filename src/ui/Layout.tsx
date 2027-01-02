import { NavLink, Outlet, Link, useLocation } from 'react-router-dom'
import { IconCoach, IconHealth, IconSettings, IconStats, IconToday, IconWeek } from './icons'
import { BackupBanner } from './components/BackupBanner'
import { useDbQuery } from './useDbQuery'
import { getTabac } from '../app/config'
import { todayISO } from '../domain/dates'

const TABS = [
  { to: '/aujourdhui', label: "Aujourd'hui", Icon: IconToday },
  { to: '/semaine', label: 'Séances', Icon: IconWeek },
  { to: '/coach', label: 'Coach', Icon: IconCoach },
  { to: '/sante', label: 'Santé', Icon: IconHealth },
  { to: '/suivi', label: 'Progrès', Icon: IconStats },
]

export function Layout() {
  const { pathname } = useLocation()
  const inPlan = pathname === '/semaine' || pathname === '/plan'
  const tabac = useDbQuery(() => getTabac(), [])
  // SOS toujours à portée de pouce une fois l'arrêt commencé (Aujourd'hui a déjà son bouton).
  const showSos = !!tabac && todayISO() >= tabac.quitDate && pathname !== '/tabac' && !pathname.startsWith('/renfo')
  return (
    <div className="min-h-[100dvh] flex flex-col">
      <header className="sticky top-0 z-10 bg-bg/90 backdrop-blur pt-[env(safe-area-inset-top)]">
        <div className="flex items-center justify-between px-4 h-12">
          <span className="display text-lg">Coach</span>
          {pathname !== '/reglages' && (
            <Link to="/reglages" aria-label="Réglages" className="w-11 h-11 -mr-2 flex items-center justify-center text-muted">
              <IconSettings />
            </Link>
          )}
        </div>
      </header>
      <BackupBanner />
      <main className="flex-1 px-4 pt-3 pb-[calc(84px+env(safe-area-inset-bottom))]">
        {inPlan && (
          <div className="grid grid-cols-2 gap-1 p-1 mb-3 rounded-full bg-surface2" role="tablist" aria-label="Plan">
            {[
              { to: '/semaine', label: 'Ma semaine' },
              { to: '/plan', label: 'Objectif et forme' },
            ].map((s) => (
              <Link key={s.to} to={s.to} role="tab" aria-selected={pathname === s.to} className={`min-h-[40px] flex items-center justify-center rounded-full text-sm font-semibold ${pathname === s.to ? 'bg-surface shadow' : 'text-muted'}`}>
                {s.label}
              </Link>
            ))}
          </div>
        )}
        <Outlet />
      </main>
      {showSos && (
        <Link to="/tabac?sos=1" className="fixed right-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-10 min-h-[52px] px-4 flex items-center rounded-full bg-ink text-bg font-semibold shadow-lg">
          🆘 Envie
        </Link>
      )}
      <nav
        aria-label="Navigation principale"
        className="fixed bottom-0 inset-x-0 z-10 bg-surface/95 backdrop-blur border-t border-line pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="grid grid-cols-5">
          {TABS.map(({ to, label, Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 h-16 text-xs font-medium ${isActive || (to === '/semaine' && inPlan) ? 'text-ink' : 'text-muted'}`
                }
              >
                {({ isActive: active }) => {
                  const isActive = active || (to === '/semaine' && inPlan)
                  return (
                  <>
                    <span className={`flex items-center justify-center w-11 h-7 rounded-full ${isActive ? 'bg-accent text-on-accent' : ''}`}>
                      <Icon width={20} height={20} />
                    </span>
                    {label}
                  </>
                  )
                }}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

export function PageTitle({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-4">
      <h1 className="display text-2xl">{children}</h1>
      {sub && <p className="text-muted mt-1">{sub}</p>}
    </div>
  )
}
