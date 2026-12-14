import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom'
import { PRIORITY_META, type Priority } from './data'
import { usePatients } from './store'

const ICONS: Record<string, string> = {
  desk: 'M3 7h18v4H3zM5 11v8m14-8v8M9 15h6',
  board: 'M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z',
  steth: 'M6 3v6a4 4 0 008 0V3M10 13v3a4 4 0 008 0v-1m0 0a2 2 0 100-4 2 2 0 000 4z',
  chart: 'M4 20V10m6 10V4m6 16v-7m4 7H2',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zm9 16l-4-4',
  plus: 'M12 5v14M5 12h14', bell: 'M6 8a6 6 0 1112 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 004 0', qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM20 14v6h-3', out: 'M15 4h5v16h-5M10 8l-4 4 4 4M6 12h11',
}
export const Icon = ({ n, c = 'h-5 w-5' }: { n: string; c?: string }) => (
  <svg viewBox="0 0 24 24" className={c} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICONS[n]} /></svg>
)

export const PriorityBadge = ({ p, short }: { p: Priority; short?: boolean }) => (
  <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ${PRIORITY_META[p].soft} ${PRIORITY_META[p].text}`}>
    <span className={`h-2 w-2 rounded-full ${PRIORITY_META[p].bg}`} />{p}{!short && <span className="font-medium text-slate-600"> {PRIORITY_META[p].label}</span>}
  </span>
)

export const Logo = ({ light }: { light?: boolean }) => (
  <Link to="/" className="flex items-center" aria-label="TriageX AI home">
    {light ? (
      <span className="flex items-center gap-2.5">
        <img src="/logo-mark.png" alt="" className="h-9 w-auto" />
        <span className="font-display text-xl font-extrabold leading-none text-white">TriageX<span className="block text-sm font-bold tracking-wide text-[#5eead4]">AI</span></span>
      </span>
    ) : <img src="/logo-full.png" alt="TriageX AI" className="h-11 w-auto" />}
  </Link>
)

export const Disclaimer = () => (
  <p className="hint">AI helps sort the queue. It does not diagnose. The doctor makes every clinical decision.</p>
)

type NavItem = [string, string, string, string[]]
const nav: NavItem[] = [
  ['/reception', 'Reception', 'desk', ['receptionist', 'admin']],
  ['/queue', 'Triage board', 'board', ['receptionist', 'doctor', 'admin']],
  ['/doctor', 'Doctor', 'steth', ['doctor', 'admin']],
  ['/qr', 'Check-in QR', 'qr', ['receptionist', 'admin']],
  ['/admin', 'Insights', 'chart', ['admin']],
]

function Palette({ close, role }: { close: () => void; role: string }) {
  const { patients } = usePatients(); const go = useNavigate(); const [q, setQ] = useState('')
  const canRegister = role === 'receptionist' || role === 'admin'
  const items = [
    ...nav.filter(([, , , roles]) => roles.includes(role)).map(([to, l]) => ({ k: to, label: `Go to ${l}`, to })),
    ...(canRegister ? [{ k: 'reg', label: 'Register a new patient', to: '/register' }] : []),
    ...patients.map(p => ({ k: p.id, label: `${p.name} · ${p.id} · ${p.priority}`, to: `/doctor?id=${p.id}` })),
  ].filter(i => i.label.toLowerCase().includes(q.toLowerCase())).slice(0, 8)
  return (
    <div className="fixed inset-0 z-50 grid place-items-start bg-ink/50 p-4 pt-[15vh]" onClick={close}>
      <div className="panel mx-auto w-full max-w-lg overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
        <input autoFocus className="w-full border-b border-line px-4 py-4 text-base outline-none" placeholder="Search patients, pages, actions…" value={q}
          onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') close(); if (e.key === 'Enter' && items[0]) { go(items[0].to); close() } }} />
        <ul className="max-h-72 overflow-auto p-2">
          {items.map((i, n) => <li key={i.k}><button className={`w-full rounded-lg px-3 py-2.5 text-left text-sm hover:bg-slate-100 ${n === 0 ? 'bg-slate-50' : ''}`} onClick={() => { go(i.to); close() }}>{i.label}</button></li>)}
          {!items.length && <li className="px-3 py-6 text-center text-sm text-slate-500">Nothing found. Try a name or token like TX-1003.</li>}
        </ul>
        <div className="border-t border-line px-4 py-2 hint">Enter to open the first result · Esc to close</div>
      </div>
    </div>
  )
}

function AlertPopup() {
  const { alerts, callNow, dismissAlert, audioBlocked, muted, now } = usePatients(); const go = useNavigate()
  const p = alerts[0]; if (!p) return null
  const mins = Math.max(0, Math.round((now - p.arrivedAt) / 60000))
  return (
    <div className="pointer-events-none fixed inset-0 z-[60] flex items-start justify-end p-4 sm:p-6">
      <div role="alertdialog" aria-live="assertive" aria-labelledby="p1-title" className="pointer-events-auto w-full max-w-sm animate-slide overflow-hidden rounded-2xl bg-white shadow-2xl ring-2 ring-p1">
        <div className="flex items-center gap-2.5 bg-p1 px-4 py-2.5 text-sm font-bold text-white">
          <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/70" /><span className="relative h-2.5 w-2.5 rounded-full bg-white" /></span>
          P1 patient admitted. Needs a doctor now.{alerts.length > 1 && <span className="ml-auto whitespace-nowrap">+{alerts.length - 1} more</span>}
        </div>
        <div className="space-y-3 p-4">
          <div><h2 id="p1-title" className="text-xl font-bold">{p.name}, {p.age}</h2><p className="text-sm">{p.id} · {p.department} · waiting {mins} min</p></div>
          <p className="text-sm">{p.symptoms}</p>
          {p.redFlags.length > 0 && <p className="rounded-lg bg-p1/10 p-2.5 text-sm font-medium text-p1">Warning signs: {p.redFlags.join(', ')}</p>}
          <div className="flex gap-2">
            <button className="btn !min-h-[48px] flex-1 !bg-p1 hover:!bg-red-700" onClick={() => { callNow(p.id); go(`/doctor?id=${p.id}`) }}>Call now</button>
            <button className="btn-ghost" onClick={() => dismissAlert(p.id)}>Later</button>
          </div>
          {audioBlocked && !muted && <p className="hint">Click anywhere on the page once to turn on the alert sound.</p>}
          <p className="hint">Flagged by the safety rules. The doctor makes the clinical decision.</p>
        </div>
      </div>
    </div>
  )
}

export function StaffLayout({ children }: { children?: ReactNode }) {
  const { toasts, now, patients, muted, toggleMute, logout, role, session } = usePatients()
  const [open, setOpen] = useState(false); const go = useNavigate()
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(o => !o) } }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [])
  const urgent = patients.filter(p => p.status === 'Waiting' && p.priority === 'P1').length
  const links = nav.filter(([, , , roles]) => roles.includes(role))
  const signOut = () => { logout(); go('/login', { replace: true }) }
  return (
    <div className="flex min-h-screen">
      <aside className="print:hidden sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-ink p-4 md:flex">
        <div className="px-2 py-2"><Logo light /></div>
        <nav className="mt-6 flex-1 space-y-1">
          {links.map(([to, label, ic]) => (
            <NavLink key={to} to={to} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-white text-ink' : 'text-blue-100/80 hover:bg-white/10'}`}>
              <Icon n={ic} />{label}{to === '/queue' && urgent > 0 && <span className="ml-auto rounded-full bg-p1 px-2 text-xs text-white">{urgent}</span>}
            </NavLink>))}
        </nav>
        {(role === 'receptionist' || role === 'admin') && <Link to="/register" className="btn mb-3"><Icon n="plus" c="h-4 w-4" />Register patient</Link>}
        <div className="mb-2 px-3 text-xs text-blue-100/50">{session?.username} · {role}</div>
        <button onClick={signOut} className="flex items-center gap-3 px-3 py-2 text-left text-sm text-blue-100/60 hover:text-white"><Icon n="out" />Sign out</button>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="print:hidden sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper/90 px-5 py-3 backdrop-blur md:px-8">
          <div className="md:hidden"><Logo /></div>
          <button onClick={() => setOpen(true)} className="ml-auto flex min-h-[40px] items-center gap-2 rounded-lg bg-white px-3 text-sm text-slate-500 ring-1 ring-line md:ml-0 md:w-80">
            <Icon n="search" c="h-4 w-4" /><span className="hidden md:inline">Search patients or pages</span><kbd className="ml-auto hidden rounded bg-slate-100 px-1.5 text-xs md:inline">Ctrl K</kbd>
          </button>
          <button onClick={toggleMute} aria-pressed={!muted} aria-label={muted ? 'Turn alert sound on' : 'Turn alert sound off'} className={`flex min-h-[40px] items-center gap-2 rounded-lg px-3 text-sm font-medium ring-1 ring-line ${muted ? 'bg-slate-100 text-slate-500' : 'bg-white text-ink'}`}><Icon n="bell" c="h-4 w-4" /><span className="hidden lg:inline">{muted ? 'Sound off' : 'Sound on'}</span></button>
          <div className="ml-auto hidden text-right text-sm md:block"><b className="font-display text-ink">{new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</b><div className="hint">General Hospital · OPD</div></div>
        </header>
        <nav className="print:hidden flex gap-1 overflow-x-auto border-b border-line bg-white px-3 py-2 md:hidden">
          {links.map(([to, l]) => <NavLink key={to} to={to} className={({ isActive }) => `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-ink text-white' : 'text-slate-600'}`}>{l}</NavLink>)}
        </nav>
        <main className="mx-auto max-w-7xl p-5 md:p-8">{children ?? <Outlet />}</main>
      </div>
      <AlertPopup />
      {open && <Palette close={() => setOpen(false)} role={role} />}
      <div className="fixed bottom-5 right-5 z-50 space-y-2" role="status">{toasts.map(t => <div key={t.id} className="animate-slide rounded-lg bg-ink px-4 py-3 text-sm text-white shadow-xl">{t.msg}</div>)}</div>
    </div>
  )
}
