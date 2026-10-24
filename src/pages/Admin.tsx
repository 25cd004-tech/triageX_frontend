import { useState } from 'react'
import { usePatients } from '../store'
import { DOCTORS, PRIORITY_META, type Priority } from '../data'

export default function Admin() {
  const { patients, now } = usePatients(); const [docs, setDocs] = useState(DOCTORS)
  const wait = (t: number) => Math.max(0, Math.round((now - t) / 60000))
  const avg = patients.length ? Math.round(patients.reduce((s, p) => s + wait(p.arrivedAt), 0) / patients.length) : 0
  const ps = ['P1', 'P2', 'P3', 'P4'] as Priority[]; const counts = ps.map(k => patients.filter(p => p.priority === k).length); const max = Math.max(1, ...counts)
  const depts = [...new Set(patients.map(p => p.department))].map(d => [d, patients.filter(p => p.department === d).length] as const).sort((a, b) => b[1] - a[1])
  const qr = patients.filter(p => p.source === 'QR').length
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Insights</h1>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line ring-1 ring-line md:grid-cols-4">
        {[['Patients today', patients.length], ['Average wait', `${avg} min`], ['Self check-in', patients.length ? `${Math.round((qr / patients.length) * 100)}%` : '0%'], ['Doctors free', docs.filter(d => d.available).length]].map(([l, n]) => <div key={l} className="bg-white p-4"><dd className="font-display text-3xl font-bold text-ink">{n}</dd><dt className="text-sm">{l}</dt></div>)}
      </dl>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="panel p-5"><h2 className="mb-4 text-lg font-bold">Patients by priority</h2>
          <svg viewBox="0 0 400 160" className="w-full" role="img" aria-label="Bar chart of patients by priority">
            {ps.map((k, i) => { const h = (counts[i] / max) * 110; return <g key={k}><rect x={30 + i * 92} y={125 - h} width="60" height={h} rx="6" className={`fill-current ${PRIORITY_META[k].text}`} /><text x={60 + i * 92} y={118 - h} textAnchor="middle" className="fill-ink text-sm font-bold">{counts[i]}</text><text x={60 + i * 92} y="148" textAnchor="middle" className="fill-slate-500 text-xs">{k} {PRIORITY_META[k].label}</text></g> })}
          </svg></section>
        <section className="panel p-5"><h2 className="mb-4 text-lg font-bold">Busiest departments</h2>
          <div className="space-y-3">{depts.map(([d, n]) => <div key={d}><div className="mb-1 flex justify-between text-sm"><span>{d}</span><b className="text-ink">{n}</b></div><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand" style={{ width: `${(n / depts[0][1]) * 100}%` }} /></div></div>)}</div></section>
      </div>
      <section className="panel p-5"><h2 className="mb-3 text-lg font-bold">Doctors on duty</h2>
        <ul className="divide-y divide-line">{docs.map((d, i) => <li key={d.name} className="flex items-center justify-between py-3"><span><b className="text-ink">{d.name}</b> <span className="text-sm">· {d.dept}</span></span>
          <button role="switch" aria-checked={d.available} onClick={() => setDocs(l => l.map((x, j) => j === i ? { ...x, available: !x.available } : x))} className={`min-h-[36px] rounded-full px-4 text-sm font-semibold ${d.available ? 'bg-p4/15 text-p4' : 'bg-slate-100 text-slate-500'}`}>{d.available ? 'Available' : 'Busy'}</button></li>)}</ul></section>
    </div>
  )
}
