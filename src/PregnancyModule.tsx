import { useState } from 'react'
import { usePatients } from './store'
import { gestationalAge, type Patient, type PregnancyRecord, type FollowUpVisit } from './data'
import {
  exportFollowUpPdf,
  printFollowUpPdf,
  exportCompletePregnancyPdf,
  printCompletePregnancyPdf,
} from './pregnancyPdf'

// ─── Constants & Helpers ──────────────────────────────────────────────────────
const TRIMESTERS = [
  { label: 'First', range: 'Weeks 1–13', start: 1, end: 13, color: 'bg-pink-400' },
  { label: 'Second', range: 'Weeks 14–27', start: 14, end: 27, color: 'bg-purple-400' },
  { label: 'Third', range: 'Weeks 28–40+', start: 28, end: 40, color: 'bg-blue-400' },
]

const fmt = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

const fmtDate = (d: Date) =>
  d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

const uid = () => `av-${Date.now()}-${Math.floor(Math.random() * 1000)}`

const BLOOD_GROUPS = ['A+', 'A−', 'B+', 'B−', 'AB+', 'AB−', 'O+', 'O−', 'unknown','Bombay blood ','not known']

// ─── Pregnancy Timeline ──────────────────────────────────────────────────────
function PregnancyTimeline({ weeks }: { weeks: number }) {
  const pct = Math.min(100, Math.round((weeks / 40) * 100))
  return (
    <div className="space-y-3">
      <div className="flex justify-between text-xs font-semibold text-slate-500">
        <span>Week 1</span><span>Week 20</span><span>Week 40</span>
      </div>
      <div className="relative h-5 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-pink-400 via-purple-400 to-blue-400 transition-all"
          style={{ width: `${pct}%` }}
        />
        <div
          className="absolute top-0 h-full w-0.5 bg-white/80 shadow"
          style={{ left: `${pct}%` }}
        />
      </div>
      <div className="grid grid-cols-3 gap-1">
        {TRIMESTERS.map((t, i) => {
          const active = i === 0 ? weeks <= 13 : i === 1 ? weeks >= 14 && weeks <= 27 : weeks >= 28
          return (
            <div
              key={t.label}
              className={`rounded-lg px-2 py-1.5 text-center text-xs font-semibold transition ${
                active ? 'bg-purple-50 text-purple-700 ring-1 ring-purple-200' : 'text-slate-400'
              }`}
            >
              <div>{t.label} Trimester</div>
              <div className="mt-0.5 font-normal opacity-70">{t.range}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Gestational Age Card ────────────────────────────────────────────────────
function GestationalAgeCard({ lmp }: { lmp: string }) {
  const { weeks, days, trimester, edd } = gestationalAge(lmp)
  const trimesterLabels: Record<1 | 2 | 3, string> = { 1: 'First', 2: 'Second', 3: 'Third' }
  return (
    <div className="rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 p-4 ring-1 ring-purple-100">
      <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-purple-600">
        Current Gestational Age
      </div>
      <div className="font-display text-3xl font-bold text-purple-700">
        {weeks} <span className="text-xl font-normal">weeks</span>
        {days > 0 && <span className="ml-1 text-xl font-normal">+ {days} day{days !== 1 ? 's' : ''}</span>}
      </div>
      <div className="mt-2 flex flex-wrap gap-2.5 text-sm">
        <span className="rounded-full bg-purple-100 px-3 py-0.5 font-semibold text-purple-700">
          {trimesterLabels[trimester]} Trimester
        </span>
        <span className="text-slate-600">
          EDD: <b className="text-ink">{fmtDate(edd)}</b>
        </span>
        <span className="text-slate-500">·</span>
        <span className="text-slate-600 font-medium">{weeks} / 40 weeks</span>
      </div>
      <p className="mt-2 text-[11px] italic text-slate-400">
        Estimated via Naegele's rule from recorded LMP. Requires clinical confirmation.
      </p>
      <div className="mt-3">
        <PregnancyTimeline weeks={weeks} />
      </div>
    </div>
  )
}

// ─── View Visit Details Modal ─────────────────────────────────────────────────
function VisitDetailsModal({
  visit,
  patient,
  pregnancy,
  onClose,
  onEdit,
}: {
  visit: FollowUpVisit
  patient: Patient
  pregnancy: PregnancyRecord
  onClose: () => void
  onEdit: () => void
}) {
  const isAntenatal = visit.type === 'Antenatal'
  const { toast } = usePatients()

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
      onClick={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-line">
        {/* Modal Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-ink px-6 py-4 text-white">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-purple-400/20 px-2.5 py-0.5 text-xs font-semibold text-purple-300">
                {isAntenatal ? `ANC Visit #${visit.visitNumber}` : `Postpartum Visit #${visit.visitNumber}`}
              </span>
              <span className="text-xs text-slate-400">Visit ID: {visit.id}</span>
            </div>
            <h3 className="mt-1 text-lg font-bold">
              Follow-up Record · {patient.name} ({patient.id})
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="space-y-5 p-6">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-line">
              <div className="text-xs text-slate-400">Visit Date</div>
              <div className="font-semibold text-ink">{fmt(visit.visitDate)}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-line">
              <div className="text-xs text-slate-400">
                {isAntenatal ? 'Gestational Age' : 'Postpartum Period'}
              </div>
              <div className="font-semibold text-ink">
                {isAntenatal
                  ? `${visit.gestationalAgeWeeks ?? '—'}w ${visit.gestationalAgeDays ? `+ ${visit.gestationalAgeDays}d` : ''}`
                  : (visit.postpartumPeriod || 'Post-delivery')}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-line">
              <div className="text-xs text-slate-400">Blood Pressure</div>
              <div className="font-semibold text-ink">{visit.bp || '—'}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-line">
              <div className="text-xs text-slate-400">Weight & Hb</div>
              <div className="font-semibold text-ink">
                {visit.weight} kg · {visit.hemoglobin ? `${visit.hemoglobin} g/dL` : '—'}
              </div>
            </div>
          </div>

          {/* Clinical Findings */}
          <div className="space-y-3 rounded-xl bg-slate-50/70 p-4 ring-1 ring-line text-sm">
            <h4 className="font-bold text-slate-800">Clinical Observations & Findings</h4>

            {visit.symptoms && (
              <div>
                <span className="font-semibold text-slate-600">Reported Symptoms: </span>
                <span className="text-slate-800">{visit.symptoms}</span>
              </div>
            )}

            {(visit.clinicalObservations || visit.maternalObservations) && (
              <div>
                <span className="font-semibold text-slate-600">
                  {isAntenatal ? 'Clinical Exam / Observations: ' : 'Maternal Observations: '}
                </span>
                <span className="text-slate-800">{visit.clinicalObservations || visit.maternalObservations}</span>
              </div>
            )}

            {visit.labResults && (
              <div>
                <span className="font-semibold text-slate-600">Laboratory Results: </span>
                <span className="text-slate-800">{visit.labResults}</span>
              </div>
            )}

            {visit.ultrasoundInfo && (
              <div>
                <span className="font-semibold text-slate-600">Ultrasound & Imaging: </span>
                <span className="text-slate-800">{visit.ultrasoundInfo}</span>
              </div>
            )}
          </div>

          {/* Assessment & Plan */}
          <div className="space-y-3 rounded-xl bg-purple-50/50 p-4 ring-1 ring-purple-100 text-sm">
            <h4 className="font-bold text-purple-900">Doctor's Assessment & Clinical Plan</h4>

            {visit.doctorAssessment && (
              <div>
                <span className="font-semibold text-purple-700">Clinical Assessment: </span>
                <span className="text-slate-800">{visit.doctorAssessment}</span>
              </div>
            )}

            {visit.doctorNotes && (
              <div>
                <span className="font-semibold text-purple-700">Doctor's Clinical Notes: </span>
                <span className="text-slate-800">{visit.doctorNotes}</span>
              </div>
            )}

            {visit.recommendations && (
              <div>
                <span className="font-semibold text-purple-700">Recommendations & Follow-up: </span>
                <span className="text-slate-800">{visit.recommendations}</span>
              </div>
            )}

            <div className="pt-2 border-t border-purple-200/60 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs text-slate-500">Treating Gynecologist: </span>
                <span className="font-semibold text-slate-800">
                  {visit.treatingGynecologist || 'Dr. Kavitha Menon, MD, DGO'}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500">Next Appointment: </span>
                <span className="font-bold text-purple-700">{fmt(visit.nextAppointmentDate)}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
            <button
              onClick={() => {
                onClose()
                onEdit()
              }}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              ✎ Edit Record
            </button>
            <button
              onClick={() => {
                printFollowUpPdf(patient, pregnancy, visit)
                toast('Opening print dialog…')
              }}
              className="flex items-center gap-1.5 rounded-lg border border-purple-300 bg-purple-50 px-3.5 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-100 transition"
            >
              ⎙ Print Follow-up
            </button>
            <button
              onClick={() => {
                exportFollowUpPdf(patient, pregnancy, visit)
                toast(`Exported visit #${visit.visitNumber} PDF`)
              }}
              className="flex items-center gap-1.5 rounded-lg bg-purple-700 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-purple-800 transition"
            >
              ⇓ Export Individual PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Add / Edit Follow-up Visit Modal ─────────────────────────────────────────
function FollowUpFormModal({
  patient,
  pregnancy,
  initialVisit,
  onClose,
}: {
  patient: Patient
  pregnancy: PregnancyRecord
  initialVisit?: FollowUpVisit
  onClose: () => void
}) {
  const { addFollowUpVisit, updateFollowUpVisit, toast } = usePatients()
  const isEditing = Boolean(initialVisit)

  // Calculate default visit number
  const nextVisitNum =
    initialVisit?.visitNumber ??
    (pregnancy.antenatalVisits.length > 0
      ? Math.max(...pregnancy.antenatalVisits.map(v => v.visitNumber)) + 1
      : 1)

  // Form State
  const [type, setType] = useState<'Antenatal' | 'Postpartum'>(initialVisit?.type ?? 'Antenatal')
  const [visitDate, setVisitDate] = useState(
    initialVisit?.visitDate || new Date().toISOString().split('T')[0]
  )
  const [visitNumber, setVisitNumber] = useState(nextVisitNum)
  const [gaWeeks, setGaWeeks] = useState(initialVisit?.gestationalAgeWeeks?.toString() || '28')
  const [gaDays, setGaDays] = useState(initialVisit?.gestationalAgeDays?.toString() || '0')
  const [deliveryDate, setDeliveryDate] = useState(initialVisit?.deliveryDate || '')
  const [postpartumPeriod, setPostpartumPeriod] = useState(initialVisit?.postpartumPeriod || '')
  const [bp, setBp] = useState(initialVisit?.bp || '120/80')
  const [weight, setWeight] = useState(initialVisit?.weight?.toString() || '65')
  const [hemoglobin, setHemoglobin] = useState(initialVisit?.hemoglobin?.toString() || '11.0')
  const [symptoms, setSymptoms] = useState(initialVisit?.symptoms || '')
  const [clinicalObs, setClinicalObs] = useState(
    initialVisit?.clinicalObservations || initialVisit?.maternalObservations || ''
  )
  const [labResults, setLabResults] = useState(initialVisit?.labResults || '')
  const [ultrasoundInfo, setUltrasoundInfo] = useState(initialVisit?.ultrasoundInfo || '')
  const [doctorAssessment, setDoctorAssessment] = useState(initialVisit?.doctorAssessment || '')
  const [doctorNotes, setDoctorNotes] = useState(initialVisit?.doctorNotes || '')
  const [recommendations, setRecommendations] = useState(initialVisit?.recommendations || '')
  const [nextAppointmentDate, setNextAppointmentDate] = useState(initialVisit?.nextAppointmentDate || '')
  const [treatingGynecologist, setTreatingGynecologist] = useState(
    initialVisit?.treatingGynecologist || 'Dr. Kavitha Menon, MD, DGO'
  )

  const handleSave = () => {
    if (!visitDate) {
      toast('Please provide a valid visit date')
      return
    }

    const calculatedTrimester: 'First' | 'Second' | 'Third' =
      Number(gaWeeks) < 14 ? 'First' : Number(gaWeeks) < 28 ? 'Second' : 'Third'

    const visitPayload: FollowUpVisit = {
      id: initialVisit?.id || uid(),
      patientId: patient.id,
      patientName: patient.name,
      pregnancyId: pregnancy.id || `PR-${patient.id.replace(/[^0-9]/g, '')}`,
      type,
      visitNumber: Number(visitNumber) || nextVisitNum,
      visitDate,
      gestationalAgeWeeks: type === 'Antenatal' ? Number(gaWeeks) || 0 : undefined,
      gestationalAgeDays: type === 'Antenatal' ? Number(gaDays) || 0 : undefined,
      trimester: type === 'Antenatal' ? calculatedTrimester : undefined,
      deliveryDate: type === 'Postpartum' ? deliveryDate : undefined,
      postpartumPeriod: type === 'Postpartum' ? postpartumPeriod : undefined,
      maternalObservations: type === 'Postpartum' ? clinicalObs : undefined,
      bp: bp.trim() || '120/80',
      weight: Number(weight) || 0,
      hemoglobin: hemoglobin ? Number(hemoglobin) : undefined,
      symptoms,
      clinicalObservations: type === 'Antenatal' ? clinicalObs : undefined,
      labResults,
      ultrasoundInfo,
      doctorAssessment,
      doctorNotes,
      recommendations,
      nextAppointmentDate,
      treatingGynecologist,
    }

    if (isEditing) {
      updateFollowUpVisit(patient.id, visitPayload)
      toast(`Updated follow-up visit #${visitPayload.visitNumber}`)
    } else {
      addFollowUpVisit(patient.id, visitPayload)
      toast(`Recorded new follow-up visit #${visitPayload.visitNumber}`)
    }

    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
      onClick={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-line">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-ink px-6 py-4 text-white">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-purple-300">
              Gynecology & Obstetrics Follow-up
            </div>
            <h3 className="text-lg font-bold">
              {isEditing ? `Edit Follow-up Visit #${visitNumber}` : 'Record Individual Follow-up Visit'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <div className="space-y-4 p-6">
          {/* Type & Visit Number Selector */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Visit Type</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setType('Antenatal')}
                  className={`rounded-lg py-2 text-xs font-bold transition ring-1 ${
                    type === 'Antenatal'
                      ? 'bg-purple-600 text-white ring-purple-600'
                      : 'bg-white text-slate-700 ring-line hover:bg-slate-50'
                  }`}
                >
                  Antenatal (ANC)
                </button>
                <button
                  type="button"
                  onClick={() => setType('Postpartum')}
                  className={`rounded-lg py-2 text-xs font-bold transition ring-1 ${
                    type === 'Postpartum'
                      ? 'bg-purple-600 text-white ring-purple-600'
                      : 'bg-white text-slate-700 ring-line hover:bg-slate-50'
                  }`}
                >
                  Postpartum (PNC)
                </button>
              </div>
            </div>
            <div>
              <label className="label">Follow-up Visit Number</label>
              <input
                className="input"
                type="number"
                min="1"
                value={visitNumber}
                onChange={e => setVisitNumber(Number(e.target.value))}
              />
            </div>
          </div>

          {/* Date & Gestational Age / Postpartum */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label className="label">Visit Date</label>
              <input
                className="input"
                type="date"
                value={visitDate}
                onChange={e => setVisitDate(e.target.value)}
              />
            </div>

            {type === 'Antenatal' ? (
              <>
                <div>
                  <label className="label">Gestational Age (Weeks)</label>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    max="43"
                    placeholder="e.g. 28"
                    value={gaWeeks}
                    onChange={e => setGaWeeks(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Additional Days</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    max="6"
                    placeholder="e.g. 3"
                    value={gaDays}
                    onChange={e => setGaDays(e.target.value)}
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="label">Delivery Date</label>
                  <input
                    className="input"
                    type="date"
                    value={deliveryDate}
                    onChange={e => setDeliveryDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Postpartum Period</label>
                  <input
                    className="input"
                    placeholder="e.g. Day 7 / Week 2"
                    value={postpartumPeriod}
                    onChange={e => setPostpartumPeriod(e.target.value)}
                  />
                </div>
              </>
            )}
          </div>

          {/* Vitals row */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Blood Pressure (mmHg)</label>
              <input
                className="input"
                placeholder="e.g. 120/80"
                value={bp}
                onChange={e => setBp(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Weight (kg)</label>
              <input
                className="input"
                type="number"
                step="0.1"
                placeholder="e.g. 66.5"
                value={weight}
                onChange={e => setWeight(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Hemoglobin (g/dL)</label>
              <input
                className="input"
                type="number"
                step="0.1"
                placeholder="e.g. 11.2"
                value={hemoglobin}
                onChange={e => setHemoglobin(e.target.value)}
              />
            </div>
          </div>

          {/* Symptoms & Observations */}
          <div>
            <label className="label">Symptoms Recorded</label>
            <input
              className="input"
              placeholder="e.g. Mild headache, pedal edema, fetal movement perceived"
              value={symptoms}
              onChange={e => setSymptoms(e.target.value)}
            />
          </div>

          <div>
            <label className="label">
              {type === 'Antenatal'
                ? 'Clinical Observations (Fundal height, FHR, presentation)'
                : 'Maternal Observations (Lochia, uterine involution, perineal/wound healing)'}
            </label>
            <textarea
              className="input !py-2 h-16"
              placeholder="Recorded physical exam observations…"
              value={clinicalObs}
              onChange={e => setClinicalObs(e.target.value)}
            />
          </div>

          {/* Labs & Scans */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Laboratory Results (if any)</label>
              <textarea
                className="input !py-2 h-16"
                placeholder="e.g. Urine albumin nil, sugar nil, OGTT normal"
                value={labResults}
                onChange={e => setLabResults(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Ultrasound / Imaging (if any)</label>
              <textarea
                className="input !py-2 h-16"
                placeholder="e.g. Target scan normal, single active fetus, cephalic"
                value={ultrasoundInfo}
                onChange={e => setUltrasoundInfo(e.target.value)}
              />
            </div>
          </div>

          {/* Doctor Assessment & Plan */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Doctor's Clinical Assessment</label>
              <textarea
                className="input !py-2 h-16"
                placeholder="e.g. Reassuring fetal growth, mild gestational hypertension"
                value={doctorAssessment}
                onChange={e => setDoctorAssessment(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Doctor's Clinical Notes</label>
              <textarea
                className="input !py-2 h-16"
                placeholder="Internal notes, counselled patient on diet & danger signs"
                value={doctorNotes}
                onChange={e => setDoctorNotes(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="label">Follow-up Recommendations & Prescriptions</label>
            <input
              className="input"
              placeholder="e.g. Continue IFA & Calcium; monitor BP bi-weekly; DFKC tracking"
              value={recommendations}
              onChange={e => setRecommendations(e.target.value)}
            />
          </div>

          {/* Doctor & Next Appt */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Next Appointment Date</label>
              <input
                className="input"
                type="date"
                value={nextAppointmentDate}
                onChange={e => setNextAppointmentDate(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Treating Gynecologist</label>
              <input
                className="input"
                value={treatingGynecologist}
                onChange={e => setTreatingGynecologist(e.target.value)}
              />
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-line">
            <button type="button" onClick={onClose} className="btn-ghost">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="btn !bg-purple-600 hover:!bg-purple-700"
            >
              {isEditing ? 'Save Changes' : 'Record Follow-up Visit'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Antenatal & Postpartum Follow-up History Component ───────────────────────
function FollowUpVisitsList({
  patient,
  pregnancy,
}: {
  patient: Patient
  pregnancy: PregnancyRecord
}) {
  const { toast } = usePatients()
  const [modalMode, setModalMode] = useState<'add' | 'edit' | 'view' | null>(null)
  const [selectedVisit, setSelectedVisit] = useState<FollowUpVisit | null>(null)

  const visits = [...pregnancy.antenatalVisits].sort((a, b) => b.visitNumber - a.visitNumber)

  return (
    <div className="space-y-4">
      {/* Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-ink">Pregnancy Follow-up History</h3>
          <p className="text-xs text-slate-500">
            {pregnancy.antenatalVisits.length} recorded visit
            {pregnancy.antenatalVisits.length === 1 ? '' : 's'} · Stored individually with PDF export
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              exportCompletePregnancyPdf(patient, pregnancy)
              toast('Exported complete pregnancy record (PDF)')
            }}
            className="flex items-center gap-1.5 rounded-lg border border-purple-200 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100 transition"
          >
            ⇓ Complete Record PDF
          </button>
          <button
            onClick={() => {
              printCompletePregnancyPdf(patient, pregnancy)
              toast('Opening print view for complete record…')
            }}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            ⎙ Print Record
          </button>
          <button
            onClick={() => {
              setSelectedVisit(null)
              setModalMode('add')
            }}
            className="flex items-center gap-1.5 rounded-lg bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-purple-700 transition"
          >
            + Add Follow-up Visit
          </button>
        </div>
      </div>

      {/* Empty State */}
      {visits.length === 0 && (
        <div className="rounded-xl bg-slate-50 p-8 text-center ring-1 ring-line">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-purple-100 text-purple-600">
            ✦
          </div>
          <h4 className="font-bold text-ink">No Follow-up Visits Yet</h4>
          <p className="mt-1 text-xs text-slate-500">
            Record antenatal or postpartum visits to track gestational progress and generate printable reports.
          </p>
          <button
            onClick={() => {
              setSelectedVisit(null)
              setModalMode('add')
            }}
            className="mt-4 rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700"
          >
            + Record First Visit
          </button>
        </div>
      )}

      {/* Chronological Visits List */}
      <div className="space-y-3">
        {visits.map(v => {
          const isAntenatal = v.type === 'Antenatal'
          return (
            <div
              key={v.id}
              className="rounded-xl border border-line bg-white p-4 shadow-sm hover:border-purple-200 transition"
            >
              {/* Top Row: Type & Number, Date, Doctor */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      isAntenatal
                        ? 'bg-purple-100 text-purple-700'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {isAntenatal ? `ANC Visit #${v.visitNumber}` : `Postpartum Visit #${v.visitNumber}`}
                  </span>
                  <span className="font-bold text-ink text-sm">{fmt(v.visitDate)}</span>
                  <span className="text-xs text-slate-400">·</span>
                  <span className="text-xs font-medium text-slate-600">
                    {isAntenatal
                      ? `${v.gestationalAgeWeeks ?? '—'}w ${v.gestationalAgeDays ? `+ ${v.gestationalAgeDays}d` : ''} (${v.trimester ?? 'Second'} Trim)`
                      : (v.postpartumPeriod || 'Postpartum care')}
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  Clinician: <b className="text-ink">{v.treatingGynecologist || 'Dr. Kavitha Menon'}</b>
                </div>
              </div>

              {/* Middle Row: Vitals & Key Notes */}
              <div className="grid grid-cols-2 gap-3 py-3 sm:grid-cols-4 text-xs">
                <div>
                  <span className="text-slate-400">Blood Pressure</span>
                  <div className="font-bold text-ink text-sm">{v.bp || '120/80'}</div>
                </div>
                <div>
                  <span className="text-slate-400">Weight</span>
                  <div className="font-bold text-ink text-sm">{v.weight} kg</div>
                </div>
                <div>
                  <span className="text-slate-400">Hemoglobin</span>
                  <div className={`font-bold text-sm ${v.hemoglobin && v.hemoglobin < 11 ? 'text-p1' : 'text-ink'}`}>
                    {v.hemoglobin ? `${v.hemoglobin} g/dL` : '—'}
                  </div>
                </div>
                <div>
                  <span className="text-slate-400">Next Follow-up</span>
                  <div className="font-semibold text-purple-700">{fmt(v.nextAppointmentDate)}</div>
                </div>
              </div>

              {/* Assessment / Symptoms snippet */}
              {(v.doctorAssessment || v.doctorNotes || v.symptoms) && (
                <div className="mb-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">Clinical Summary: </span>
                  {v.doctorAssessment || v.doctorNotes || v.symptoms}
                </div>
              )}

              {/* Bottom Actions Row: View Details, Edit, Export PDF, Print */}
              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-line/60">
                <button
                  onClick={() => {
                    setSelectedVisit(v)
                    setModalMode('view')
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-ink transition"
                >
                  View Details
                </button>
                <button
                  onClick={() => {
                    setSelectedVisit(v)
                    setModalMode('edit')
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-ink transition"
                >
                  Edit Record
                </button>
                <button
                  onClick={() => {
                    printFollowUpPdf(patient, pregnancy, v)
                    toast(`Opening print view for visit #${v.visitNumber}`)
                  }}
                  className="rounded-lg border border-purple-200 bg-purple-50/60 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100 transition"
                >
                  ⎙ Print
                </button>
                <button
                  onClick={() => {
                    exportFollowUpPdf(patient, pregnancy, v)
                    toast(`Downloaded TriageX_${v.type === 'Antenatal' ? 'ANC' : 'Postpartum'}_Followup_${String(v.visitNumber).padStart(2, '0')}.pdf`)
                  }}
                  className="rounded-lg bg-ink px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-ink/80 transition"
                >
                  ⇓ Export PDF
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* View Details Modal */}
      {modalMode === 'view' && selectedVisit && (
        <VisitDetailsModal
          visit={selectedVisit}
          patient={patient}
          pregnancy={pregnancy}
          onClose={() => {
            setModalMode(null)
            setSelectedVisit(null)
          }}
          onEdit={() => setModalMode('edit')}
        />
      )}

      {/* Add / Edit Form Modal */}
      {(modalMode === 'add' || modalMode === 'edit') && (
        <FollowUpFormModal
          patient={patient}
          pregnancy={pregnancy}
          initialVisit={modalMode === 'edit' && selectedVisit ? selectedVisit : undefined}
          onClose={() => {
            setModalMode(null)
            setSelectedVisit(null)
          }}
        />
      )}
    </div>
  )
}

// ─── Pregnancy Details Form ───────────────────────────────────────────────────
function PregnancyDetailsForm({ patientId, existing }: { patientId: string; existing: PregnancyRecord | undefined }) {
  const { savePregnancy, toast } = usePatients()
  const blank: PregnancyRecord = {
    patientId,
    status: 'Pregnant',
    lmp: '',
    bloodGroup: '',
    gravida: 1,
    para: 0,
    abortions: 0,
    livingChildren: 0,
    previousComplications: '',
    previousCSections: false,
    highRisk: false,
    notes: '',
    antenatalVisits: [],
  }
  const [rec, setRec] = useState<PregnancyRecord>(existing ?? blank)
  const [editing, setEditing] = useState(!existing)
  const sr = <K extends keyof PregnancyRecord>(k: K, v: PregnancyRecord[K]) => setRec(r => ({ ...r, [k]: v }))

  const save = () => {
    savePregnancy(rec)
    toast('Pregnancy profile updated')
    setEditing(false)
  }

  if (!editing && existing) {
    const rows: [string, string | number | boolean][] = [
      ['Status', rec.status],
      ['Blood Group', rec.bloodGroup || '—'],
      ['LMP', rec.lmp ? fmt(rec.lmp) : '—'],
      ['Gravida (G)', rec.gravida],
      ['Para (P)', rec.para],
      ['Abortions (A)', rec.abortions],
      ['Living Children (L)', rec.livingChildren],
      ['Previous Complications', rec.previousComplications || 'None'],
      ['Previous C-section', rec.previousCSections ? 'Yes' : 'No'],
      ['High-Risk Pregnancy', rec.highRisk ? 'Yes' : 'No'],
    ]
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-ink">Pregnancy Profile & Obstetric History</h3>
          <button
            onClick={() => setEditing(true)}
            className="rounded-lg border border-purple-200 px-3 py-1.5 text-xs font-semibold text-purple-600 hover:bg-purple-50 transition"
          >
            Edit Profile
          </button>
        </div>
        <dl className="divide-y divide-line rounded-xl bg-white ring-1 ring-line">
          {rows.map(([l, v]) => (
            <div key={l} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
              <dt className="text-slate-500">{l}</dt>
              <dd
                className={`font-semibold text-right ${
                  (l === 'High-Risk Pregnancy' && v === 'Yes') || (l === 'Previous C-section' && v === 'Yes')
                    ? 'text-p1'
                    : 'text-ink'
                }`}
              >
                {String(v)}
              </dd>
            </div>
          ))}
        </dl>
        {rec.notes && (
          <div className="rounded-xl bg-slate-50 p-3.5 ring-1 ring-line">
            <div className="mb-1 text-xs font-semibold uppercase tracking-widest text-slate-400">
              Clinical Pregnancy Notes
            </div>
            <p className="text-sm text-slate-700">{rec.notes}</p>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <h3 className="font-bold text-ink">{existing ? 'Edit' : 'Add'} Pregnancy Profile</h3>
      <div className="rounded-xl bg-purple-50 p-4 ring-1 ring-purple-100 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Pregnancy Status</label>
            <select
              className="input"
              value={rec.status}
              onChange={e => sr('status', e.target.value as PregnancyRecord['status'])}
            >
              <option>Pregnant</option>
              <option>Postpartum</option>
              <option>Completed</option>
              <option>Not pregnant</option>
            </select>
          </div>
          <div>
            <label className="label">Blood Group</label>
            <select
              className="input"
              value={rec.bloodGroup}
              onChange={e => sr('bloodGroup', e.target.value)}
            >
              <option value="">Select…</option>
              {BLOOD_GROUPS.map(g => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Last Menstrual Period (LMP)</label>
            <input
              className="input"
              type="date"
              value={rec.lmp}
              onChange={e => sr('lmp', e.target.value)}
            />
          </div>
          <div>
            <label className="label">Gravida (G)</label>
            <input
              className="input"
              type="number"
              min="0"
              value={rec.gravida}
              onChange={e => sr('gravida', Number(e.target.value))}
            />
          </div>
          <div>
            <label className="label">Para (P)</label>
            <input
              className="input"
              type="number"
              min="0"
              value={rec.para}
              onChange={e => sr('para', Number(e.target.value))}
            />
          </div>
          <div>
            <label className="label">Abortions (A)</label>
            <input
              className="input"
              type="number"
              min="0"
              value={rec.abortions}
              onChange={e => sr('abortions', Number(e.target.value))}
            />
          </div>
          <div>
            <label className="label">Living Children (L)</label>
            <input
              className="input"
              type="number"
              min="0"
              value={rec.livingChildren}
              onChange={e => sr('livingChildren', Number(e.target.value))}
            />
          </div>
        </div>
        <div>
          <label className="label">Previous Pregnancy Complications</label>
          <textarea
            className="input !py-2 h-18"
            placeholder="e.g. Gestational hypertension, pre-eclampsia, gestational diabetes…"
            value={rec.previousComplications}
            onChange={e => sr('previousComplications', e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-4 pt-1">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              className="h-4 w-4 rounded accent-purple-600"
              checked={rec.previousCSections}
              onChange={e => sr('previousCSections', e.target.checked)}
            />
            Previous C-section history
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              className="h-4 w-4 rounded accent-p1"
              checked={rec.highRisk}
              onChange={e => sr('highRisk', e.target.checked)}
            />
            <span className={rec.highRisk ? 'text-p1 font-semibold' : ''}>High-risk pregnancy</span>
          </label>
        </div>
        <div>
          <label className="label">Pregnancy Notes</label>
          <textarea
            className="input !py-2 h-18"
            placeholder="Clinical observations, special instructions…"
            value={rec.notes}
            onChange={e => sr('notes', e.target.value)}
          />
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={save} className="btn !bg-purple-600 hover:!bg-purple-700">
            Save Pregnancy Record
          </button>
          {existing && (
            <button onClick={() => setEditing(false)} className="btn-ghost">
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Risk Banner ──────────────────────────────────────────────────────────────
function RiskBanner({ rec }: { rec: PregnancyRecord }) {
  const risks: string[] = []
  if (rec.highRisk) risks.push('Clinician-flagged high-risk pregnancy')
  if (rec.previousCSections) risks.push('Previous caesarean section history')
  if (rec.previousComplications) risks.push(`Previous complications: ${rec.previousComplications}`)
  if (!risks.length) return null
  return (
    <div className="rounded-xl border-l-4 border-p1 bg-p1/10 p-4 space-y-1" role="alert">
      <div className="flex items-center gap-2 text-sm font-bold text-p1">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-p1/60" />
          <span className="relative h-2.5 w-2.5 rounded-full bg-p1" />
        </span>
        Pregnancy Risk Indicators — For Clinician Review
      </div>
      <ul className="ml-5 list-disc text-sm text-p1/90 space-y-0.5">
        {risks.map(r => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <p className="text-[11px] text-p1/70 italic">
        Recorded from validated clinical history. The attending obstetrician makes all clinical assessments.
      </p>
    </div>
  )
}

// ─── Main Exported Module ─────────────────────────────────────────────────────
export default function PregnancyModule({ patient }: { patient: Patient }) {
  const { getPregnancy } = usePatients()
  const existing = getPregnancy(patient.id)
  const [tab, setTab] = useState<'visits' | 'details'>('visits')

  return (
    <div className="rounded-2xl ring-1 ring-purple-200 overflow-hidden shadow-sm">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-purple-800 via-purple-700 to-pink-600 px-5 py-3.5 text-white">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-purple-200">
            Gynecology & Obstetrics
          </div>
          <h2 className="text-base font-bold text-white">Pregnancy & Follow-up Management</h2>
        </div>
        <div className="flex items-center gap-2">
          {existing && (
            <button
              onClick={() => exportCompletePregnancyPdf(patient, existing)}
              className="flex items-center gap-1.5 rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur hover:bg-white/30 transition"
              title="Download full pregnancy history in one complete PDF report"
            >
              ⇓ Export Complete Record
            </button>
          )}
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
            {existing?.status ?? 'No Record'}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-purple-100 bg-purple-50">
        <button
          onClick={() => setTab('visits')}
          className={`px-5 py-2.5 text-sm font-semibold transition ${
            tab === 'visits'
              ? 'border-b-2 border-purple-600 text-purple-700 bg-white'
              : 'text-slate-500 hover:text-purple-600'
          }`}
        >
          Follow-up Visits {existing ? `(${existing.antenatalVisits.length})` : ''}
        </button>
        <button
          onClick={() => setTab('details')}
          className={`px-5 py-2.5 text-sm font-semibold transition ${
            tab === 'details'
              ? 'border-b-2 border-purple-600 text-purple-700 bg-white'
              : 'text-slate-500 hover:text-purple-600'
          }`}
        >
          Pregnancy Profile
        </button>
      </div>

      {/* Content */}
      <div className="space-y-5 bg-white p-5">
        {tab === 'details' && (
          <>
            {existing?.highRisk || existing?.previousCSections || existing?.previousComplications ? (
              <RiskBanner rec={existing} />
            ) : null}
            {existing?.status === 'Pregnant' && existing.lmp && (
              <GestationalAgeCard lmp={existing.lmp} />
            )}
            <PregnancyDetailsForm patientId={patient.id} existing={existing} />
          </>
        )}

        {tab === 'visits' && (
          <>
            {existing?.highRisk && <RiskBanner rec={existing} />}
            {existing?.status === 'Pregnant' && existing.lmp && (
              <GestationalAgeCard lmp={existing.lmp} />
            )}
            {existing ? (
              <FollowUpVisitsList patient={patient} pregnancy={existing} />
            ) : (
              <div className="rounded-xl bg-slate-50 p-6 text-center ring-1 ring-line">
                <p className="text-sm text-slate-500">
                  Save a pregnancy profile first to record follow-up visits.
                </p>
                <button
                  onClick={() => setTab('details')}
                  className="mt-3 rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Create Pregnancy Profile
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
