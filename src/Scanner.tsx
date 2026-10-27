import { useEffect, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'

export default function Scanner({ onScan, onClose }: { onScan: (t: string) => void; onClose: () => void }) {
  const [err, setErr] = useState(''); const [manual, setManual] = useState('')
  useEffect(() => {
    let cancelled = false, done = false, s: Html5Qrcode | null = null
    const t = setTimeout(() => {
      s = new Html5Qrcode('qr-reader')
      s.start({ facingMode: 'environment' }, { fps: 10, qrbox: 240 }, txt => { if (!done) { done = true; onScan(txt) } }, () => {})
        .catch(() => { if (!cancelled) setErr('Camera unavailable. Allow camera access, or type the token below.') })
    }, 50)
    return () => { cancelled = true; clearTimeout(t); if (s) { const x = s; x.stop().then(() => x.clear()).catch(() => {}) } }
  }, [])
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/60 p-4" onClick={onClose}>
      <div className="panel w-full max-w-sm space-y-4 p-5" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Scan patient token</h2><button className="text-2xl leading-none text-slate-400" aria-label="Close" onClick={onClose}>×</button></div>
        <div id="qr-reader" className="overflow-hidden rounded-lg bg-slate-100" />
        {err && <p role="alert" className="rounded-lg bg-p2/10 p-3 text-sm text-p2">{err}</p>}
        <form className="flex gap-2" onSubmit={e => { e.preventDefault(); if (manual.trim()) onScan(manual.trim()) }}>
          <input className="input !min-h-[44px]" placeholder="Or type token, e.g. TX-1003" value={manual} onChange={e => setManual(e.target.value)} />
          <button className="btn">Find</button>
        </form>
      </div>
    </div>
  )
}
