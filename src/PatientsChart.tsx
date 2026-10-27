import { useState } from 'react'

type R = 'Week' | 'Month' | 'Year'
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
// Sample data. Replace with numbers from your backend (patients per day / week / month).
const DATA: Record<R, { labels: string[]; cur: number[]; prev: number[]; wait: [number, number]; names: [string, string] }> = {
  Week: { labels: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'], cur: [38, 52, 44, 67, 58, 71], prev: [41, 47, 50, 55, 62, 49, 44], wait: [17, 21], names: ['This week', 'Last week'] },
  Month: { labels: ['DAY 1', '5', '10', '15', '20', '25', '30'], cur: [210, 260, 235, 310, 285], prev: [220, 240, 260, 250, 300, 270, 320], wait: [19, 22], names: ['This month', 'Last month'] },
  Year: { labels: MONTHS, cur: [1180, 1090, 1320, 1250, 1410, 1530, 1380, 1490, 1360, 1580], prev: [1020, 980, 1150, 1110, 1200, 1290, 1240, 1330, 1260, 1370, 1300, 1420], wait: [18, 23], names: ['2026', '2025'] },
}
const W = 720, H = 280, PL = 20, PR = 20, PT = 24, PB = 12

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

export default function PatientsChart() {
  const [range, setRange] = useState<R>('Week'); const [hover, setHover] = useState<number | null>(null)
  const d = DATA[range]; const n = d.labels.length; const step = (W - PL - PR) / (n - 1)
  const max = Math.max(...d.cur, ...d.prev) * 1.12
  const x = (i: number) => PL + i * step, y = (v: number) => PT + (1 - v / max) * (H - PT - PB)
  const cur = d.cur.map((v, i) => [x(i), y(v)] as [number, number]); const prev = d.prev.map((v, i) => [x(i), y(v)] as [number, number])
  const total = d.cur.reduce((a, b) => a + b, 0); const base = d.prev.slice(0, d.cur.length).reduce((a, b) => a + b, 0)
  const growth = Math.round(((total - base) / base) * 100); const waitDelta = Math.round(((d.wait[0] - d.wait[1]) / d.wait[1]) * 100)
  const line = smooth(cur); const last = cur[cur.length - 1]
  const area = `${line}L${last[0]},${H - PB}L${cur[0][0]},${H - PB}Z`
  return (
    <section className="rounded-2xl bg-[#141619] p-5 text-white shadow-sm md:p-7" aria-label="Patient volume">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-wrap gap-x-10 gap-y-3">
          <div><div className="font-display text-5xl font-bold leading-none">{total.toLocaleString()}</div><div className="mt-1.5 text-xs font-semibold tracking-widest text-slate-400">PATIENTS</div></div>
          <div><div className="font-display text-5xl font-bold leading-none">{d.wait[0]}<span className="ml-1 text-xl font-semibold text-slate-400">min</span></div>
            <div className="mt-1.5 flex items-center gap-2 text-xs font-semibold tracking-widest text-slate-400">AVG WAIT <span className={waitDelta <= 0 ? 'text-[#5eead4]' : 'text-[#ff8a80]'}>{waitDelta <= 0 ? '↓' : '↑'} {Math.abs(waitDelta)}%</span></div></div>
          <div className="self-end pb-0.5 text-sm font-semibold"><span className={growth >= 0 ? 'text-[#4da3ff]' : 'text-[#ff8a80]'}>{growth >= 0 ? '↑' : '↓'} {Math.abs(growth)}%</span> <span className="text-slate-400">vs {d.names[1].toLowerCase()}</span></div>
        </div>
        <div className="flex gap-2" role="group" aria-label="Time range">
          {(['Year', 'Month', 'Week'] as R[]).map(r => <button key={r} aria-pressed={range === r} onClick={() => { setRange(r); setHover(null) }}
            className={`min-h-[36px] rounded-full px-4 text-xs font-semibold tracking-widest ring-1 transition ${range === r ? 'bg-[#4da3ff]/15 text-white ring-[#4da3ff]' : 'text-slate-300 ring-white/25 hover:bg-white/5'}`}>{r.toUpperCase()}</button>)}
        </div>
      </div>
      <div className="relative mt-6" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Patients, ${d.names[0]}: ${total} in total, ${Math.abs(growth)}% ${growth >= 0 ? 'more' : 'fewer'} than ${d.names[1]}`}
          onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; setHover(Math.max(0, Math.min(n - 1, Math.round((px - PL) / step)))) }}>
          <defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2f8cff" stopOpacity=".28" /><stop offset="1" stopColor="#2f8cff" stopOpacity="0" /></linearGradient></defs>
          {[0.25, 0.5, 0.75].map(f => <line key={f} x1={PL} x2={W - PR} y1={PT + f * (H - PT - PB)} y2={PT + f * (H - PT - PB)} stroke="#fff" strokeOpacity=".05" />)}
          <path d={smooth(prev)} fill="none" stroke="#8b8f97" strokeWidth="2" strokeDasharray="2 6" strokeLinecap="round" />
          <g key={range}>
            <path d={area} fill="url(#gArea)" className="fade-in" />
            <path d={line} fill="none" stroke="#2f8cff" strokeWidth="3.5" strokeLinecap="round" pathLength={1} className="draw" />
          </g>
          {cur.map(([px, py], i) => i % 2 === 0 && i !== cur.length - 1 && <circle key={i} cx={px} cy={py} r="5" fill="#141619" stroke="#2f8cff" strokeWidth="2.5" />)}
          <circle cx={last[0]} cy={last[1]} r="6.5" fill="#2f8cff" />
          {hover !== null && <g><line x1={x(hover)} x2={x(hover)} y1={PT} y2={H - PB} stroke="#fff" strokeOpacity=".15" />{cur[hover] && <circle cx={cur[hover][0]} cy={cur[hover][1]} r="7" fill="#fff" stroke="#2f8cff" strokeWidth="3" />}</g>}
        </svg>
        {hover !== null && <div className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg bg-white px-3 py-1.5 text-xs text-ink shadow-lg" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <b>{d.labels[hover]}</b> · {d.cur[hover] ?? 'no data yet'}{d.cur[hover] !== undefined && ' patients'}<span className="text-slate-500"> · {d.names[1].toLowerCase()} {d.prev[hover]}</span></div>}
        <div className="relative mt-2 h-5 text-[11px] font-semibold tracking-wider text-slate-400" aria-hidden>
          {d.labels.map((l, i) => <span key={l + i} className="absolute -translate-x-1/2" style={{ left: `${(x(i) / W) * 100}%` }}>{l}</span>)}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
        <span className="rounded-full px-3 py-1 font-semibold ring-1 ring-[#2f8cff] text-white">{d.names[0]}</span>
        <span className="rounded-full px-3 py-1 text-slate-300 ring-1 ring-white/25 [border-style:dashed]">{d.names[1]}</span>
        <span className="ml-auto text-slate-500">Sample data. Connect your backend to show live numbers.</span>
      </div>
    </section>
  )
}
