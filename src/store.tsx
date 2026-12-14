import { createContext, useContext, useEffect, useRef, useState, useCallback, type ReactNode } from 'react'
import {
  localAssess,
  order,
  type Patient,
  type Status,
  type PregnancyRecord,
  type FollowUpVisit,
} from './data'
import { playAlert, unlockAudio } from './sound'

export type Role = 'receptionist' | 'doctor' | 'admin' | ''

export const homeFor = (role: Role) => (role === 'admin' ? '/admin' : role === 'doctor' ? '/doctor' : '/reception')

export interface SessionUser {
  username: string
  role: Exclude<Role, ''>
}

interface Toast { id: number; msg: string }

export interface DoctorInfo {
  id: number
  name: string
  department: string
  available: boolean
  status: string
  workload: number
}

export type IntakeInput = Pick<Patient, 'name' | 'age' | 'gender' | 'phone' | 'symptoms' | 'vitals' | 'source'>

interface Ctx {
  patients: Patient[]; add: (p: IntakeInput, opts?: { departmentOverride?: string }) => Promise<Patient | null>
  setStatus: (id: string, s: Status) => void
  callNext: () => Patient | undefined; toasts: Toast[]; toast: (m: string) => void; now: number
  role: Role; session: SessionUser | null
  loginUser: (username: string, password: string) => Promise<SessionUser>
  logout: () => void
  alerts: Patient[]; dismissAlert: (id: string) => void; callNow: (id: string) => void
  completeVisit: (id: string, notes: string) => Promise<boolean>
  muted: boolean; toggleMute: () => void; audioBlocked: boolean
  doctors: DoctorInfo[]; setDoctorAvailability: (doctorId: number, available: boolean) => Promise<void>
  // Pregnancy & Follow-up Records
  pregnancyRecords: PregnancyRecord[]
  getPregnancy: (patientId: string) => PregnancyRecord | undefined
  savePregnancy: (rec: PregnancyRecord) => void
  addFollowUpVisit: (patientId: string, visit: FollowUpVisit) => void
  updateFollowUpVisit: (patientId: string, visit: FollowUpVisit) => void
  deleteFollowUpVisit: (patientId: string, visitId: string) => void
  addAntenatalVisit: (patientId: string, visit: FollowUpVisit) => void
}

const C = createContext<Ctx>(null!)
export const usePatients = () => useContext(C)

const ACK_KEY = 'tx_alert_ack'

function resolveDemoRole(username: string): Exclude<Role, ''> {
  const u = username.trim().toLowerCase()
  if (u.includes('doctor')) return 'doctor'
  if (u.includes('reception')) return 'receptionist'
  return 'admin'
}

export function PatientsProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<SessionUser | null>(null)
  const [patients, setPatients] = useState<Patient[]>([])
  const [doctors, setDoctors] = useState<DoctorInfo[]>([])
  const [pregnancyRecords, setPregnancyRecords] = useState<PregnancyRecord[]>([])
  const [ackIds, setAckIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(ACK_KEY)
      return raw ? (JSON.parse(raw) as string[]) : []
    } catch {
      return []
    }
  })
  const [toasts, setToasts] = useState<Toast[]>([])
  const [now, setNow] = useState(Date.now())
  const [muted, setMuted] = useState(localStorage.getItem('tx_mute') === '1')
  const [audioBlocked, setBlocked] = useState(false)
  const patientsRef = useRef<Patient[]>([])
  patientsRef.current = patients
  const seqRef = useRef(1)

  const role: Role = session?.role ?? ''

  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, msg }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500)
  }, [])

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const u = () => { unlockAudio(); setBlocked(false) }
    window.addEventListener('pointerdown', u)
    window.addEventListener('keydown', u)
    return () => {
      window.removeEventListener('pointerdown', u)
      window.removeEventListener('keydown', u)
    }
  }, [])

  const loginUser = async (username: string, _password: string): Promise<SessionUser> => {
    const clean = username.trim()
    if (!clean) throw new Error('Username is required')
    const user: SessionUser = { username: clean, role: resolveDemoRole(clean) }
    setSessionState(user)
    return user
  }

  const logout = () => {
    setSessionState(null)
  }

  const add = useCallback(async (p: IntakeInput, opts?: { departmentOverride?: string }) => {
    const assessed = localAssess(p.symptoms, p.vitals, p.age)
    const nextNum = seqRef.current++
    const created: Patient = {
      id: `TX-${1000 + nextNum}`,
      name: p.name,
      age: p.age,
      gender: p.gender,
      phone: p.phone,
      symptoms: p.symptoms,
      vitals: p.vitals,
      priority: assessed.priority,
      department: opts?.departmentOverride || assessed.department,
      redFlags: assessed.redFlags,
      summary: assessed.summary,
      status: 'Waiting',
      arrivedAt: Date.now(),
      source: p.source,
    }
    setPatients(list => [...list, created])
    return created
  }, [])

  const setStatus = useCallback((id: string, s: Status) => {
    setPatients(list => list.map(p => (p.id === id ? { ...p, status: s } : p)))
    if (s !== 'Waiting') {
      setAckIds(list => {
        const next = list.filter(x => x !== id)
        localStorage.setItem(ACK_KEY, JSON.stringify(next))
        return next
      })
    }
  }, [])

  const completeVisit = useCallback(async (id: string, _notes: string) => {
    setStatus(id, 'Done')
    return true
  }, [setStatus])

  const callNext = useCallback(() => {
    const next = patientsRef.current.filter(p => p.status === 'Waiting').sort(order)[0]
    if (next) {
      setStatus(next.id, 'In consultation')
      toast(`${next.name} called to ${next.department}`)
    } else {
      toast('No patients waiting')
    }
    return next
  }, [setStatus, toast])

  const toggleMute = () => setMuted(m => {
    localStorage.setItem('tx_mute', m ? '0' : '1')
    return !m
  })

  const dismissAlert = (id: string) => {
    setAckIds(list => {
      const next = list.includes(id) ? list : [...list, id]
      localStorage.setItem(ACK_KEY, JSON.stringify(next))
      return next
    })
  }

  const callNow = (id: string) => {
    const p = patientsRef.current.find(x => x.id === id)
    setStatus(id, 'In consultation')
    if (p) toast(`${p.name} called to ${p.department}`)
  }

  const setDoctorAvailability = async (doctorId: number, available: boolean) => {
    setDoctors(list => list.map(d => (d.id === doctorId ? { ...d, available, status: available ? 'available' : 'busy' } : d)))
  }

  // ── Pregnancy & Follow-up helpers (local state, ready for Supabase) ─────────
  const getPregnancy = useCallback((patientId: string) => {
    return pregnancyRecords.find(r => r.patientId === patientId)
  }, [pregnancyRecords])

  const savePregnancy = useCallback((rec: PregnancyRecord) => {
    const withId: PregnancyRecord = rec.id ? rec : { ...rec, id: `PR-${rec.patientId.replace(/[^0-9]/g, '') || Date.now()}` }
    setPregnancyRecords(list => (list.some(r => r.patientId === withId.patientId)
      ? list.map(r => (r.patientId === withId.patientId ? withId : r))
      : [...list, withId]))
  }, [])

  const addFollowUpVisit = useCallback((patientId: string, visit: FollowUpVisit) => {
    const rec = pregnancyRecords.find(r => r.patientId === patientId)
    if (!rec) {
      toast('Create the pregnancy record before adding follow-up visits')
      return
    }
    setPregnancyRecords(list => list.map(r => (r.patientId === patientId
      ? { ...r, antenatalVisits: [...r.antenatalVisits, visit] }
      : r)))
  }, [pregnancyRecords, toast])

  const updateFollowUpVisit = useCallback((patientId: string, visit: FollowUpVisit) => {
    setPregnancyRecords(list => list.map(r => (r.patientId === patientId
      ? { ...r, antenatalVisits: r.antenatalVisits.map(v => (v.id === visit.id ? visit : v)) }
      : r)))
  }, [])

  const deleteFollowUpVisit = useCallback((patientId: string, visitId: string) => {
    setPregnancyRecords(list => list.map(r => (r.patientId === patientId
      ? { ...r, antenatalVisits: r.antenatalVisits.filter(v => v.id !== visitId) }
      : r)))
  }, [])

  const addAntenatalVisit = useCallback((patientId: string, visit: FollowUpVisit) => {
    addFollowUpVisit(patientId, visit)
  }, [addFollowUpVisit])

  // Receptionists are not shown P1 doctor alerts. Doctors and admins are.
  const alerts = role === 'receptionist'
    ? []
    : patients.filter(p => p.priority === 'P1' && p.status === 'Waiting' && !ackIds.includes(p.id))

  const n = alerts.length
  useEffect(() => {
    if (!n || muted) return
    const ring = () => setBlocked(!playAlert())
    ring()
    const t = setInterval(ring, 4000)
    return () => clearInterval(t)
  }, [n, muted])

  return (
    <C.Provider value={{
      patients, add, setStatus, callNext, toasts, toast, now,
      role, session, loginUser, logout,
      alerts, dismissAlert, callNow, completeVisit,
      muted, toggleMute, audioBlocked,
      doctors, setDoctorAvailability,
      pregnancyRecords, getPregnancy, savePregnancy,
      addFollowUpVisit, updateFollowUpVisit, deleteFollowUpVisit, addAntenatalVisit,
    }}>
      {children}
    </C.Provider>
  )
}
