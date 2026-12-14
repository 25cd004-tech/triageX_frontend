import { useState } from 'react'
import { jsPDF } from 'jspdf'
import * as XLSX from 'xlsx'
import type { Patient } from './data'
import { PRIORITY_META } from './data'
import { Icon } from './ui'

// ─── Types ───────────────────────────────────────────────────────────────────
type ReportType = 'Annual' | 'Monthly'
type ExportFormat = 'pdf' | 'excel'

interface Props {
  patients: Patient[]
  avgWait: number
  doctors: { name: string; dept: string; available: boolean }[]
}

// ─── Month name helper ────────────────────────────────────────────────────────
const MONTH_NAMES = ['January','February','March','April','May','June',
  'July','August','September','October','November','December']

// ─── Derive analytics from live patient list ──────────────────────────────────
function buildStats(patients: Patient[], year: number, month: number | null, avgWait: number) {
  const filtered = patients.filter(p => {
    const d = new Date(p.arrivedAt)
    if (d.getFullYear() !== year) return false
    if (month !== null && d.getMonth() !== month) return false
    return true
  })

  // priority breakdown
  const byPriority: Record<string, number> = { P1: 0, P2: 0, P3: 0, P4: 0 }
  filtered.forEach(p => byPriority[p.priority]++)

  // department breakdown
  const byDept: Record<string, number> = {}
  filtered.forEach(p => { byDept[p.department] = (byDept[p.department] ?? 0) + 1 })

  // source breakdown
  const qrCount = filtered.filter(p => p.source === 'QR').length
  const recepCount = filtered.length - qrCount

  // status breakdown
  const byStatus: Record<string, number> = { Waiting: 0, 'In consultation': 0, Done: 0 }
  filtered.forEach(p => { byStatus[p.status] = (byStatus[p.status] ?? 0) + 1 })

  const emergency = byPriority['P1']

  return { total: filtered.length, byPriority, byDept, qrCount, recepCount, byStatus, emergency, avgWait }
}

// ─── PDF generation ───────────────────────────────────────────────────────────
function generatePDF(
  reportType: ReportType,
  year: number,
  month: number | null,
  stats: ReturnType<typeof buildStats>,
  doctors: Props['doctors'],
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const W = 210, M = 18
  let y = 0

  // ── Header bar ──
  doc.setFillColor(20, 22, 25)
  doc.rect(0, 0, W, 28, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(18); doc.setFont('helvetica', 'bold')
  doc.text('TriageX AI', M, 12)
  doc.setFontSize(9); doc.setFont('helvetica', 'normal')
  doc.setTextColor(94, 234, 212)
  doc.text('Hospital Analytics Report', M, 19)
  doc.setTextColor(180, 180, 200)
  const periodLabel = reportType === 'Annual'
    ? `Annual Report — ${year}`
    : `Monthly Report — ${MONTH_NAMES[month!]} ${year}`
  doc.text(periodLabel, W - M, 12, { align: 'right' })
  doc.text(`Generated: ${new Date().toLocaleString()}`, W - M, 19, { align: 'right' })
  y = 36

  // ── Section helper ──
  const section = (title: string) => {
    doc.setFillColor(240, 243, 250)
    doc.rect(M, y, W - M * 2, 7, 'F')
    doc.setTextColor(30, 40, 80); doc.setFontSize(10); doc.setFont('helvetica', 'bold')
    doc.text(title, M + 3, y + 5)
    y += 11
  }

  const row = (label: string, value: string | number, indent = 0) => {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5)
    doc.setTextColor(60, 60, 80)
    doc.text(String(label), M + indent, y)
    doc.setFont('helvetica', 'bold'); doc.setTextColor(20, 22, 25)
    doc.text(String(value), W - M, y, { align: 'right' })
    y += 6.5
  }

  // ── Summary KPIs ──
  section('Summary Statistics')
  row('Total Patients', stats.total)
  row('Average Waiting Time', `${stats.avgWait} min`)
  row('Emergency (P1) Patients', stats.emergency)
  row('Self Check-in (QR)', stats.qrCount)
  row('Reception Check-in', stats.recepCount)
  y += 2

  // ── Priority breakdown ──
  section('Patient Priority Breakdown')
  const priMeta: Record<string, string> = { P1: 'Immediate', P2: 'Very Urgent', P3: 'Timely', P4: 'Standard' }
  ;(['P1','P2','P3','P4'] as const).forEach(p => {
    const count = stats.byPriority[p]
    const pct = stats.total ? Math.round((count / stats.total) * 100) : 0
    row(`${p} — ${priMeta[p]}`, `${count}  (${pct}%)`, 3)
  })
  y += 2

  // ── Department breakdown ──
  section('Department-wise Distribution')
  Object.entries(stats.byDept)
    .sort((a, b) => b[1] - a[1])
    .forEach(([dept, count]) => {
      const pct = stats.total ? Math.round((count / stats.total) * 100) : 0
      row(dept, `${count}  (${pct}%)`, 3)
    })
  if (!Object.keys(stats.byDept).length) {
    doc.setFont('helvetica', 'italic'); doc.setFontSize(9); doc.setTextColor(150, 150, 150)
    doc.text('No department data for selected period.', M + 3, y); y += 6
  }
  y += 2

  // ── Queue status ──
  section('Queue Performance')
  row('Currently Waiting', stats.byStatus['Waiting'])
  row('In Consultation', stats.byStatus['In consultation'])
  row('Completed (Done)', stats.byStatus['Done'])
  y += 2

  // ── Doctors on duty ──
  section('Doctors on Duty')
  doctors.forEach(d => {
    row(`${d.name}  ·  ${d.dept}`, d.available ? 'Available' : 'Busy', 3)
  })
  y += 2

  // ── Disclaimer ──
  doc.setFont('helvetica', 'italic'); doc.setFontSize(8); doc.setTextColor(160, 160, 170)
  doc.text('This report is generated from TriageX AI session data. AI assists with triage prioritisation; the doctor makes every clinical decision.', M, y, { maxWidth: W - M * 2 })

  // ── Footer ──
  doc.setFillColor(20, 22, 25)
  doc.rect(0, 287, W, 10, 'F')
  doc.setTextColor(100, 120, 140); doc.setFontSize(7.5); doc.setFont('helvetica', 'normal')
  doc.text('TriageX AI  ·  Confidential — For authorised hospital use only', W / 2, 293, { align: 'center' })

  const filename = reportType === 'Annual'
    ? `TriageX_Annual_Report_${year}.pdf`
    : `TriageX_Monthly_Report_${MONTH_NAMES[month!]}_${year}.pdf`
  doc.save(filename)
}

// ─── Excel generation ─────────────────────────────────────────────────────────
function generateExcel(
  reportType: ReportType,
  year: number,
  month: number | null,
  stats: ReturnType<typeof buildStats>,
  doctors: Props['doctors'],
) {
  const wb = XLSX.utils.book_new()
  const periodLabel = reportType === 'Annual'
    ? `Annual ${year}`
    : `${MONTH_NAMES[month!]} ${year}`

  // Sheet 1 — Summary
  const summaryRows = [
    ['TriageX AI — Hospital Analytics Report'],
    [`Period: ${periodLabel}`],
    [`Generated: ${new Date().toLocaleString()}`],
    [],
    ['Metric', 'Value'],
    ['Total Patients', stats.total],
    ['Average Waiting Time (min)', stats.avgWait],
    ['Emergency (P1) Patients', stats.emergency],
    ['Self Check-in (QR)', stats.qrCount],
    ['Reception Check-in', stats.recepCount],
    ['Currently Waiting', stats.byStatus['Waiting']],
    ['In Consultation', stats.byStatus['In consultation']],
    ['Completed (Done)', stats.byStatus['Done']],
  ]
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows)
  wsSummary['!cols'] = [{ wch: 36 }, { wch: 20 }]
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary')

  // Sheet 2 — Priority Breakdown
  const priRows = [
    ['Priority', 'Label', 'Count', '% of Total'],
    ...(['P1','P2','P3','P4'] as const).map(p => [
      p,
      PRIORITY_META[p].label,
      stats.byPriority[p],
      stats.total ? `${Math.round((stats.byPriority[p] / stats.total) * 100)}%` : '0%',
    ]),
  ]
  const wsPri = XLSX.utils.aoa_to_sheet(priRows)
  wsPri['!cols'] = [{ wch: 8 }, { wch: 18 }, { wch: 10 }, { wch: 14 }]
  XLSX.utils.book_append_sheet(wb, wsPri, 'Priority Breakdown')

  // Sheet 3 — Department Breakdown
  const deptRows = [
    ['Department', 'Patients', '% of Total'],
    ...Object.entries(stats.byDept)
      .sort((a, b) => b[1] - a[1])
      .map(([dept, count]) => [
        dept,
        count,
        stats.total ? `${Math.round((count / stats.total) * 100)}%` : '0%',
      ]),
  ]
  const wsDept = XLSX.utils.aoa_to_sheet(deptRows)
  wsDept['!cols'] = [{ wch: 26 }, { wch: 12 }, { wch: 14 }]
  XLSX.utils.book_append_sheet(wb, wsDept, 'Departments')

  // Sheet 4 — Doctors on Duty
  const docRows = [
    ['Doctor', 'Department', 'Status'],
    ...doctors.map(d => [d.name, d.dept, d.available ? 'Available' : 'Busy']),
  ]
  const wsDocs = XLSX.utils.aoa_to_sheet(docRows)
  wsDocs['!cols'] = [{ wch: 30 }, { wch: 22 }, { wch: 12 }]
  XLSX.utils.book_append_sheet(wb, wsDocs, 'Doctors on Duty')

  const filename = reportType === 'Annual'
    ? `TriageX_Annual_Report_${year}.xlsx`
    : `TriageX_Monthly_Report_${MONTH_NAMES[month!]}_${year}.xlsx`
  XLSX.writeFile(wb, filename)
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function ExportReport({ patients, avgWait, doctors }: Props) {
  const curYear = new Date().getFullYear()
  const [open, setOpen] = useState(false)
  const [reportType, setReportType] = useState<ReportType>('Annual')
  const [year, setYear] = useState(curYear)
  const [month, setMonth] = useState(new Date().getMonth())
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null)

  const years = Array.from({ length: 5 }, (_, i) => curYear - i)

  const showToast = (ok: boolean, msg: string) => {
    setToast({ ok, msg })
    setTimeout(() => setToast(null), 3500)
  }

  const handleExport = async (fmt: ExportFormat) => {
    setLoading(true)
    try {
      const m = reportType === 'Monthly' ? month : null
      const stats = buildStats(patients, year, m, avgWait)
      if (fmt === 'pdf') generatePDF(reportType, year, m, stats, doctors)
      else generateExcel(reportType, year, m, stats, doctors)
      setOpen(false)
      showToast(true, `${reportType} report downloaded successfully.`)
    } catch {
      showToast(false, 'Export failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* ── Trigger button ── */}
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white shadow hover:bg-ink/80 transition"
      >
        <Icon n="out" c="h-4 w-4 rotate-90" />
        Export Report
      </button>

      {/* ── Toast notification ── */}
      {toast && (
        <div
          className={`fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-xl transition-all ${toast.ok ? 'bg-[#1a7a4a]' : 'bg-p1'}`}
          role="status"
        >
          {toast.msg}
        </div>
      )}

      {/* ── Modal ── */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 px-4 backdrop-blur-sm"
          onClick={e => { if (e.target === e.currentTarget) setOpen(false) }}
        >
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl ring-1 ring-line overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between bg-ink px-6 py-4">
              <div>
                <p className="text-xs font-semibold tracking-widest text-[#5eead4]">TRIAGEX AI</p>
                <h2 className="text-lg font-bold text-white">Export Report</h2>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition"
                aria-label="Close"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </div>

            {/* Body */}
            <div className="space-y-5 p-6">
              {/* Report type */}
              <div>
                <label className="label mb-2">Report Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Annual', 'Monthly'] as ReportType[]).map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setReportType(t)}
                      className={`min-h-[42px] rounded-lg text-sm font-semibold ring-1 transition ${reportType === t ? 'bg-ink text-white ring-ink' : 'bg-white text-ink ring-line hover:bg-slate-50'}`}
                    >
                      {t} Report
                    </button>
                  ))}
                </div>
              </div>

              {/* Year */}
              <div>
                <label className="label mb-2">Year</label>
                <select
                  className="input w-full"
                  value={year}
                  onChange={e => setYear(Number(e.target.value))}
                >
                  {years.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>

              {/* Month (only for Monthly) */}
              {reportType === 'Monthly' && (
                <div>
                  <label className="label mb-2">Month</label>
                  <select
                    className="input w-full"
                    value={month}
                    onChange={e => setMonth(Number(e.target.value))}
                  >
                    {MONTH_NAMES.map((m, i) => <option key={m} value={i}>{m}</option>)}
                  </select>
                </div>
              )}

              {/* Period preview */}
              <p className="rounded-lg bg-slate-50 px-4 py-2.5 text-sm text-slate-600 ring-1 ring-line">
                Generating: <b className="text-ink">
                  {reportType === 'Annual'
                    ? `Annual Report — ${year}`
                    : `Monthly Report — ${MONTH_NAMES[month]} ${year}`}
                </b>
              </p>

              {/* Export buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => handleExport('pdf')}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#e53935] px-4 py-3 text-sm font-bold text-white shadow hover:bg-[#c62828] disabled:opacity-60 transition"
                >
                  {loading ? (
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" strokeOpacity=".25" /><path d="M12 2a10 10 0 0 1 10 10" /></svg>
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M12 18v-6M9 15l3 3 3-3" /></svg>
                  )}
                  PDF Report
                </button>
                <button
                  onClick={() => handleExport('excel')}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#1a7a4a] px-4 py-3 text-sm font-bold text-white shadow hover:bg-[#155e39] disabled:opacity-60 transition"
                >
                  {loading ? (
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" strokeOpacity=".25" /><path d="M12 2a10 10 0 0 1 10 10" /></svg>
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13l2.5 4L13 13" /></svg>
                  )}
                  Excel Report
                </button>
              </div>

              <p className="hint text-center">Downloads use session data. Connect backend for live reporting.</p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

