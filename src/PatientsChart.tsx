import { useMemo, useState } from 'react'
import { usePatients } from './store'
import type { Patient } from './data'

export interface ChartPoint {
  date: string
  total: number
  p1: number
  avg_wait_minutes: number
}

type R = 'Week' | 'Month' | 'Quarter'
const DAYS: Record<R, number> = { Week: 7, Month: 30, Quarter: 90 }
const W = 720, H = 110, PL = 16, PR = 16, PT = 10, PB = 6

// Turns points into a smooth curve (Catmull-Rom converted to Bezier).
function smooth(p: [number, number][]) {
  if (p.length < 2) return ''
  let d = `M${p[0][0]},${p[0][1]}`
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], e = p[i + 2] ?? c
    d += `C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c[0]},${c[1]}`
  }
  return d
}

const parseDate = (iso: string) => new Date(`${iso}T00:00:00`)
const dayLabel = (iso: string) => parseDate(iso).toLocaleDateString([], { weekday: 'short' }).toUpperCase()
const shortDate = (iso: string) => parseDate(iso).toLocaleDateString([], { day: 'numeric', month: 'short' })

function labelFor(iso: string, range: R, i: number): string {
  if (range === 'Week') return dayLabel(iso)
  if (range === 'Month') return i % 5 === 0 ? String(parseDate(iso).getDate()) : ''
  const d = parseDate(iso)
  return d.getDate() <= 3 || i === 0 ? d.toLocaleDateString([], { month: 'short' }).toUpperCase() : ''
}

function buildSeries(patients: Patient[], days: number, now: number): ChartPoint[] {
  const buckets = new Map<string, { total: number; p1: number; waitSum: number }>()
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now - i * 86400000)
    const iso = d.toISOString().slice(0, 10)
    buckets.set(iso, { total: 0, p1: 0, waitSum: 0 })
  }
  for (const p of patients) {
    const iso = new Date(p.arrivedAt).toISOString().slice(0, 10)
    const b = buckets.get(iso)
    if (!b) continue
    b.total += 1
    if (p.priority === 'P1') b.p1 += 1
    b.waitSum += Math.max(0, Math.round((now - p.arrivedAt) / 60000))
  }
  return Array.from(buckets.entries()).map(([date, b]) => ({
    date,
    total: b.total,
    p1: b.p1,
    avg_wait_minutes: b.total ? Math.round(b.waitSum / b.total) : 0,
  }))
}

export default function PatientsChart() {
  const { patients, now } = usePatients()
  const [range, setRange] = useState<R>('Week')
  const [hover, setHover] = useState<number | null>(null)

  const series = useMemo(() => buildSeries(patients, DAYS[range], now), [patients, range, now])

  const n = series.length
  const step = n > 1 ? (W - PL - PR) / (n - 1) : 0
  const cur = series.map(p => p.total)
  const max = Math.max(1, ...cur) * 1.12
  const x = (i: number) => PL + i * step, y = (v: number) => PT + (1 - v / max) * (H - PT - PB)
  const pts = series.map((p, i) => [x(i), y(p.total)] as [number, number])
  const total = cur.reduce((a, b) => a + b, 0)
  const activeDays = series.filter(p => p.total > 0).length
  const avgWait = activeDays
    ? Math.round(series.reduce((a, p) => a + p.avg_wait_minutes * p.total, 0) / Math.max(1, series.reduce((a, p) => a + p.total, 0)))
    : 0
  const p1 = series.reduce((a, p) => a + p.p1, 0)
  const half = Math.floor(n / 2)
  const firstHalf = cur.slice(0, half).reduce((a, b) => a + b, 0)
  const secondHalf = cur.slice(half).reduce((a, b) => a + b, 0)
  const growth = firstHalf ? Math.round(((secondHalf - firstHalf) / firstHalf) * 100) : 0
  const line = smooth(pts)
  const area = pts.length ? `${line}L${pts[pts.length - 1][0]},${H - PB}L${pts[0][0]},${H - PB}Z` : ''
  const labels = series.map((p, i) => labelFor(p.date, range, i))
  const hp = hover !== null ? series[hover] : null

  return (
    <section className="rounded-2xl bg-[#141619] p-3 text-white shadow-sm md:p-4" aria-label="Patient volume">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-wrap gap-x-10 gap-y-3">
          <div><div className="font-display text-4xl font-bold leading-none">{total.toLocaleString()}</div><div className="mt-1 text-xs font-semibold tracking-widest text-slate-400">PATIENTS</div></div>
          <div><div className="font-display text-4xl font-bold leading-none">{avgWait}<span className="ml-1 text-lg font-semibold text-slate-400">min</span></div>
            <div className="mt-1.5 flex items-center gap-2 text-xs font-semibold tracking-widest text-slate-400">AVG WAIT</div></div>
          <div><div className="font-display text-4xl font-bold leading-none text-[#ff8a80]">{p1}</div><div className="mt-1 text-xs font-semibold tracking-widest text-slate-400">P1 CASES</div></div>
          <div className="self-end pb-0.5 text-sm font-semibold"><span className={growth >= 0 ? 'text-[#4da3ff]' : 'text-[#ff8a80]'}>{growth >= 0 ? '↑' : '↓'} {Math.abs(growth)}%</span> <span className="text-slate-400">second half vs first</span></div>
        </div>
        <div className="flex gap-2" role="group" aria-label="Time range">
          {(['Quarter', 'Month', 'Week'] as R[]).map(r => <button key={r} aria-pressed={range === r} onClick={() => { setRange(r); setHover(null) }}
            className={`min-h-[36px] rounded-full px-4 text-xs font-semibold tracking-widest ring-1 transition ${range === r ? 'bg-[#4da3ff]/15 text-white ring-[#4da3ff]' : 'text-slate-300 ring-white/25 hover:bg-white/5'}`}>{r.toUpperCase()}</button>)}
        </div>
      </div>
      <div className="relative mt-2" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Patients, last ${DAYS[range]} days: ${total} in total, average wait ${avgWait} minutes`}
          onMouseMove={e => { if (!n) return; const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; setHover(Math.max(0, Math.min(n - 1, Math.round((px - PL) / Math.max(step, 1))))) }}>
          <defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2f8cff" stopOpacity=".28" /><stop offset="1" stopColor="#2f8cff" stopOpacity="0" /></linearGradient></defs>
          {[0.25, 0.5, 0.75].map(f => <line key={f} x1={PL} x2={W - PR} y1={PT + f * (H - PT - PB)} y2={PT + f * (H - PT - PB)} stroke="#fff" strokeOpacity=".05" />)}
          {n > 1 && <g key={range}>
            <path d={area} fill="url(#gArea)" className="fade-in" />
            <path d={line} fill="none" stroke="#2f8cff" strokeWidth="3.5" strokeLinecap="round" pathLength={1} className="draw" />
          </g>}
          {pts.map(([px, py], i) => n > 1 && (n <= 10 || i % Math.ceil(n / 8) === 0) && i !== n - 1 && <circle key={i} cx={px} cy={py} r="5" fill="#141619" stroke="#2f8cff" strokeWidth="2.5" />)}
          {pts.length > 0 && <circle cx={pts[n - 1][0]} cy={pts[n - 1][1]} r="6.5" fill="#2f8cff" />}
          {hover !== null && pts[hover] && <g><line x1={x(hover)} x2={x(hover)} y1={PT} y2={H - PB} stroke="#fff" strokeOpacity=".15" /><circle cx={pts[hover][0]} cy={pts[hover][1]} r="7" fill="#fff" stroke="#2f8cff" strokeWidth="3" /></g>}
        </svg>
        {hp && <div className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg bg-white px-3 py-1.5 text-xs text-ink shadow-lg" style={{ left: `${(x(hover!) / W) * 100}%` }}>
          <b>{shortDate(hp.date)}</b> · {hp.total} patients{hp.p1 > 0 && <span className="font-semibold text-p1"> · {hp.p1} P1</span>}<span className="text-slate-500"> · wait {hp.avg_wait_minutes} min</span></div>}
        <div className="relative mt-2 h-5 text-[11px] font-semibold tracking-wider text-slate-400" aria-hidden>
          {labels.map((l, i) => l ? <span key={series[i].date} className="absolute -translate-x-1/2" style={{ left: `${(x(i) / W) * 100}%` }}>{l}</span> : null)}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
        <span className="rounded-full px-3 py-1 font-semibold ring-1 ring-[#2f8cff] text-white">Local session data</span>
        <span className="ml-auto text-slate-500">Last {DAYS[range]} days</span>
      </div>
    </section>
  )
}
