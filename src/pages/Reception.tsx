import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePatients } from '../store'
import { PRIORITY_META, order, type Patient } from '../data'
import { PriorityBadge, Icon } from '../ui'
import Scanner from '../Scanner'
import PatientsChart from '../PatientsChart'

const tabs = ['All', 'P1', 'P2', 'P3', 'P4']
export default function Reception() {
  const { patients, setStatus, toast, now } = usePatients()
  const [q, setQ] = useState(''); const [tab, setTab] = useState('All'); const [sel, setSel] = useState<Patient | null>(null); const [scan, setScan] = useState(false)
  const onScan = (t: string) => { const id = t.match(/TX-\d+/i)?.[0].toUpperCase(); const f = patients.find(x => x.id === id); setScan(false); if (f) setSel(f); else toast('No patient found for that code') }
  const active = patients.filter(p => p.status !== 'Done')
  const list = active.filter(p => (tab === 'All' || p.priority === tab) && (p.name + p.id + p.phone).toLowerCase().includes(q.toLowerCase())).sort(order)
  const mins = (p: Patient) => Math.max(0, Math.round((now - p.arrivedAt) / 60000))
  const stats: [string, number][] = [['Waiting', active.filter(p => p.status === 'Waiting').length], ['Urgent (P1, P2)', active.filter(p => p.priority < 'P3').length], ['Checked in by QR', patients.filter(p => p.source === 'QR').length], ['Registered at desk', patients.filter(p => p.source === 'Reception').length]]
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold">Reception</h1><div className="flex gap-2"><button className="btn-ghost" onClick={() => setScan(true)}><Icon n="qr" c="h-4 w-4" />Scan token</button><Link to="/register" className="btn"><Icon n="plus" c="h-4 w-4" />Register patient</Link></div></div>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line ring-1 ring-line md:grid-cols-4">
        {stats.map(([l, n]) => <div key={l} className="bg-white p-4"><dd className="font-display text-3xl font-bold text-ink">{n}</dd><dt className="text-sm">{l}</dt></div>)}
      </dl>
      <PatientsChart />
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-lg bg-white p-1 ring-1 ring-line">{tabs.map(t => <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t} className={`min-h-[36px] rounded-md px-3 text-sm font-semibold ${tab === t ? 'bg-ink text-white' : 'text-slate-600'}`}>{t}</button>)}</div>
        <input className="input !min-h-[40px] max-w-xs" placeholder="Search name, token or phone" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      <div className="panel overflow-hidden">
        {list.map(p => (
          <button key={p.id} onClick={() => setSel(p)} className={`flex w-full items-center gap-4 border-b border-l-4 border-b-line px-4 py-3.5 text-left last:border-b-0 hover:bg-slate-50 ${PRIORITY_META[p.priority].rail}`}>
            <div className="min-w-0 flex-1"><div className="truncate font-semibold text-ink">{p.name} <span className="font-normal text-slate-500">· {p.age} · {p.id}</span></div><div className="truncate text-sm">{p.symptoms}</div></div>
            <div className="hidden w-40 text-sm md:block">{p.department}</div>
            <div className="hidden w-24 text-sm md:block">{mins(p)} min</div>
            <div className="hidden w-28 text-sm text-slate-500 md:block">{p.status}</div>
            <PriorityBadge p={p.priority} short />
          </button>))}
        {!list.length && <p className="p-10 text-center">No patients match. Clear the search or register a new patient.</p>}
      </div>
      {scan && <Scanner onScan={onScan} onClose={() => setScan(false)} />}
      {sel && (
        <div className="fixed inset-0 z-40 bg-ink/40" onClick={() => setSel(null)}>
          <aside className="absolute right-0 top-0 h-full w-full max-w-md animate-slide space-y-5 overflow-auto bg-white p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between"><div><h2 className="text-2xl font-bold">{sel.name}</h2><p className="text-sm">{sel.age} years · {sel.gender} · {sel.phone || 'No phone'}</p></div><button className="text-2xl leading-none text-slate-400" aria-label="Close" onClick={() => setSel(null)}>×</button></div>
            <PriorityBadge p={sel.priority} />
            {sel.redFlags.length > 0 && <p className="rounded-lg bg-p1/10 p-3 text-sm font-medium text-p1">Warning signs: {sel.redFlags.join(', ')}</p>}
            <div><div className="label">Symptoms</div><p>{sel.symptoms}</p></div>
            <div><div className="label">Suggested department</div><p>{sel.department}</p></div>
            <div className="flex gap-2"><button className="btn flex-1" onClick={() => { setStatus(sel.id, 'In consultation'); toast(`${sel.name} sent to ${sel.department}`); setSel(null) }}>Send to doctor</button><button className="btn-ghost" onClick={() => { setStatus(sel.id, 'Done'); toast(`${sel.name} marked done`); setSel(null) }}>Mark done</button></div>
          </aside>
        </div>)}
    </div>
  )
}
