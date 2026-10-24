import { Link } from 'react-router-dom'
import { Logo, PriorityBadge } from '../ui'
import { PRIORITY_META, type Priority } from '../data'

const lanes: [Priority, string, string][] = [
  ['P1', 'Ravi Kumar, 58', 'Chest pain, short of breath'], ['P2', 'Arun S, 34', 'High fever, 3 days'],
  ['P3', 'Priya N, 27', 'Stomach pain, vomiting'], ['P4', 'Karthik R, 19', 'Mild cough'],
]
const flow = ['Scan the QR code at the entrance', 'Enter name and age', 'Choose or type symptoms', 'Add vitals if you have them', 'See your priority and token', 'Wait for your doctor, with a live queue']

export default function Landing() {
  return (
    <div>
      <section className="bg-ink text-white">
        <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-8">
          <Logo light />
          <div className="flex gap-2"><Link to="/login" className="btn-ghost !bg-transparent !text-white !ring-white/25 hover:!bg-white/10">Staff sign in</Link></div>
        </header>
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-10 md:grid-cols-2 md:px-8 md:pb-28 md:pt-16">
          <div>
            <h1 className="!text-white text-5xl font-extrabold leading-[1.05] md:text-6xl">Right patient.<br />Right priority.<br />Right doctor.</h1>
            <p className="mt-6 max-w-md text-lg text-blue-100/80">Patients check in from their phone in under two minutes. Staff see who needs care first, and why.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/intake" className="btn !min-h-[52px] !px-6 !text-base">Check in as a patient</Link>
              <Link to="/queue" className="btn-ghost !min-h-[52px] !bg-transparent !px-6 !text-base !text-white !ring-white/25 hover:!bg-white/10">Open the triage board</Link>
            </div>
          </div>
          <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10" aria-label="Preview of the triage board">
            <div className="mb-3 flex items-center justify-between text-sm text-blue-100/70"><span>Live triage board</span><span>4 waiting</span></div>
            <div className="space-y-2.5">
              {lanes.map(([p, n, s], i) => (
                <div key={p} className={`flex items-center gap-3 rounded-lg border-l-4 bg-white p-3 text-ink ${PRIORITY_META[p].rail} ${i === 0 ? 'animate-drop' : ''}`}>
                  <div className="flex-1"><div className="font-semibold">{n}</div><div className="text-sm text-slate-500">{s}</div></div>
                  <PriorityBadge p={p} />
                </div>))}
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:grid-cols-5 md:px-8">
        <div className="md:col-span-2">
          <h2 className="text-3xl font-bold">A visit, start to finish</h2>
          <p className="mt-3 max-w-sm">No app to install. Elderly patients can ask reception to do these steps for them.</p>
        </div>
        <ol className="space-y-3 md:col-span-3">
          {flow.map((t, i) => <li key={t} className="flex items-center gap-4 border-b border-line pb-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink font-display text-sm font-bold text-white">{i + 1}</span><span className="text-ink">{t}</span></li>)}
        </ol>
      </section>
      <section className="border-t border-line bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-16 md:grid-cols-4 md:px-8">
          {(['P1', 'P2', 'P3', 'P4'] as Priority[]).map(p => (
            <div key={p} className={`border-l-4 pl-4 ${PRIORITY_META[p].rail}`}><div className="font-display text-2xl font-bold text-ink">{p} {PRIORITY_META[p].label}</div><p className="mt-1 text-sm">{PRIORITY_META[p].hint}. {PRIORITY_META[p].target}.</p></div>))}
        </div>
        <p className="pb-10 text-center hint">AI helps sort the queue. It does not diagnose. The doctor makes every clinical decision.</p>
      </section>
    </div>
  )
}
