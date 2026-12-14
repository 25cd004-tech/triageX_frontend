import { usePatients } from '../store'
import PatientsChart from '../PatientsChart'
import ExportReport from '../ExportReport'

export default function Admin() {
  const { patients, now, doctors, setDoctorAvailability } = usePatients()
  const wait = (t: number) => Math.max(0, Math.round((now - t) / 60000))

  const qr = patients.filter(p => p.source === 'QR').length
  const selfCheckIn = patients.length ? `${Math.round((qr / patients.length) * 100)}%` : '0%'
  const deptCounts: Record<string, number> = {}
  patients.filter(p => p.status !== 'Done').forEach(p => {
    deptCounts[p.department] = (deptCounts[p.department] ?? 0) + 1
  })
  const depts = Object.entries(deptCounts)
    .map(([d, n]) => [d, n] as const)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
  const maxDept = depts[0]?.[1] ?? 1
  const avgWait = patients.length
    ? Math.round(patients.reduce((s, p) => s + wait(p.arrivedAt), 0) / patients.length)
    : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Insights</h1>
        <ExportReport patients={patients} avgWait={avgWait} doctors={doctors.map(d => ({ name: d.name, dept: d.department, available: d.available }))} />
      </div>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-line ring-1 ring-line md:grid-cols-4">
        {[
          ['Patients today', patients.length],
          ['Average wait', `${avgWait} min`],
          ['Self check-in', selfCheckIn],
          ['Doctors free', `${doctors.filter(d => d.available).length} / ${doctors.length}`],
        ].map(([l, n]) => <div key={l} className="bg-white p-4"><dd className="font-display text-3xl font-bold text-ink">{n}</dd><dt className="text-sm">{l}</dt></div>)}
      </dl>
      <PatientsChart />
      <div className="grid gap-5">
        <section className="panel p-5"><h2 className="mb-4 text-lg font-bold">Busiest departments</h2>
          {depts.length ? <div className="space-y-3">{depts.map(([d, n]) => <div key={d}><div className="mb-1 flex justify-between text-sm"><span>{d}</span><b className="text-ink">{n}</b></div><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand" style={{ width: `${(n / maxDept) * 100}%` }} /></div></div>)}</div>
            : <p className="hint">No department activity in the current queue.</p>}</section>
      </div>
      <section className="panel p-5"><h2 className="mb-3 text-lg font-bold">Doctors on duty</h2>
        <ul className="divide-y divide-line">{doctors.map(d => <li key={d.id} className="flex items-center justify-between py-3"><span><b className="text-ink">{d.name}</b> <span className="text-sm">· {d.department}</span>{d.workload > 0 && <span className="ml-2 text-xs text-slate-500">{d.workload} active</span>}</span>
          <button role="switch" aria-checked={d.available} onClick={() => { void setDoctorAvailability(d.id, !d.available) }} className={`min-h-[36px] rounded-full px-4 text-sm font-semibold ${d.available ? 'bg-p4/15 text-p4' : 'bg-slate-100 text-slate-500'}`}>{d.available ? 'Available' : 'Busy'}</button></li>)}
          {!doctors.length && <li className="py-4 text-sm text-slate-500">No doctors loaded yet.</li>}</ul></section>
    </div>
  )
}
