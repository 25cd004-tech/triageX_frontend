import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import { usePatients } from '../store'
import { RED_FLAGS, SYMPTOM_CHIPS, PRIORITY_META, DEPARTMENTS, type Patient, type Vitals } from '../data'
import { Disclaimer, Logo } from '../ui'

const steps = ['About you', 'Symptoms', 'Vitals', 'Review']

export default function Intake({ mode }: { mode: 'patient' | 'reception' }) {
  const { add, toast } = usePatients()
  const [step, setStep] = useState(0)
  const [f, setF] = useState({ name: '', age: '', gender: 'Female', phone: '', symptoms: '' })
  const [v, setV] = useState<Vitals>({})
  const [deptOverride, setDeptOverride] = useState('')
  const [done, setDone] = useState<Patient | null>(null)
  const [busy, setBusy] = useState(false); const [tokenQr, setTokenQr] = useState('')
  useEffect(() => { if (done) QRCode.toDataURL(done.id, { width: 360, margin: 1, color: { dark: '#0B1F3A' } }).then(setTokenQr).catch(() => {}) }, [done])
  const set = (k: keyof typeof f, val: string) => setF(s => ({ ...s, [k]: val }))
  const num = (k: keyof Vitals) => (e: React.ChangeEvent<HTMLInputElement>) => setV(s => ({ ...s, [k]: e.target.value ? Number(e.target.value) : undefined }))
  const has = (c: string) => f.symptoms.toLowerCase().includes(c.toLowerCase())
  const chip = (c: string) => set('symptoms', has(c) ? f.symptoms.replace(new RegExp(`,?\\s*${c}`, 'i'), '').replace(/^,\s*/, '') : (f.symptoms ? f.symptoms + ', ' : '') + c)
  const live = RED_FLAGS.filter(r => f.symptoms.toLowerCase().includes(r))

  async function submit() {
    setBusy(true)
    const p = await add({
      name: f.name.trim(),
      age: Number(f.age) || 0,
      gender: f.gender,
      phone: f.phone.trim(),
      symptoms: f.symptoms.trim(),
      vitals: v,
      source: mode === 'patient' ? 'QR' : 'Reception',
    }, { departmentOverride: mode === 'reception' && deptOverride ? deptOverride : undefined })
    setBusy(false)
    if (p) {
      setDone(p)
      toast(`${p.name} checked in · ${p.id}`)
    }
  }
  const canNext = step === 0 ? f.name.trim() && f.age : step === 1 ? f.symptoms.trim() : true

  const content = done ? (
    <div className="panel space-y-5 p-6 text-center">
      <div className={`mx-auto grid h-24 w-24 place-items-center rounded-full font-display text-4xl font-extrabold text-white ${PRIORITY_META[done.priority].bg}`}>{done.priority}</div>
      <div><h2 className="text-2xl font-bold">You are checked in, {done.name.split(' ')[0]}</h2><p className="mt-1">{PRIORITY_META[done.priority].label}. {PRIORITY_META[done.priority].target}.</p></div>
      <div className="grid grid-cols-2 gap-3 text-left">
        <div className="rounded-lg bg-slate-50 p-3"><div className="hint">Your token</div><div className="font-display text-xl font-bold text-ink">{done.id}</div></div>
        <div className="rounded-lg bg-slate-50 p-3"><div className="hint">Go to</div><div className="font-display text-xl font-bold text-ink">{done.department}</div></div>
      </div>
      {done.redFlags.length > 0 && <p className="rounded-lg bg-p1/10 p-3 text-left text-sm font-medium text-p1">Warning signs noted. Please tell a staff member now.</p>}
      {tokenQr && <div><img src={tokenQr} alt={`Token QR ${done.id}`} className="mx-auto h-40 w-40" /><p className="hint mt-1">Show this code to reception if they ask</p></div>}
      <p className="text-sm">Keep this screen open. You will be called by name and token.</p>
      <Link className="btn-ghost w-full" to={mode === 'patient' ? '/' : '/reception'}>{mode === 'patient' ? 'Done' : 'Back to reception'}</Link>
    </div>
  ) : (
    <div className="panel p-5 md:p-6">
      <div className="mb-6"><div className="mb-2 flex justify-between text-sm"><b className="text-ink">{steps[step]}</b><span className="text-slate-500">Step {step + 1} of 4</span></div>
        <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand transition-all" style={{ width: `${(step + 1) * 25}%` }} /></div></div>
      <div className="space-y-5">
        {step === 0 && <>
          <div><label className="label" htmlFor="n">Full name</label><input id="n" className="input" autoComplete="name" value={f.name} onChange={e => set('name', e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="a">Age</label><input id="a" className="input" type="number" inputMode="numeric" value={f.age} onChange={e => set('age', e.target.value)} /></div>
            <div><label className="label" htmlFor="g">Gender</label><select id="g" className="input" value={f.gender} onChange={e => set('gender', e.target.value)}><option>Female</option><option>Male</option><option>Other</option></select></div>
          </div>
          <div><label className="label" htmlFor="p">Phone number <span className="font-normal text-slate-500">(optional)</span></label><input id="p" className="input" type="tel" value={f.phone} onChange={e => set('phone', e.target.value)} /></div>
        </>}
        {step === 1 && <>
          <div><div className="label">Tap what applies</div>
            <div className="flex flex-wrap gap-2">{SYMPTOM_CHIPS.map(c => <button key={c} aria-pressed={has(c)} onClick={() => chip(c)} className={`min-h-[44px] rounded-full px-4 text-sm font-medium ring-1 transition ${has(c) ? 'bg-ink text-white ring-ink' : 'bg-white text-ink ring-line hover:bg-slate-50'}`}>{c}</button>)}</div></div>
          <div><label className="label" htmlFor="s">Describe it in your own words</label><textarea id="s" className="input !py-3 h-28" value={f.symptoms} onChange={e => set('symptoms', e.target.value)} placeholder="What do you feel, and for how long?" /></div>
          {live.length > 0 && <div role="alert" className="rounded-lg border-l-4 border-p1 bg-p1/10 p-3 text-sm text-p1"><b>This may be urgent.</b> Please tell a staff member now. You do not need to finish this form first.</div>}
        </>}
        {step === 2 && <>
          <p className="text-sm">Skip anything you do not know. Reception can measure these for you.</p>
          <div className="grid grid-cols-2 gap-3">
            {([['temp', 'Temperature (°C)'], ['hr', 'Heart rate (bpm)'], ['sys', 'Blood pressure, top number'], ['dia', 'Blood pressure, bottom number']] as const).map(([k, l]) => <div key={k}><label className="label">{l}</label><input className="input" type="number" inputMode="decimal" onChange={num(k)} /></div>)}
            <div className="col-span-2"><label className="label">Oxygen level, SpO₂ (%)</label><input className="input" type="number" inputMode="numeric" onChange={num('spo2')} /></div>
          </div>
          {mode === 'reception' && (
            <div>
              <label className="label" htmlFor="dept-override">Assign department <span className="font-normal text-slate-500">(optional — overrides AI suggestion)</span></label>
              <select id="dept-override" className="input" value={deptOverride} onChange={e => setDeptOverride(e.target.value)}>
                <option value="">— Let AI decide —</option>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          )}
        </>}
        {step === 3 && <dl className="divide-y divide-line text-sm">
          {[['Name', `${f.name}, ${f.age}, ${f.gender}`], ['Symptoms', f.symptoms], ['Vitals', Object.entries(v).map(([k, x]) => `${k} ${x}`).join(' · ') || 'Not provided']].map(([a, b]) => <div key={a} className="flex justify-between gap-4 py-3"><dt className="text-slate-500">{a}</dt><dd className="text-right font-medium text-ink">{b}</dd></div>)}
        </dl>}
        <div className="flex gap-3 pt-1">
          {step > 0 && <button className="btn-ghost" onClick={() => setStep(step - 1)}>Back</button>}
          {step < 3 ? <button className="btn flex-1" disabled={!canNext} onClick={() => setStep(step + 1)}>{step === 2 ? 'Review' : 'Continue'}</button>
            : <button className="btn flex-1" disabled={busy} onClick={submit}>{busy ? 'Checking…' : 'Check in'}</button>}
        </div>
      </div>
    </div>
  )
  return (
    <div className={mode === 'patient' ? 'min-h-screen p-5' : ''}>
      {mode === 'patient' && <div className="mx-auto mb-6 max-w-lg"><Logo /></div>}
      {mode === 'reception' && <h1 className="mx-auto mb-5 max-w-lg text-2xl font-bold">Register a patient</h1>}
      <div className="mx-auto max-w-lg">{content}<div className="mt-4"><Disclaimer /></div></div>
    </div>
  )
}
