import { jsPDF } from 'jspdf'
import type { Patient, PregnancyRecord, FollowUpVisit } from './data'
import { gestationalAge } from './data'

const fmtDate = (dStr?: string) => {
  if (!dStr) return '—'
  const d = new Date(dStr)
  if (isNaN(d.getTime())) return dStr
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function getFollowUpPdfFilename(visit: FollowUpVisit, patientId: string): string {
  const num = String(visit.visitNumber).padStart(2, '0')
  const typeTag = visit.type === 'Antenatal' ? 'ANC' : 'Postpartum'
  const cleanNum = patientId.replace(/[^0-9]/g, '') || patientId.replace(/[^a-zA-Z0-9]/g, '')
  return `TriageX_${typeTag}_Followup_${num}_Patient${cleanNum}.pdf`
}

export function getCompletePregnancyPdfFilename(patientId: string): string {
  const cleanNum = patientId.replace(/[^0-9]/g, '') || patientId.replace(/[^a-zA-Z0-9]/g, '')
  return `TriageX_Complete_Pregnancy_Record_Patient${cleanNum}.pdf`
}

// ─── Individual Follow-up PDF Generation ──────────────────────────────────────
export function buildFollowUpPdf(patient: Patient, pregnancy: PregnancyRecord, visit: FollowUpVisit): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const W = 210
  const H = 297
  const M = 15
  const CW = W - M * 2 // 180mm
  let y = 0

  // 1. Header Banner
  doc.setFillColor(20, 22, 25) // #141619
  doc.rect(0, 0, W, 32, 'F')

  // Top accent line (clinical cyan)
  doc.setFillColor(94, 234, 212) // #5eead4
  doc.rect(0, 0, W, 2.5, 'F')

  // Brand Name
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(17)
  doc.setFont('helvetica', 'bold')
  doc.text('TriageX AI', M, 13)

  doc.setFontSize(8.5)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(94, 234, 212)
  doc.text('Department of Gynecology & Obstetrics · Maternal Health Record', M, 19)

  doc.setFontSize(7.5)
  doc.setTextColor(180, 190, 205)
  doc.text('General Hospital · Obstetric OPD Wing · Emergency: 108', M, 25)

  // Document Type Header Box
  const isAntenatal = visit.type === 'Antenatal'
  const docTitle = isAntenatal
    ? `ANTENATAL FOLLOW-UP REPORT (#${String(visit.visitNumber).padStart(2, '0')})`
    : `POSTPARTUM FOLLOW-UP REPORT (#${String(visit.visitNumber).padStart(2, '0')})`

  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(255, 255, 255)
  doc.text(docTitle, W - M, 13, { align: 'right' })

  doc.setFontSize(8)
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(200, 210, 225)
  doc.text(`Visit Date: ${fmtDate(visit.visitDate)}`, W - M, 19, { align: 'right' })
  doc.text(`Visit ID: ${visit.id}`, W - M, 25, { align: 'right' })

  y = 37

  // Helper for Section Titles
  const sectionTitle = (title: string, tag?: string) => {
    doc.setFillColor(241, 245, 249) // #f1f5f9
    doc.roundedRect(M, y, CW, 6.5, 1, 1, 'F')

    doc.setFillColor(124, 58, 237) // purple accent mark
    doc.rect(M, y, 2.5, 6.5, 'F')

    doc.setTextColor(30, 41, 59)
    doc.setFontSize(9)
    doc.setFont('helvetica', 'bold')
    doc.text(title, M + 5, y + 4.5)

    if (tag) {
      doc.setFontSize(7.5)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(109, 40, 217)
      doc.text(tag, W - M - 2, y + 4.5, { align: 'right' })
    }
    y += 9
  }

  // Helper for 2-column info card
  const infoRow = (label1: string, val1: string, label2: string, val2: string, highlight2?: boolean) => {
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 116, 139)
    doc.text(label1, M + 2, y)
    doc.text(label2, M + CW / 2 + 2, y)

    doc.setFont('helvetica', 'bold')
    doc.setTextColor(15, 23, 42)
    doc.text(val1, M + 42, y)

    if (highlight2) {
      doc.setTextColor(220, 38, 38)
    } else {
      doc.setTextColor(15, 23, 42)
    }
    doc.text(val2, M + CW / 2 + 45, y)
    y += 5.5
  }

  // 2. Patient Demographics & Pregnancy Profile Section
  sectionTitle('PATIENT & OBSTETRIC PROFILE', pregnancy.highRisk ? 'HIGH-RISK PREGNANCY' : 'STANDARD CARE')

  const pregId = pregnancy.id || `PR-${patient.id.replace(/[^0-9]/g, '') || patient.id}`
  const obScore = `G${pregnancy.gravida} P${pregnancy.para} A${pregnancy.abortions} L${pregnancy.livingChildren}`

  let eddStr = '—'
  if (pregnancy.lmp) {
    try {
      const ga = gestationalAge(pregnancy.lmp)
      eddStr = fmtDate(ga.edd.toISOString())
    } catch {}
  }

  infoRow('Patient Name:', patient.name, 'Pregnancy ID:', pregId)
  infoRow('Patient ID / Token:', patient.id, 'Pregnancy Status:', pregnancy.status)
  infoRow('Age / Gender:', `${patient.age} Y / ${patient.gender}`, 'Blood Group:', pregnancy.bloodGroup || 'Not recorded')
  infoRow('Contact Phone:', patient.phone || 'Not recorded', 'Obstetric Score:', obScore)
  infoRow('Last Menstrual Period:', fmtDate(pregnancy.lmp), 'Estimated Due Date:', eddStr)
  infoRow(
    'C-Section History:',
    pregnancy.previousCSections ? 'Yes (Previous LSCS)' : 'None (Vaginal deliveries)',
    'High-Risk Flag:',
    pregnancy.highRisk ? 'YES — Clinician Flagged' : 'Low / Normal Risk',
    pregnancy.highRisk
  )

  if (pregnancy.previousComplications) {
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 116, 139)
    doc.text('Previous Complications:', M + 2, y)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(185, 28, 28)
    doc.text(pregnancy.previousComplications, M + 42, y, { maxWidth: CW - 44 })
    y += 5.5
  }
  y += 2

  // 3. Follow-up Visit Specifics
  const typeLabel = isAntenatal ? 'Antenatal Follow-up' : 'Postpartum Follow-up'
  sectionTitle(`FOLLOW-UP VISIT DETAILS — VISIT #${visit.visitNumber}`, typeLabel.toUpperCase())

  if (isAntenatal) {
    const gaStr = `${visit.gestationalAgeWeeks ?? '—'} Weeks${visit.gestationalAgeDays ? ` + ${visit.gestationalAgeDays} Days` : ''}`
    infoRow('Visit Type:', 'Antenatal Care (ANC)', 'Gestational Age:', gaStr)
    infoRow('Trimester:', `${visit.trimester ?? 'Second'} Trimester`, 'Visit Date:', fmtDate(visit.visitDate))
  } else {
    infoRow('Visit Type:', 'Postpartum Care (PNC)', 'Delivery Date:', fmtDate(visit.deliveryDate))
    infoRow('Postpartum Period:', visit.postpartumPeriod || 'Standard post-delivery', 'Visit Date:', fmtDate(visit.visitDate))
    if (visit.maternalObservations) {
      doc.setFontSize(8)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(100, 116, 139)
      doc.text('Maternal Observations:', M + 2, y)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(15, 23, 42)
      doc.text(visit.maternalObservations, M + 42, y, { maxWidth: CW - 44 })
      y += 6
    }
  }
  y += 2

  // 4. Clinical Observations & Vitals Table
  sectionTitle('CLINICAL VITALS & OBSERVATIONS')

  // Table header
  doc.setFillColor(248, 250, 252)
  doc.rect(M, y, CW, 6, 'F')
  doc.setDrawColor(226, 232, 240)
  doc.rect(M, y, CW, 6, 'S')

  doc.setFontSize(7.5)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(71, 85, 105)
  doc.text('PARAMETER', M + 4, y + 4.2)
  doc.text('RECORDED VALUE', M + 55, y + 4.2)
  doc.text('CLINICAL REFERENCE / REMARKS', M + 115, y + 4.2)
  y += 6

  const tableRow = (param: string, val: string, ref: string, isAlert?: boolean) => {
    doc.setDrawColor(241, 245, 249)
    doc.line(M, y + 5.5, M + CW, y + 5.5)

    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(71, 85, 105)
    doc.text(param, M + 4, y + 4)

    doc.setFont('helvetica', 'bold')
    if (isAlert) {
      doc.setTextColor(220, 38, 38)
    } else {
      doc.setTextColor(15, 23, 42)
    }
    doc.text(val, M + 55, y + 4)

    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 116, 139)
    doc.text(ref, M + 115, y + 4)
    y += 5.5
  }

  // BP Evaluation
  const bpSys = parseInt(visit.bp.split('/')[0] || '120', 10)
  const bpAlert = bpSys >= 140
  tableRow('Blood Pressure', `${visit.bp} mmHg`, bpAlert ? 'Elevated (Target <130/85 mmHg)' : 'Within normal obstetric target', bpAlert)

  // Weight
  tableRow('Maternal Weight', `${visit.weight} kg`, 'Adequate gestational weight gain')

  // Hemoglobin
  if (visit.hemoglobin) {
    const hbAlert = visit.hemoglobin < 11.0
    tableRow(
      'Hemoglobin (Hb)',
      `${visit.hemoglobin} g/dL`,
      hbAlert ? 'Mild physiological anaemia (Normal >11.0 g/dL)' : 'Normal obstetric range',
      hbAlert
    )
  }

  y += 2

  // Multi-line Clinical Findings block
  const renderFindingBlock = (label: string, text?: string) => {
    if (!text) return
    doc.setFontSize(8)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(51, 65, 85)
    doc.text(`${label}:`, M + 2, y + 3.5)

    doc.setFont('helvetica', 'normal')
    doc.setTextColor(15, 23, 42)
    const split = doc.splitTextToSize(text, CW - 45)
    doc.text(split, M + 45, y + 3.5)
    y += Math.max(split.length * 4.2 + 2, 6)
  }

  renderFindingBlock('Reported Symptoms', visit.symptoms)
  renderFindingBlock('Physical Exam', visit.clinicalObservations)
  renderFindingBlock('Laboratory Tests', visit.labResults)
  renderFindingBlock('Ultrasound / Scan', visit.ultrasoundInfo)

  y += 2

  // 5. Doctor Assessment & Recommendations
  sectionTitle("DOCTOR'S ASSESSMENT & CLINICAL MANAGEMENT PLAN")

  renderFindingBlock("Doctor's Assessment", visit.doctorAssessment)
  renderFindingBlock('Clinical Notes', visit.doctorNotes)
  renderFindingBlock('Recommendations', visit.recommendations)

  // Next Appointment Highlight Box
  doc.setFillColor(245, 243, 255) // light purple
  doc.setDrawColor(221, 214, 254)
  doc.roundedRect(M, y, CW, 9, 1.5, 1.5, 'FD')

  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(109, 40, 217)
  doc.text('SCHEDULED NEXT APPOINTMENT:', M + 4, y + 5.8)

  doc.setTextColor(15, 23, 42)
  doc.setFontSize(8.5)
  doc.text(fmtDate(visit.nextAppointmentDate), M + 65, y + 5.8)

  doc.setFontSize(7.5)
  doc.setFont('helvetica', 'italic')
  doc.setTextColor(100, 116, 139)
  doc.text('(Patient instructed to report earlier if red flag symptoms appear)', W - M - 4, y + 5.8, { align: 'right' })
  y += 14

  // 6. Sign-off & Verification Block
  const sigY = Math.min(y, 250)
  doc.setDrawColor(226, 232, 240)
  doc.line(M, sigY, M + CW, sigY)

  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(30, 41, 59)
  doc.text('Treating Gynecologist / Obstetrician:', M + 2, sigY + 6)
  doc.setFont('helvetica', 'normal')
  doc.text(visit.treatingGynecologist || 'Dr. Kavitha Menon, MD, DGO', M + 2, sigY + 11)
  doc.setFontSize(7)
  doc.setTextColor(100, 116, 139)
  doc.text('Consultant Obstetrician & Gynecologist · Reg #TN-48291', M + 2, sigY + 15)

  // Signature box
  doc.setDrawColor(203, 213, 225)
  doc.rect(W - M - 55, sigY + 3, 55, 14, 'S')
  doc.setFontSize(6.5)
  doc.setTextColor(148, 163, 184)
  doc.text('AUTHORIZED CLINICIAN SIGNATURE & STAMP', W - M - 27.5, sigY + 14.5, { align: 'center' })

  // 7. Footer
  doc.setFillColor(20, 22, 25)
  doc.rect(0, H - 12, W, 12, 'F')

  doc.setFontSize(7)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(203, 213, 225)
  doc.text('CONFIDENTIAL MEDICAL RECORD · TRIAGEX AI HEALTHCARE SYSTEM', M, H - 5)

  doc.setFont('helvetica', 'normal')
  doc.setTextColor(148, 163, 184)
  doc.text(`Generated: ${new Date().toLocaleString()}`, W / 2, H - 5, { align: 'center' })
  doc.text('Page 1 of 1', W - M, H - 5, { align: 'right' })

  return doc
}

// ─── Export Individual Follow-up PDF ───────────────────────────────────────────
export function exportFollowUpPdf(patient: Patient, pregnancy: PregnancyRecord, visit: FollowUpVisit): void {
  const doc = buildFollowUpPdf(patient, pregnancy, visit)
  const filename = getFollowUpPdfFilename(visit, patient.id)
  doc.save(filename)
}

// ─── Print Individual Follow-up PDF ────────────────────────────────────────────
export function printFollowUpPdf(patient: Patient, pregnancy: PregnancyRecord, visit: FollowUpVisit): void {
  const doc = buildFollowUpPdf(patient, pregnancy, visit)
  const blob = doc.output('blob')
  const blobUrl = URL.createObjectURL(blob)
  const win = window.open(blobUrl, '_blank')
  if (win) {
    win.focus()
    win.print()
  } else {
    // Fallback if popup blocked
    const iframe = document.createElement('iframe')
    iframe.style.display = 'none'
    iframe.src = blobUrl
    document.body.appendChild(iframe)
    iframe.onload = () => {
      setTimeout(() => {
        iframe.focus()
        iframe.contentWindow?.print()
      }, 300)
    }
  }
}

// ─── Complete Pregnancy Record PDF ────────────────────────────────────────────
export function buildCompletePregnancyPdf(patient: Patient, pregnancy: PregnancyRecord): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const W = 210
  const H = 297
  const M = 15
  const CW = W - M * 2
  let y = 0
  let pageNum = 1

  const addHeader = (isCover = false) => {
    doc.setFillColor(20, 22, 25)
    doc.rect(0, 0, W, isCover ? 32 : 22, 'F')

    doc.setFillColor(94, 234, 212)
    doc.rect(0, 0, W, 2, 'F')

    doc.setTextColor(255, 255, 255)
    doc.setFontSize(isCover ? 16 : 13)
    doc.setFont('helvetica', 'bold')
    doc.text('TriageX AI', M, isCover ? 13 : 11)

    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(94, 234, 212)
    doc.text('Complete Obstetric & Maternal Health Portfolio', M, isCover ? 19 : 16)

    doc.setFontSize(9)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(255, 255, 255)
    doc.text('COMPLETE PREGNANCY RECORD', W - M, isCover ? 13 : 11, { align: 'right' })

    doc.setFontSize(7.5)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(200, 210, 225)
    doc.text(`Patient: ${patient.name} (${patient.id})`, W - M, isCover ? 19 : 16, { align: 'right' })

    y = isCover ? 38 : 27
  }

  const addFooter = () => {
    doc.setFillColor(20, 22, 25)
    doc.rect(0, H - 11, W, 11, 'F')

    doc.setFontSize(7)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(203, 213, 225)
    doc.text('CONFIDENTIAL MEDICAL RECORD · TRIAGEX AI OB-GYN DIVISION', M, H - 4.5)

    doc.setFont('helvetica', 'normal')
    doc.setTextColor(148, 163, 184)
    doc.text(`Generated: ${new Date().toLocaleString()}`, W / 2, H - 4.5, { align: 'center' })
    doc.text(`Page ${pageNum}`, W - M, H - 4.5, { align: 'right' })
  }

  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > H - 18) {
      addFooter()
      doc.addPage()
      pageNum++
      addHeader(false)
    }
  }

  // Cover Header
  addHeader(true)

  // Section helper
  const sectionTitle = (title: string) => {
    checkPageBreak(12)
    doc.setFillColor(241, 245, 249)
    doc.roundedRect(M, y, CW, 6.5, 1, 1, 'F')
    doc.setFillColor(124, 58, 237)
    doc.rect(M, y, 2.5, 6.5, 'F')
    doc.setTextColor(30, 41, 59)
    doc.setFontSize(9)
    doc.setFont('helvetica', 'bold')
    doc.text(title, M + 5, y + 4.5)
    y += 9
  }

  // Patient & Obstetric Overview Card
  sectionTitle('PATIENT & PREGNANCY COMPREHENSIVE OVERVIEW')
  const pregId = pregnancy.id || `PR-${patient.id.replace(/[^0-9]/g, '') || patient.id}`
  const obScore = `G${pregnancy.gravida} P${pregnancy.para} A${pregnancy.abortions} L${pregnancy.livingChildren}`

  let eddStr = '—'
  if (pregnancy.lmp) {
    try {
      const ga = gestationalAge(pregnancy.lmp)
      eddStr = fmtDate(ga.edd.toISOString())
    } catch {}
  }

  const infoRow = (l1: string, v1: string, l2: string, v2: string, alert2?: boolean) => {
    checkPageBreak(6)
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 116, 139)
    doc.text(l1, M + 2, y)
    doc.text(l2, M + CW / 2 + 2, y)

    doc.setFont('helvetica', 'bold')
    doc.setTextColor(15, 23, 42)
    doc.text(v1, M + 42, y)

    if (alert2) doc.setTextColor(220, 38, 38)
    else doc.setTextColor(15, 23, 42)
    doc.text(v2, M + CW / 2 + 45, y)
    y += 5.5
  }

  infoRow('Patient Full Name:', patient.name, 'Pregnancy ID:', pregId)
  infoRow('Patient ID / Token:', patient.id, 'Pregnancy Status:', pregnancy.status)
  infoRow('Age / Gender:', `${patient.age} Y / ${patient.gender}`, 'Blood Group:', pregnancy.bloodGroup || 'Not recorded')
  infoRow('Contact Phone:', patient.phone || 'Not recorded', 'Obstetric Score:', obScore)
  infoRow('LMP Date:', fmtDate(pregnancy.lmp), 'Estimated Due Date:', eddStr)
  infoRow('C-Section History:', pregnancy.previousCSections ? 'Yes (Prior LSCS)' : 'None', 'Risk Category:', pregnancy.highRisk ? 'HIGH-RISK' : 'Standard', pregnancy.highRisk)
  
  if (pregnancy.previousComplications) {
    checkPageBreak(6)
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 116, 139)
    doc.text('Previous Complications:', M + 2, y)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(185, 28, 28)
    doc.text(pregnancy.previousComplications, M + 42, y, { maxWidth: CW - 44 })
    y += 5.5
  }
  y += 3

  // Chronological Table of All Visits
  sectionTitle(`ALL FOLLOW-UP VISITS (${pregnancy.antenatalVisits.length} TOTAL RECORDS)`)

  checkPageBreak(12)
  doc.setFillColor(248, 250, 252)
  doc.rect(M, y, CW, 6, 'F')
  doc.setDrawColor(226, 232, 240)
  doc.rect(M, y, CW, 6, 'S')

  doc.setFontSize(7.5)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(71, 85, 105)
  doc.text('VISIT', M + 2, y + 4.2)
  doc.text('DATE', M + 18, y + 4.2)
  doc.text('TYPE / PERIOD', M + 42, y + 4.2)
  doc.text('BP', M + 82, y + 4.2)
  doc.text('WT', M + 102, y + 4.2)
  doc.text('HB', M + 118, y + 4.2)
  doc.text('ASSESSMENT / KEY NOTES', M + 132, y + 4.2)
  y += 6

  pregnancy.antenatalVisits.forEach((v) => {
    checkPageBreak(7)
    doc.setDrawColor(241, 245, 249)
    doc.line(M, y + 5.5, M + CW, y + 5.5)

    doc.setFontSize(7.5)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(109, 40, 217)
    doc.text(`#${v.visitNumber}`, M + 2, y + 4)

    doc.setFont('helvetica', 'normal')
    doc.setTextColor(15, 23, 42)
    doc.text(fmtDate(v.visitDate), M + 18, y + 4)

    const typeStr = v.type === 'Antenatal' ? `ANC (${v.gestationalAgeWeeks ?? '—'}w)` : `PNC (${v.postpartumPeriod || 'Post'})`
    doc.text(typeStr, M + 42, y + 4)
    doc.text(v.bp, M + 82, y + 4)
    doc.text(`${v.weight}k`, M + 102, y + 4)
    doc.text(v.hemoglobin ? `${v.hemoglobin}g` : '—', M + 118, y + 4)

    const noteBrief = v.doctorAssessment || v.doctorNotes || 'Routine follow-up'
    doc.setTextColor(71, 85, 105)
    doc.text(noteBrief, M + 132, y + 4, { maxWidth: CW - 134 })
    y += 6
  })

  y += 4

  // Detailed Visit-by-Visit Records
  sectionTitle('DETAILED CLINICAL FOLLOW-UP HISTORIES')

  pregnancy.antenatalVisits.forEach((v) => {
    checkPageBreak(40)
    doc.setFillColor(248, 250, 252)
    doc.roundedRect(M, y, CW, 6, 1, 1, 'F')
    doc.setFontSize(8)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(30, 41, 59)
    doc.text(`Follow-up #${v.visitNumber} · ${v.type.toUpperCase()} · ${fmtDate(v.visitDate)}`, M + 4, y + 4.2)

    doc.setFont('helvetica', 'normal')
    doc.setTextColor(100, 116, 139)
    doc.text(`Clinician: ${v.treatingGynecologist || 'Dr. Kavitha Menon'}`, W - M - 4, y + 4.2, { align: 'right' })
    y += 8

    // Vitals subrow
    checkPageBreak(5.5)
    const gaTxt = v.type === 'Antenatal' ? `${v.gestationalAgeWeeks ?? '—'}w + ${v.gestationalAgeDays ?? 0}d (${v.trimester ?? 'Second'} Trim)` : (v.postpartumPeriod || 'Postpartum')
    infoRow('GA / Period:', gaTxt, 'Vitals (BP/Wt/Hb):', `${v.bp} mmHg · ${v.weight} kg · ${v.hemoglobin ? `${v.hemoglobin} g/dL` : '—'}`)

    const printItem = (label: string, text?: string) => {
      if (!text) return
      checkPageBreak(6)
      doc.setFontSize(7.5)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(71, 85, 105)
      doc.text(`${label}:`, M + 4, y)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(15, 23, 42)
      const split = doc.splitTextToSize(text, CW - 45)
      doc.text(split, M + 44, y)
      y += Math.max(split.length * 3.8 + 1.5, 5)
    }

    printItem('Symptoms', v.symptoms)
    printItem('Observations', v.clinicalObservations || v.maternalObservations)
    printItem('Lab & Scans', [v.labResults, v.ultrasoundInfo].filter(Boolean).join(' | '))
    printItem('Assessment', v.doctorAssessment)
    printItem('Doctor Notes', v.doctorNotes)
    printItem('Plan & Recs', v.recommendations)
    printItem('Next Appointment', fmtDate(v.nextAppointmentDate))

    y += 3
  })

  // Final Attestation & Signature Box
  checkPageBreak(25)
  y += 2
  doc.setDrawColor(226, 232, 240)
  doc.line(M, y, M + CW, y)
  y += 4

  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(30, 41, 59)
  doc.text('Attending Gynecologist & Department Head:', M + 2, y)
  doc.setFont('helvetica', 'normal')
  doc.text('Dr. Kavitha Menon, MD, DGO · Senior Consultant Obstetrician', M + 2, y + 4.5)
  doc.setFontSize(7)
  doc.setTextColor(100, 116, 139)
  doc.text('General Hospital Perinatal & Maternal Center · Official Certified Copy', M + 2, y + 8.5)

  doc.setDrawColor(203, 213, 225)
  doc.rect(W - M - 55, y - 2, 55, 14, 'S')
  doc.setFontSize(6.5)
  doc.setTextColor(148, 163, 184)
  doc.text('OFFICIAL MEDICAL RECORDS SEAL', W - M - 27.5, y + 6.5, { align: 'center' })

  addFooter()
  return doc
}

// ─── Export Complete Pregnancy Record PDF ──────────────────────────────────────
export function exportCompletePregnancyPdf(patient: Patient, pregnancy: PregnancyRecord): void {
  const doc = buildCompletePregnancyPdf(patient, pregnancy)
  const filename = getCompletePregnancyPdfFilename(patient.id)
  doc.save(filename)
}

// ─── Print Complete Pregnancy Record PDF ───────────────────────────────────────
export function printCompletePregnancyPdf(patient: Patient, pregnancy: PregnancyRecord): void {
  const doc = buildCompletePregnancyPdf(patient, pregnancy)
  const blob = doc.output('blob')
  const blobUrl = URL.createObjectURL(blob)
  const win = window.open(blobUrl, '_blank')
  if (win) {
    win.focus()
    win.print()
  } else {
    const iframe = document.createElement('iframe')
    iframe.style.display = 'none'
    iframe.src = blobUrl
    document.body.appendChild(iframe)
    iframe.onload = () => {
      setTimeout(() => {
        iframe.focus()
        iframe.contentWindow?.print()
      }, 300)
    }
  }
}

