export type Priority = 'P1' | 'P2' | 'P3' | 'P4'
export type Status = 'Waiting' | 'In consultation' | 'Done'

export interface Vitals { temp?: number; hr?: number; sys?: number; dia?: number; spo2?: number }
export interface Patient {
  id: string; name: string; age: number; gender: string; phone: string
  symptoms: string; vitals: Vitals; priority: Priority; department: string
  redFlags: string[]; summary: string; status: Status; arrivedAt: number; source: 'QR' | 'Reception'
}

// ─── Pregnancy & Antenatal / Postpartum Follow-up types ─────────────────────────
export type FollowUpType = 'Antenatal' | 'Postpartum'

export interface FollowUpVisit {
  id: string
  patientId: string
  patientName: string
  pregnancyId: string
  type: FollowUpType
  visitNumber: number
  visitDate: string        // YYYY-MM-DD
  // Antenatal specific
  gestationalAgeWeeks?: number
  gestationalAgeDays?: number
  trimester?: 'First' | 'Second' | 'Third'
  // Postpartum specific
  deliveryDate?: string
  postpartumPeriod?: string // e.g. "Day 7", "Week 2", "Week 6"
  maternalObservations?: string // Lochia, involution, wound healing, lactation
  // Vitals & Observations
  bp: string               // e.g. "120/80"
  weight: number           // kg
  hemoglobin?: number       // g/dL
  symptoms?: string
  clinicalObservations?: string
  labResults?: string
  ultrasoundInfo?: string
  doctorNotes: string
  doctorAssessment: string
  recommendations: string
  nextAppointmentDate: string
  treatingGynecologist: string
}

// Backwards compatibility alias
export type AntenatalVisit = FollowUpVisit

export interface PregnancyRecord {
  id?: string              // e.g. "PR-1006"
  patientId: string
  status: 'Pregnant' | 'Postpartum' | 'Not pregnant' | 'Completed'
  deliveryDate?: string
  lmp: string              // Last Menstrual Period — ISO date string
  bloodGroup: string       // e.g. "O+"
  gravida: number          // total pregnancies including current
  para: number             // deliveries past 20 weeks
  abortions: number
  livingChildren: number
  previousComplications: string
  previousCSections: boolean
  highRisk: boolean
  notes: string
  antenatalVisits: FollowUpVisit[]
}

/** Returns gestational age calculated from LMP. */
export function gestationalAge(lmpIso: string): { weeks: number; days: number; trimester: 1 | 2 | 3; edd: Date } {
  const lmp = new Date(lmpIso)
  const diff = Date.now() - lmp.getTime()
  const totalDays = Math.max(0, Math.floor(diff / 86400000))
  const weeks = Math.floor(totalDays / 7)
  const days = totalDays % 7
  const trimester: 1 | 2 | 3 = weeks < 14 ? 1 : weeks < 28 ? 2 : 3
  const edd = new Date(lmp.getTime() + 280 * 86400000) // Naegele's rule: LMP + 280 days
  return { weeks, days, trimester, edd }
}

export const PRIORITY_META: Record<Priority, { label: string; bg: string; text: string; soft: string; rail: string; target: string; mins: number; hint: string }> = {
  P1: { label: 'Immediate', bg: 'bg-p1', text: 'text-p1', soft: 'bg-p1/10', rail: 'border-p1', target: 'See now', mins: 5, hint: 'Life-threatening signs' },
  P2: { label: 'Very urgent', bg: 'bg-p2', text: 'text-p2', soft: 'bg-p2/10', rail: 'border-p2', target: 'Within 15 min', mins: 15, hint: 'High risk, serious symptoms' },
  P3: { label: 'Timely', bg: 'bg-p3', text: 'text-p3', soft: 'bg-p3/10', rail: 'border-p3', target: 'Within 60 min', mins: 60, hint: 'Stable, needs care today' },
  P4: { label: 'Standard', bg: 'bg-p4', text: 'text-p4', soft: 'bg-p4/10', rail: 'border-p4', target: 'Within 120 min', mins: 120, hint: 'Minor, can wait' },
}

export const RED_FLAGS = ['chest pain', 'breathing', 'breathless', 'unconscious', 'faint', 'weakness', 'seizure', 'bleeding', 'slurred']
export const SYMPTOM_CHIPS = ['Fever', 'Cough', 'Headache', 'Chest pain', 'Difficulty breathing', 'Stomach pain', 'Vomiting', 'Dizziness', 'Sudden weakness', 'Injury']

/** Centralised department list — single source of truth used across the entire app. */
export const DEPARTMENTS = [
  'Cardiology',
  'Pulmonology',
  'Neurology',
  'Gastroenterology',
  'Emergency',
  'General Medicine',
  'Gynecology & Obstetrics',
  'Orthopedics',
  'Pediatrics',
] as const
export type Department = typeof DEPARTMENTS[number]

// Local frontend urgency and department assessment.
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
  const department: Department =
    /chest|heart/.test(text) ? 'Cardiology'
    : /breath|cough/.test(text) ? 'Pulmonology'
    : /weak|slurred|seizure|head/.test(text) ? 'Neurology'
    : /stomach|vomit/.test(text) ? 'Gastroenterology'
    : /injury|bleed|bone|fracture|joint|sprain/.test(text) ? 'Orthopedics'
    : /pregnan|obstet|gynec|period|menstrual|labour|labor|maternal/.test(text) ? 'Gynecology & Obstetrics'
    : /child|infant|baby|newborn|pediatr/.test(text) || age <= 12 ? 'Pediatrics'
    : /injury|bleed/.test(text) ? 'Emergency'
    : 'General Medicine'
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
  mk(6, 'Sunita V', 31, 'Female', 'Pregnancy check-up, mild abdominal pain', 'P3', 'Gynecology & Obstetrics', 15, 'Reception'),
  mk(7, 'Ramesh T', 45, 'Male', 'Severe knee pain and swelling after fall, possible fracture', 'P2', 'Orthopedics', 20, 'QR'),
  mk(8, 'Baby Anjali', 4, 'Female', 'High fever for 2 days with rash, child patient', 'P2', 'Pediatrics', 12, 'Reception'),
]
export const DOCTORS = [
  { name: 'Dr. Lakshmi Narayanan', dept: 'Cardiology', available: true },
  { name: 'Dr. Suresh Babu', dept: 'General Medicine', available: true },
  { name: 'Dr. Anitha Raj', dept: 'Neurology', available: false },
  { name: 'Dr. Imran Khan', dept: 'Gastroenterology', available: true },
  { name: 'Dr. Kavitha Menon', dept: 'Gynecology & Obstetrics', available: true },
  { name: 'Dr. Rajesh Sharma', dept: 'Orthopedics', available: true },
  { name: 'Dr. Deepa Krishnan', dept: 'Pediatrics', available: false },
]
export const order = (a: Patient, b: Patient) =>
  a.priority.localeCompare(b.priority) || a.arrivedAt - b.arrivedAt
export const waitMins = (p: Patient) => Math.max(0, Math.round((Date.now() - p.arrivedAt) / 60000))

/** Seed pregnancy record for the demo OB-GYN patient Sunita V (TX-1006). */
export const SEED_PREGNANCY: PregnancyRecord[] = [
  {
    id: 'PR-1006',
    patientId: 'TX-1006',
    status: 'Pregnant',
    lmp: '2026-04-29',         // ~28 weeks ago from Nov 2026
    bloodGroup: 'B+',
    gravida: 2, para: 1, abortions: 0, livingChildren: 1,
    previousComplications: 'Gestational hypertension in first pregnancy',
    previousCSections: false,
    highRisk: true,
    notes: 'Referred for antenatal check-up. History of gestational hypertension in prior pregnancy. Reports mild pelvic discomfort.',
    antenatalVisits: [
      {
        id: 'av-001',
        patientId: 'TX-1006',
        patientName: 'Sunita V',
        pregnancyId: 'PR-1006',
        type: 'Antenatal',
        visitNumber: 1,
        visitDate: '2026-05-20',
        gestationalAgeWeeks: 3,
        gestationalAgeDays: 0,
        trimester: 'First',
        bp: '118/76',
        weight: 61.5,
        hemoglobin: 11.8,
        symptoms: 'Mild early morning nausea, breast tenderness',
        clinicalObservations: 'Uterus consistent with early dates. Cervix closed and firm. No bleeding.',
        labResults: 'Urine hCG positive. Blood Group B+ve. Fasting glucose 88 mg/dL. TSH 2.1 mIU/L.',
        ultrasoundInfo: 'Early transvaginal scan: Single intrauterine gestational sac with early yolk sac.',
        doctorNotes: 'Confirmed viable early intrauterine pregnancy. Advised rest, adequate fluids, and prescribed prenatal folic acid 5mg daily.',
        doctorAssessment: '3 weeks early intrauterine pregnancy; normal initial parameters.',
        recommendations: 'Start Tab Folic acid 5mg OD, avoid strenuous activity, report any spotting immediately.',
        nextAppointmentDate: '2026-07-15',
        treatingGynecologist: 'Dr. Kavitha Menon, MD, DGO',
      },
      {
        id: 'av-002',
        patientId: 'TX-1006',
        patientName: 'Sunita V',
        pregnancyId: 'PR-1006',
        type: 'Antenatal',
        visitNumber: 2,
        visitDate: '2026-07-15',
        gestationalAgeWeeks: 11,
        gestationalAgeDays: 0,
        trimester: 'First',
        bp: '122/80',
        weight: 63.0,
        hemoglobin: 11.5,
        symptoms: 'Nausea resolved, reports occasional fatigue',
        clinicalObservations: 'Uterine size 12 weeks. Heart sounds audible on Doppler (FHR 158 bpm regular).',
        labResults: 'First trimester dual marker screen: Low risk for aneuploidies. Urine routine normal.',
        ultrasoundInfo: 'NT / Nuchal Translucency Scan: CRL 48 mm, NT 1.2 mm (normal), nasal bone visualized.',
        doctorNotes: 'Screening ultrasound and biochemical markers normal. Counselled on nutritional diet.',
        doctorAssessment: '11 weeks gestation; reassuring NT scan; low chromosomal risk.',
        recommendations: 'Continue Folic Acid. Initiate Tab Calcium and Iron from week 14 onwards.',
        nextAppointmentDate: '2026-09-10',
        treatingGynecologist: 'Dr. Kavitha Menon, MD, DGO',
      },
      {
        id: 'av-003',
        patientId: 'TX-1006',
        patientName: 'Sunita V',
        pregnancyId: 'PR-1006',
        type: 'Antenatal',
        visitNumber: 3,
        visitDate: '2026-09-10',
        gestationalAgeWeeks: 19,
        gestationalAgeDays: 1,
        trimester: 'Second',
        bp: '126/82',
        weight: 65.8,
        hemoglobin: 10.9,
        symptoms: 'Active fetal quickening felt. Mild lower backache.',
        clinicalObservations: 'Symphysis-fundal height 19 cm. Fetal heart rate 146 bpm. No peripheral edema.',
        labResults: 'Complete Blood Count: Hb 10.9 g/dL (mild physiological anaemia). Platelets 220,000/mcL. Urine albumin Nil.',
        ultrasoundInfo: 'Level II Target/Anomaly Scan: Single active fetus in cephalic presentation. Normal fetal anatomy survey. Placenta posterior high. Liquor AFI 14 cm.',
        doctorNotes: 'Anomaly scan entirely reassuring. Advised increased dietary iron intake along with oral supplements.',
        doctorAssessment: '19 weeks + 1 day; normal anomaly scan; mild physiological anaemia.',
        recommendations: 'Tab Ferrous Ascorbate 100mg OD, Tab Calcium 500mg BD. Tdap immunization given.',
        nextAppointmentDate: '2026-10-22',
        treatingGynecologist: 'Dr. Kavitha Menon, MD, DGO',
      },
      {
        id: 'av-004',
        patientId: 'TX-1006',
        patientName: 'Sunita V',
        pregnancyId: 'PR-1006',
        type: 'Antenatal',
        visitNumber: 4,
        visitDate: '2026-10-22',
        gestationalAgeWeeks: 25,
        gestationalAgeDays: 1,
        trimester: 'Second',
        bp: '130/84',
        weight: 67.4,
        hemoglobin: 10.6,
        symptoms: 'Mild evening pedal edema noted. No headache, epigastric pain or visual disturbances.',
        clinicalObservations: 'Fundal height 25 cm. Fetal heart rate 142 bpm regular. Trace non-pitting pedal edema present.',
        labResults: 'OGTT 75g: Fasting 82, 1-hr 132, 2-hr 116 mg/dL (Normal). Urine protein: Trace.',
        ultrasoundInfo: 'Growth scan: Fetal biometry corresponds to 25 weeks. Estimated fetal weight 780g. Doppler normal.',
        doctorNotes: 'Blood pressure trending slightly upward (130/84 mmHg) in patient with prior gestational hypertension history. Strict BP monitoring advised. Explained pre-eclampsia danger warning signs.',
        doctorAssessment: '25 weeks + 1 day; high-risk due to past gestational hypertension and borderline BP; fetal growth appropriate.',
        recommendations: 'Monitor BP twice weekly. Low-salt diet. Daily fetal movement count. Report immediate danger signs (headache, blurred vision, sudden edema).',
        nextAppointmentDate: '2026-11-19',
        treatingGynecologist: 'Dr. Kavitha Menon, MD, DGO',
      },
    ],
  },
]

export function vitalFlag(k: keyof Vitals, v?: number) {
  if (v === undefined) return false
  return k === 'temp' ? v >= 38.5 : k === 'hr' ? v > 110 || v < 50 : k === 'sys' ? v > 160 || v < 90 : k === 'spo2' ? v < 94 : false
}
