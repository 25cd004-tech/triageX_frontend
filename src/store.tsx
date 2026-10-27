import { createContext, useContext, useEffect, useRef, useState, useCallback, type ReactNode } from 'react'
import { SEED, order, localAssess, type Patient, type Status } from './data'
import { playAlert, unlockAudio } from './sound'

export type Role = 'receptionist' | 'doctor' | 'admin' | ''
interface Toast { id: number; msg: string }
interface Ctx {
  patients: Patient[]; add: (p: Patient) => void; setStatus: (id: string, s: Status) => void
  callNext: () => Patient | undefined; toasts: Toast[]; toast: (m: string) => void; now: number
  role: Role; setRole: (r: Role) => void
  alerts: Patient[]; dismissAlert: (id: string) => void; callNow: (id: string) => void
  muted: boolean; toggleMute: () => void; audioBlocked: boolean; simulateP1: () => void
}
const C = createContext<Ctx>(null!)
export const usePatients = () => useContext(C)

export function PatientsProvider({ children }: { children: ReactNode }) {
  const [patients, setPatients] = useState<Patient[]>(SEED)
  const [alertIds, setAlertIds] = useState<string[]>([])
  const [toasts, setToasts] = useState<Toast[]>([])
  const [now, setNow] = useState(Date.now())
  const [role, setRoleState] = useState<Role>((sessionStorage.getItem('tx_role') as Role) || '')
  const [muted, setMuted] = useState(localStorage.getItem('tx_mute') === '1')
  const [audioBlocked, setBlocked] = useState(false)
  const chan = useRef<BroadcastChannel | null>(null)

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t) }, [])
  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, msg }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500)
  }, [])

  const addLocal = useCallback((p: Patient) => {
    setPatients(l => (l.some(x => x.id === p.id) ? l : [...l, p]))
    if (p.priority === 'P1') setAlertIds(a => (a.includes(p.id) ? a : [...a, p.id]))
  }, [])
  const statusLocal = useCallback((id: string, s: Status) => {
    setPatients(l => l.map(p => (p.id === id ? { ...p, status: s } : p)))
    if (s !== 'Waiting') setAlertIds(a => a.filter(x => x !== id))
  }, [])

  // Lets two browser tabs (for example patient check-in and doctor) share updates during a demo.
  // With a real backend, replace this with polling or a WebSocket.
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const c = new BroadcastChannel('triagex'); chan.current = c
    c.onmessage = e => { const m = e.data; if (m?.type === 'add') addLocal(m.p); if (m?.type === 'status') statusLocal(m.id, m.s) }
    return () => { c.close(); chan.current = null }
  }, [addLocal, statusLocal])

  const add = (p: Patient) => { addLocal(p); chan.current?.postMessage({ type: 'add', p }) }
  const setStatus = (id: string, s: Status) => { statusLocal(id, s); chan.current?.postMessage({ type: 'status', id, s }) }
  const callNext = () => {
    const next = patients.filter(p => p.status === 'Waiting').sort(order)[0]
    if (next) { setStatus(next.id, 'In consultation'); toast(`${next.name} called to ${next.department}`) } else toast('No patients waiting')
    return next
  }
  const setRole = (r: Role) => { sessionStorage.setItem('tx_role', r); setRoleState(r) }
  const toggleMute = () => setMuted(m => { localStorage.setItem('tx_mute', m ? '0' : '1'); return !m })
  const dismissAlert = (id: string) => setAlertIds(a => a.filter(x => x !== id))
  const callNow = (id: string) => {
    const p = patients.find(x => x.id === id); setStatus(id, 'In consultation')
    if (p) toast(`${p.name} called to ${p.department}`)
  }
  const simulateP1 = () => {
    const r = localAssess('Chest pain and difficulty breathing', { spo2: 89, hr: 128, sys: 88, dia: 60, temp: 37.2 }, 61)
    add({ id: `TX-${Math.floor(1000 + Math.random() * 9000)}`, name: 'Test Patient', age: 61, gender: 'Male', phone: '', symptoms: 'Chest pain and difficulty breathing', vitals: { spo2: 89, hr: 128, sys: 88, dia: 60, temp: 37.2 }, ...r, status: 'Waiting', arrivedAt: Date.now(), source: 'Reception' })
  }

  // Receptionists are not shown P1 doctor alerts. Doctors, admins and not-signed-in demo users are.
  const alerts = role === 'receptionist' ? [] : alertIds.map(id => patients.find(p => p.id === id)).filter((p): p is Patient => !!p && p.status === 'Waiting')

  useEffect(() => {
    const u = () => { unlockAudio(); setBlocked(false) }
    window.addEventListener('pointerdown', u); window.addEventListener('keydown', u)
    return () => { window.removeEventListener('pointerdown', u); window.removeEventListener('keydown', u) }
  }, [])
  const n = alerts.length
  useEffect(() => {
    if (!n || muted) return
    const ring = () => setBlocked(!playAlert())
    ring(); const t = setInterval(ring, 4000)
    return () => clearInterval(t)
  }, [n, muted])

  return <C.Provider value={{ patients, add, setStatus, callNext, toasts, toast, now, role, setRole, alerts, dismissAlert, callNow, muted, toggleMute, audioBlocked, simulateP1 }}>{children}</C.Provider>
}
