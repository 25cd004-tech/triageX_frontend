import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePatients } from '../store'
import { order, vitalFlag, PRIORITY_META, type Vitals } from '../data'
import { Disclaimer, PriorityBadge } from '../ui'
import PregnancyModule from '../PregnancyModule'

export default function Doctor() {
  const { patients, setStatus, callNext, toast, now, completeVisit } = usePatients()
  const [params] = useSearchParams(); const [sel, setSel] = useState<string | null>(params.get('id')); const [note, setNote] = useState('')
  useEffect(() => { const id = params.get('id'); if (id) setSel(id) }, [params])
  const queue = patients.filter(p => p.status !== 'Done').sort(order)
  const p = queue.find(x => x.id === sel) ?? queue[0]
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key.toLowerCase() === 'n' && !(e.target instanceof HTMLTextAreaElement) && !(e.target instanceof HTMLInputElement)) { const n = callNext(); if (n) setSel(n.id) } }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  })
  const vit: [string, keyof Vitals, string][] = [['Temperature', 'temp', '°C'], ['Heart rate', 'hr', 'bpm'], ['BP top', 'sys', 'mmHg'], ['BP bottom', 'dia', 'mmHg'], ['Oxygen', 'spo2', '%']]
  const isObGyn = p?.department === 'Gynecology & Obstetrics'
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-3xl font-bold">Doctor</h1><p className="mt-1">{queue.length} in your queue, most urgent first</p></div>
        <div className="flex gap-2"><button className="btn-ghost" onClick={() => { const n = callNext(); if (n) setSel(n.id) }}>Call next patient <kbd className="rounded bg-slate-100 px-1.5 text-xs">N</kbd></button></div></div>
      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <div className="space-y-2">
          {queue.map(x => (
            <button key={x.id} onClick={() => setSel(x.id)} aria-current={p?.id === x.id} className={`panel block w-full border-l-4 p-3 text-left ${PRIORITY_META[x.priority].rail} ${p?.id === x.id ? 'ring-2 ring-brand' : ''}`}>
              <div className="flex items-center justify-between gap-2"><b className="text-ink">{x.name}</b><PriorityBadge p={x.priority} short /></div>
              <div className="mt-0.5 truncate text-sm">{x.symptoms}</div>
              <div className="mt-1 text-xs text-slate-500">{x.status === 'In consultation' ? 'In consultation' : `Waiting ${Math.max(0, Math.round((now - x.arrivedAt) / 60000))} min`}</div>
            </button>))}
          {!queue.length && <div className="panel p-6 text-center">Queue is clear. New patients appear here automatically.</div>}
        </div>
        {p && (
          <div className="space-y-5">
            <div className="panel space-y-5 p-5 md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-2xl font-bold">{p.name}</h2><p className="text-sm">{p.age} years · {p.gender} · {p.id}</p></div><PriorityBadge p={p.priority} /></div>
              {p.redFlags.length > 0 && <div className="rounded-lg border-l-4 border-p1 bg-p1/10 p-3 text-sm"><b className="text-p1">Red flags:</b> {p.redFlags.join(', ')}</div>}
              <div className="rounded-lg bg-slate-50 p-4"><div className="label">What the patient reported</div><p>{p.symptoms}</p></div>
              <div className="rounded-lg bg-brand/5 p-4 ring-1 ring-brand/15"><div className="label !text-brand">AI suggestion</div><p className="text-sm">Priority <b>{p.priority}</b> ({PRIORITY_META[p.priority].label}). Suggested department: <b>{p.department}</b>.</p><p className="hint mt-1">Based on symptoms, vitals and age. Not a diagnosis.</p></div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">{vit.map(([l, k, u]) => { const bad = vitalFlag(k, p.vitals[k]); return <div key={k} className={`rounded-lg p-3 ${bad ? 'bg-p1/10 ring-1 ring-p1/40' : 'bg-slate-50'}`}><div className="text-xs text-slate-500">{l}</div><div className={`font-display text-xl font-bold ${bad ? 'text-p1' : 'text-ink'}`}>{k === 'temp' ? p.vitals.temp?.toFixed(1) ?? '—' : p.vitals[k] ?? '—'}</div><div className="text-[11px] text-slate-400">{u}</div></div> })}</div>
              <div><label className="label" htmlFor="note">Your clinical notes</label><textarea id="note" className="input !py-3 h-24" value={note} onChange={e => setNote(e.target.value)} placeholder="Findings, orders, follow-up" /></div>
              <div className="flex flex-wrap gap-2">
                <button className="btn" disabled={p.status === 'In consultation'} onClick={() => { setStatus(p.id, 'In consultation'); toast(`Consultation started with ${p.name}`) }}>Start consultation</button>
                <button className="btn-ghost" onClick={async () => {
                  if (await completeVisit(p.id, note)) {
                    setNote('')
                    toast(`${p.name} marked done${note.trim() ? ' · notes saved' : ''}`)
                  }
                }}>Finish visit</button>
              </div>
              <Disclaimer />
            </div>
            {/* Pregnancy module — only shown for OB-GYN patients */}
            {isObGyn && <PregnancyModule patient={p} />}
          </div>
        )}
      </div>
    </div>
  )
}
