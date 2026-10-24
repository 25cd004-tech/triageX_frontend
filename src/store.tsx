import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'
import { SEED, order, type Patient, type Status } from './data'

interface Toast { id: number; msg: string }
interface Ctx {
  patients: Patient[]; add: (p: Patient) => void; setStatus: (id: string, s: Status) => void
  callNext: () => Patient | undefined; toasts: Toast[]; toast: (m: string) => void; now: number
}
const C = createContext<Ctx>(null!)
export const usePatients = () => useContext(C)

export function PatientsProvider({ children }: { children: ReactNode }) {
  const [patients, setPatients] = useState<Patient[]>(SEED)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t) }, [])
  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, msg }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500)
  }, [])
  const add = (p: Patient) => setPatients(l => [...l, p])
  const setStatus = (id: string, s: Status) => setPatients(l => l.map(p => (p.id === id ? { ...p, status: s } : p)))
  const callNext = () => {
    const next = patients.filter(p => p.status === 'Waiting').sort(order)[0]
    if (next) { setStatus(next.id, 'In consultation'); toast(`${next.name} called to ${next.department}`) } else toast('No patients waiting')
    return next
  }
  return <C.Provider value={{ patients, add, setStatus, callNext, toasts, toast, now }}>{children}</C.Provider>
}
