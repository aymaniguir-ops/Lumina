// ================================================================
// LUMINA PDF REPORT GENERATOR
// Rapport professionnel avec score, vulnérabilités et remédiations
// ================================================================

import type { Scan, Vulnerability, ScanMetadata } from "@prisma/client"

type ScanWithRelations = Scan & {
  vulnerabilities: Vulnerability[]
  metadata:        ScanMetadata | null
  user:            { name: string | null; email: string | null }
}

const SEV_COLORS: Record<string, [number,number,number]> = {
  critical: [239, 68,  68 ],
  high:     [249, 115,  22],
  medium:   [234, 179,   8],
  low:      [ 34, 197,  94],
  info:     [100, 116, 139],
}

export async function generatePDF(scan: ScanWithRelations): Promise<Buffer> {
  // Dynamic import to avoid SSR issues
  const { jsPDF } = await import("jspdf")
  const autoTable  = (await import("jspdf-autotable")).default

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" })
  const W = 210, margin = 18
  let y = 0

  // ── Cover ──────────────────────────────────────────────
  doc.setFillColor(6, 6, 8)
  doc.rect(0, 0, W, 297, "F")

  // Accent line top
  doc.setFillColor(41, 151, 255)
  doc.rect(0, 0, W, 1.5, "F")

  // Logo text
  doc.setFont("helvetica", "bold")
  doc.setFontSize(22)
  doc.setTextColor(244, 244, 245)
  doc.text("LUMINA", margin, 28)

  doc.setFontSize(9)
  doc.setFont("helvetica", "normal")
  doc.setTextColor(113, 113, 122)
  doc.text("Cybersecurity Intelligence Report", margin, 36)

  // Score circle area
  const scoreColor = scan.score! >= 80 ? [34,197,94] : scan.score! >= 60 ? [234,179,8] : scan.score! >= 40 ? [249,115,22] : [239,68,68]
  doc.setFillColor(...(scoreColor as [number,number,number]))
  doc.circle(W - margin - 20, 28, 18, "F")
  doc.setTextColor(255,255,255)
  doc.setFontSize(16)
  doc.setFont("helvetica", "bold")
  doc.text(String(scan.score), W - margin - 20, 32, { align: "center" })
  doc.setFontSize(7)
  doc.setFont("helvetica", "normal")
  doc.text("/100", W - margin - 20, 38, { align: "center" })

  // Divider
  doc.setFillColor(28, 28, 34)
  doc.rect(margin, 44, W - margin*2, 0.5, "F")

  // Target info
  y = 54
  doc.setTextColor(244, 244, 245)
  doc.setFontSize(14)
  doc.setFont("helvetica", "bold")
  doc.text(scan.target, margin, y)

  y += 7
  doc.setFontSize(8.5)
  doc.setFont("helvetica", "normal")
  doc.setTextColor(113, 113, 122)
  doc.text([
    `Type: ${scan.targetType.toUpperCase()}`,
    `Scan ID: ${scan.id}`,
    `Date: ${new Date(scan.createdAt).toLocaleString("fr-FR")}`,
    `Durée: ${scan.duration ? (scan.duration/1000).toFixed(2) + "s" : "—"}`,
    `Analysé par: ${scan.user.name ?? scan.user.email ?? "Utilisateur Lumina"}`,
  ], margin, y, { lineHeightFactor: 1.6 })

  // ── Summary cards ──────────────────────────────────────
  y = 102
  const sevCounts = { critical: 0, high: 0, medium: 0, low: 0, info: 0 }
  scan.vulnerabilities.forEach(v => { (sevCounts as any)[v.severity]++ })

  doc.setFillColor(28, 28, 34)
  doc.roundedRect(margin, y, W - margin*2, 32, 3, 3, "F")

  const cardW = (W - margin*2) / 5
  Object.entries(sevCounts).forEach(([sev, count], i) => {
    const cx = margin + cardW*i + cardW/2
    const color = SEV_COLORS[sev]
    doc.setFillColor(...color)
    doc.circle(cx, y + 10, 8, "F")
    doc.setTextColor(255,255,255)
    doc.setFontSize(11)
    doc.setFont("helvetica","bold")
    doc.text(String(count), cx, y + 13.5, { align: "center" })
    doc.setFontSize(7)
    doc.setFont("helvetica","normal")
    doc.setTextColor(113,113,122)
    doc.text(sev.toUpperCase(), cx, y + 26, { align: "center" })
  })

  // ── Metadata ───────────────────────────────────────────
  if (scan.metadata) {
    y += 42
    doc.setTextColor(244,244,245)
    doc.setFontSize(11)
    doc.setFont("helvetica","bold")
    doc.text("Métadonnées de la cible", margin, y)

    y += 5
    const meta = scan.metadata
    const stack = meta.techStack ? JSON.parse(meta.techStack).join(", ") : "—"
    const rows = [
      ["IP",            meta.ip ?? "—"],
      ["Serveur",       meta.server ?? "—"],
      ["Code HTTP",     String(meta.statusCode ?? "—")],
      ["Temps réponse", meta.responseTime ? `${meta.responseTime}ms` : "—"],
      ["Stack détecté", stack],
      ["SSL/TLS",       meta.sslInfo ? (JSON.parse(meta.sslInfo as string)?.valid ? "✓ Valide" : "✗ Invalide") : "—"],
    ]

    autoTable(doc, {
      startY: y,
      head: [],
      body: rows,
      theme: "plain",
      styles: { textColor: [244,244,245], fontSize: 8.5, cellPadding: 2.5, fillColor: [13,13,16] },
      columnStyles: { 0: { textColor: [113,113,122], cellWidth: 38 }, 1: { cellWidth: 120 } },
      margin: { left: margin, right: margin },
    })
    y = (doc as any).lastAutoTable.finalY + 8
  }

  // ── Vulnerabilities ────────────────────────────────────
  const sorted = [...scan.vulnerabilities].sort((a, b) => {
    const order = ["critical","high","medium","low","info"]
    return order.indexOf(a.severity) - order.indexOf(b.severity)
  })

  doc.setTextColor(244,244,245)
  doc.setFontSize(11)
  doc.setFont("helvetica","bold")
  doc.text("Vulnérabilités détectées", margin, y)
  y += 4

  sorted.forEach((v, idx) => {
    const color = SEV_COLORS[v.severity]

    autoTable(doc, {
      startY: y,
      head: [[
        { content: `${idx+1}. ${v.title}`, colSpan: 2, styles: { fillColor: [13,13,16], textColor: [244,244,245], fontStyle: "bold", fontSize: 9 } },
      ]],
      body: [
        [{ content: "Sévérité", styles: { textColor: [113,113,122] } }, { content: v.severity.toUpperCase(), styles: { textColor: color } }],
        [{ content: "Catégorie", styles: { textColor: [113,113,122] } }, v.category],
        [{ content: "CVSS",     styles: { textColor: [113,113,122] } }, v.cvss ? String(v.cvss) : "—"],
        ...(v.cve ? [[{ content:"CVE", styles: { textColor: [113,113,122] } }, v.cve]] : []),
        [{ content: "Description", styles: { textColor: [113,113,122] } }, v.description],
        ...(v.evidence    ? [[{ content:"Preuve",     styles: { textColor: [113,113,122] } }, v.evidence]]    : []),
        [{ content: "Remédiation", styles: { textColor: [41,151,255] } }, v.remediation],
      ],
      theme: "plain",
      styles: { fontSize: 8, cellPadding: 2.5, fillColor: [13,13,16], textColor: [200,200,200], lineColor: [28,28,34], lineWidth: 0.3 },
      columnStyles: { 0: { cellWidth: 32 }, 1: { cellWidth: 126 } },
      margin: { left: margin, right: margin },
    })

    y = (doc as any).lastAutoTable.finalY + 4

    if (y > 260) { doc.addPage(); doc.setFillColor(6,6,8); doc.rect(0,0,W,297,"F"); y = 20 }
  })

  // ── Footer ─────────────────────────────────────────────
  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setFillColor(28,28,34)
    doc.rect(0, 289, W, 8, "F")
    doc.setTextColor(113,113,122)
    doc.setFontSize(7)
    doc.text("Lumina Security · Rapport confidentiel · lumina.ai", margin, 294)
    doc.text(`Page ${i}/${pages}`, W - margin, 294, { align: "right" })
  }

  return Buffer.from(doc.output("arraybuffer"))
}
