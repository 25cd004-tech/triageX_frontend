import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { Logo } from '../ui'
import { usePatients } from '../store'

const roles = [['receptionist', 'Receptionist', '/reception'], ['doctor', 'Doctor', '/doctor'], ['admin', 'Admin', '/admin']] as const

export default function Login() {
  const nav = useNavigate(); const { setRole: saveRole } = usePatients(); const [role, setRole] = useState(0)
  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="hidden bg-ink p-10 md:flex md:flex-col md:justify-between">
        <Logo light /><p className="max-w-sm font-display text-3xl font-bold leading-tight text-white">Every patient in the right place, in the right order.</p>
      </div>
      <form className="mx-auto flex w-full max-w-sm flex-col justify-center gap-5 p-6" onSubmit={e => { e.preventDefault(); saveRole(roles[role][0]); nav(roles[role][2]) }}>
        <div className="md:hidden"><Logo /></div>
        <h1 className="text-3xl font-bold">Sign in</h1>
        <div role="radiogroup" className="grid grid-cols-3 gap-2">
          {roles.map(([, l], i) => <button type="button" key={l} role="radio" aria-checked={role === i} onClick={() => setRole(i)} className={`min-h-[44px] rounded-lg text-sm font-semibold ring-1 ${role === i ? 'bg-ink text-white ring-ink' : 'bg-white text-ink ring-line'}`}>{l}</button>)}
        </div>
        <div><label className="label">Work email</label><input className="input" type="email" placeholder="name@hospital.com" /></div>
        <div><label className="label">Password</label><input className="input" type="password" /></div>
        <button className="btn !min-h-[48px]">Sign in as {roles[role][1].toLowerCase()}</button>
        <p className="hint">Demo mode: any email and password work.</p>
      </form>
    </div>
  )
}
