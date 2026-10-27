import { usePatients } from '../store'
import { DOCTORS, PRIORITY_META, order, type Priority } from '../data'
import { PriorityBadge } from '../ui'

export default function Queue() {
  const { patients, callNext, now } = usePatients()
  const waiting = patients.filter(p => p.status === 'Waiting').sort(order)
  const active = patients.filter(p => p.status === 'In consultation')
  const mins = (t: number) => Math.max(0, Math.round((now - t) / 60000))
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-3xl font-bold">Triage board</h1><p className="mt-1">{waiting.length} waiting · {active.length} with a doctor · {DOCTORS.filter(d => d.available).length} doctors free</p></div>
        <button className="btn !min-h-[48px] !px-5" onClick={callNext} disabled={!waiting.length}>Call next patient</button>
      </div>
      {active.length > 0 && <div className="panel flex flex-wrap items-center gap-x-6 gap-y-2 p-4"><b className="text-ink">With a doctor</b>{active.map(p => <span key={p.id} className="text-sm">{p.id} {p.name}, {p.department}</span>)}</div>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {(['P1', 'P2', 'P3', 'P4'] as Priority[]).map(k => {
          const list = waiting.filter(p => p.priority === k); const m = PRIORITY_META[k]
          return (
            <section key={k} className="rounded-xl bg-white/60 p-3 ring-1 ring-line">
              <header className={`mb-3 flex items-center justify-between border-b-2 pb-2 ${m.rail}`}><h2 className="text-lg font-bold">{k} {m.label}</h2><span className={`font-display text-xl font-bold ${m.text}`}>{list.length}</span></header>
              <p className="hint mb-3">{m.target}</p>
              <div className="space-y-2.5">
                {list.map(p => { const w = mins(p.arrivedAt); const over = w > m.mins
                  return (
                    <article key={p.id} className={`rounded-lg border-l-4 bg-white p-3 shadow-sm ring-1 ring-line ${m.rail}`}>
                      <div className="flex justify-between gap-2"><b className="text-ink">{p.name}</b><span className="text-xs text-slate-500">{p.id}</span></div>
                      <div className="mt-0.5 text-sm">{p.department}</div>
                      <div className="mt-2 h-1.5 rounded-full bg-slate-100"><div className={`h-1.5 rounded-full ${over ? 'bg-p1' : m.bg}`} style={{ width: `${Math.min(100, (w / m.mins) * 100)}%` }} /></div>
                      <div className={`mt-1 text-xs ${over ? 'font-semibold text-p1' : 'text-slate-500'}`}>{over ? `Over target by ${w - m.mins} min` : `Waiting ${w} min`}</div>
                    </article>) })}
                {!list.length && <p className="py-6 text-center text-sm text-slate-400">No patients in this group</p>}
              </div>
            </section>)
        })}
      </div>
    </div>
  )
}
