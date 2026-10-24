export type Priority = 'P1' | 'P2' | 'P3' | 'P4'
export type Status = 'Waiting' | 'In consultation' | 'Done'

export interface Vitals { temp?: number; hr?: number; sys?: number; dia?: number; spo2?: number }
export interface Patient {
  id: string; name: string; age: number; gender: string; phone: string
  symptoms: string; vitals: Vitals; priority: Priority; department: string
  redFlags: string[]; summary: string; status: Status; arrivedAt: number; source: 'QR' | 'Reception'
}

export const PRIORITY_META: Record<Priority, { label: string; bg: string; text: string; soft: string; rail: string; target: string; mins: number; hint: string }> = {
  P1: { label: 'Immediate', bg: 'bg-p1', text: 'text-p1', soft: 'bg-p1/10', rail: 'border-p1', target: 'See now', mins: 5, hint: 'Life-threatening signs' },
  P2: { label: 'Very urgent', bg: 'bg-p2', text: 'text-p2', soft: 'bg-p2/10', rail: 'border-p2', target: 'Within 15 min', mins: 15, hint: 'High risk, serious symptoms' },
  P3: { label: 'Timely', bg: 'bg-p3', text: 'text-p3', soft: 'bg-p3/10', rail: 'border-p3', target: 'Within 60 min', mins: 60, hint: 'Stable, needs care today' },
  P4: { label: 'Standard', bg: 'bg-p4', text: 'text-p4', soft: 'bg-p4/10', rail: 'border-p4', target: 'Within 120 min', mins: 120, hint: 'Minor, can wait' },
}

export const RED_FLAGS = ['chest pain', 'breathing', 'breathless', 'unconscious', 'faint', 'weakness', 'seizure', 'bleeding', 'slurred']
export const SYMPTOM_CHIPS = ['Fever', 'Cough', 'Headache', 'Chest pain', 'Difficulty breathing', 'Stomach pain', 'Vomiting', 'Dizziness', 'Sudden weakness', 'Injury']

// Mock of the backend risk engine. Replace by calling POST /api/risk-assessment (see api.ts).
export function localAssess(symptoms: string, v: Vitals, age: number) {
  const text = symptoms.toLowerCase()
  const redFlags = RED_FLAGS.filter(f => text.includes(f))
  if (v.spo2 && v.spo2 < 92) redFlags.push('Low oxygen saturation')
  if (v.sys && (v.sys > 180 || v.sys < 90)) redFlags.push('Abnormal blood pressure')
  let score = redFlags.length * 4
  if (v.temp && v.temp >= 39) score += 2
  if (v.hr && (v.hr > 120 || v.hr < 50)) score += 2
  if (age >= 65 || age <= 5) score += 1
  if (text.length > 0) score += 1
  const priority: Priority = redFlags.length ? 'P1' : score >= 4 ? 'P2' : score >= 2 ? 'P3' : 'P4'
  const department = /chest|heart/.test(text) ? 'Cardiology' : /breath|cough/.test(text) ? 'Pulmonology'
    : /weak|slurred|seizure|head/.test(text) ? 'Neurology' : /stomach|vomit/.test(text) ? 'Gastroenterology'
    : /injury|bleed/.test(text) ? 'Emergency' : 'General Medicine'
  return { priority, department, redFlags, summary: 'AI-assisted urgency estimate — not a diagnosis. Doctor makes the final clinical decision.' }
}

const now = Date.now()
const mk = (i: number, name: string, age: number, gender: string, symptoms: string, p: Priority, dept: string, mins: number, src: 'QR' | 'Reception', flags: string[] = []): Patient => ({
  id: `TX-${1000 + i}`, name, age, gender, phone: '98400 0' + (1000 + i), symptoms,
  vitals: { temp: 37 + (i % 4) * 0.6, hr: 72 + i * 6, sys: 120 + i * 4, dia: 80, spo2: p === 'P1' ? 89 : 97 },
  priority: p, department: dept, redFlags: flags, status: 'Waiting', arrivedAt: now - mins * 60000, source: src,
  summary: 'AI-assisted urgency estimate — not a diagnosis.'
})
export const SEED: Patient[] = [
  mk(1, 'Ravi Kumar', 58, 'Male', 'Chest pain and difficulty breathing', 'P1', 'Cardiology', 4, 'Reception', ['chest pain', 'breathing']),
  mk(2, 'Meena Devi', 72, 'Female', 'Dizziness and sudden weakness in left arm', 'P1', 'Neurology', 9, 'Reception', ['weakness']),
  mk(3, 'Arun S', 34, 'Male', 'High fever for 3 days with headache', 'P2', 'General Medicine', 22, 'QR'),
  mk(4, 'Priya N', 27, 'Female', 'Stomach pain and vomiting', 'P3', 'Gastroenterology', 35, 'QR'),
  mk(5, 'Karthik R', 19, 'Male', 'Mild cough and sore throat', 'P4', 'General Medicine', 48, 'QR'),
]
export const DOCTORS = [
  { name: 'Dr. Lakshmi Narayanan', dept: 'Cardiology', available: true },
  { name: 'Dr. Suresh Babu', dept: 'General Medicine', available: true },
  { name: 'Dr. Anitha Raj', dept: 'Neurology', available: false },
  { name: 'Dr. Imran Khan', dept: 'Gastroenterology', available: true },
]
export const order = (a: Patient, b: Patient) =>
  a.priority.localeCompare(b.priority) || a.arrivedAt - b.arrivedAt
export const waitMins = (p: Patient) => Math.max(0, Math.round((Date.now() - p.arrivedAt) / 60000))

export function vitalFlag(k: keyof Vitals, v?: number) {
  if (v === undefined) return false
  return k === 'temp' ? v >= 38.5 : k === 'hr' ? v > 110 || v < 50 : k === 'sys' ? v > 160 || v < 90 : k === 'spo2' ? v < 94 : false
}
