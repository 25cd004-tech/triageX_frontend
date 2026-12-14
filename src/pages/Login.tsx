import { useNavigate, Navigate } from 'react-router-dom'
import { useState } from 'react'
import { Logo } from '../ui'
import { usePatients, homeFor } from '../store'

export default function Login() {
  const nav = useNavigate()
  const { role, loginUser } = usePatients()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (role) return <Navigate to={homeFor(role)} replace />

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const user = await loginUser(username.trim(), password)
      nav(homeFor(user.role), { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="hidden bg-ink p-10 md:flex md:flex-col md:justify-between">
        <Logo light /><p className="max-w-sm font-display text-3xl font-bold leading-tight text-white">Every patient in the right place, in the right order.</p>
      </div>
      <form className="mx-auto flex w-full max-w-sm flex-col justify-center gap-5 p-6" onSubmit={submit}>
        <div className="md:hidden"><Logo /></div>
        <h1 className="text-3xl font-bold">Sign in</h1>
        <div><label className="label" htmlFor="u">Username</label><input id="u" className="input" type="text" autoComplete="username" autoCapitalize="none" value={username} onChange={e => setUsername(e.target.value)} required /></div>
        <div><label className="label" htmlFor="p">Password</label><input id="p" className="input" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required /></div>
        {error && <p role="alert" className="rounded-lg bg-p1/10 p-3 text-sm font-medium text-p1">{error}</p>}
        <button className="btn !min-h-[48px]" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <p className="hint">Staff accounts are managed by the hospital administrator. Patients check in with the QR code — no account needed.</p>
        <p className="hint">Local demo accounts: admin / Admin@123 · receptionist / Reception@123 · doctor1 / Doctor@123</p>
      </form>
    </div>
  )
}
