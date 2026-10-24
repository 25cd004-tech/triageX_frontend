import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Logo } from '../ui'

export default function QrPage() {
  const [url, setUrl] = useState(`${window.location.origin}/intake`); const [img, setImg] = useState('')
  useEffect(() => { QRCode.toDataURL(url, { width: 720, margin: 2, color: { dark: '#0B1F3A' } }).then(setImg).catch(() => setImg('')) }, [url])
  const local = /localhost|127\.0\.0\.1/.test(url)
  return (
    <div className="space-y-6">
      <div className="print:hidden"><h1 className="text-3xl font-bold">Check-in QR code</h1><p className="mt-1">Print this and place it at the entrance and the waiting area. Patients scan it with their phone camera.</p></div>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="panel mx-auto w-full max-w-md space-y-4 p-8 text-center print:shadow-none print:ring-0">
          <div className="flex justify-center"><Logo /></div>
          <h2 className="text-3xl font-extrabold">Scan to check in</h2>
          {img ? <img src={img} alt={`QR code for ${url}`} className="mx-auto w-full max-w-xs" /> : <p className="py-16">Enter a valid link to make the code.</p>}
          <p className="text-sm">No app to install. Takes about 2 minutes. Staff can help if you need it.</p>
        </div>
        <div className="space-y-4 print:hidden">
          <div><label className="label" htmlFor="u">Link the QR code opens</label><input id="u" className="input" value={url} onChange={e => setUrl(e.target.value)} /></div>
          {local && <p role="alert" className="rounded-lg bg-p2/10 p-3 text-sm text-p2">This link uses localhost, which only works on this computer. For phones, use your deployed website link, or your computer's network address like http://192.168.1.5:5173/intake.</p>}
          <div className="flex gap-2"><button className="btn flex-1" onClick={() => window.print()}>Print poster</button><a className="btn-ghost flex-1" href={img} download="triagex-checkin-qr.png">Download PNG</a></div>
        </div>
      </div>
    </div>
  )
}
