import { jsPDF } from 'jspdf';
import type { InspectionReport } from '../types/safety';

async function loadImageAsDataUrl(
  url: string
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxW = 900;
        let w = img.naturalWidth || img.width;
        let h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve(null);
          return;
        }
        if (w > maxW) {
          h = Math.round((h * maxW) / w);
          w = maxW;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.82),
          width: w,
          height: h,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function getSimpleRiskLabel(severity: string): string {
  if (severity === 'Critical') return 'HIGH RISK — Stop Work Now';
  if (severity === 'High') return 'MEDIUM RISK — Fix Today';
  return 'LOW RISK — Caution';
}

export async function downloadInspectionPdf(report: InspectionReport): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 16;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 18) {
      doc.addPage();
      y = 16;
    }
  };

  const modeLabel =
    report.mode === 'image' ? 'Photo' : report.mode === 'video' ? 'Video' : 'Scenario';

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('SYNCDD Labs — SiteGuard Safety Report', margin, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  const countryPrefix = report.country ? `Country: ${report.country}  |  ` : '';
  const roleSuffix = report.inspectorRole ? `  |  Role: ${report.inspectorRole}` : '';
  doc.text(
    `${countryPrefix}${modeLabel} Check${roleSuffix}  |  Date: ${new Date(report.createdAt).toLocaleString()}  |  Zone: ${report.siteZone}`,
    margin,
    20
  );

  y = 36;

  // Risk Level Banner
  const isStopWork = report.stopWorkRequired;
  const bannerText = isStopWork
    ? `RISK LEVEL: ${report.overallRisk.toUpperCase()} — STOP WORK NOW. ${report.stopWorkReason || 'Fix critical issues before work continues.'}`
    : `RISK LEVEL: ${report.overallRisk.toUpperCase()} — Fix the safety issues listed below.`;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  const bannerLines = doc.splitTextToSize(bannerText, contentWidth - 8);
  const bannerHeight = bannerLines.length * 4.8 + 7;

  if (isStopWork) {
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(252, 165, 165);
    doc.setTextColor(185, 28, 28);
  } else {
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(253, 230, 138);
    doc.setTextColor(146, 64, 14);
  }
  doc.roundedRect(margin, y, contentWidth, bannerHeight, 2, 2, 'FD');
  doc.text(bannerLines, margin + 4, y + 6);
  y += bannerHeight + 5;

  if (report.executiveSummary) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    const summaryLines = doc.splitTextToSize(report.executiveSummary, contentWidth);
    ensureSpace(summaryLines.length * 4.5 + 4);
    doc.text(summaryLines, margin, y);
    y += summaryLines.length * 4.5 + 4;
  }

  if ((report.requiredPpe ?? []).length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    const ppeText = `Required Gear (PPE): ${(report.requiredPpe ?? []).join('  ·  ')}`;
    const ppeLines = doc.splitTextToSize(ppeText, contentWidth);
    ensureSpace(ppeLines.length * 4.4 + 4);
    doc.text(ppeLines, margin, y);
    y += ppeLines.length * 4.4 + 5;
  }

  // Embed inspected photo if present
  if (report.mode === 'image' && report.mediaPreviewUrl) {
    const imgInfo = await loadImageAsDataUrl(report.mediaPreviewUrl);
    if (imgInfo) {
      const maxImgW = 85;
      const maxImgH = 60;
      const ratio = Math.min(maxImgW / imgInfo.width, maxImgH / imgInfo.height);
      const drawW = imgInfo.width * ratio;
      const drawH = imgInfo.height * ratio;
      ensureSpace(drawH + 10);
      doc.setDrawColor(226, 232, 240);
      doc.rect(margin, y, drawW, drawH);
      doc.addImage(imgInfo.dataUrl, 'JPEG', margin, y, drawW, drawH);
      y += drawH + 8;
    }
  }

  // 1. What Is Done Correct
  ensureSpace(18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(21, 128, 61);
  doc.text('1. What Is Done Correct', margin, y);
  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const safeList =
    (report.compliantObservations ?? []).length > 0
      ? report.compliantObservations
      : ['No safe practices clearly verified in this view.'];
  safeList.forEach((item) => {
    const lines = doc.splitTextToSize(`• ${item}`, contentWidth);
    ensureSpace(lines.length * 4.5 + 2);
    doc.text(lines, margin, y);
    y += lines.length * 4.5;
  });
  y += 5;

  // 2. What Is Not Done & How To Do It
  ensureSpace(16);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`2. What Is Not Done & How To Do It (${report.hazards.length})`, margin, y);
  y += 6;

  report.hazards.forEach((hazard, index) => {
    const num = String(index + 1).padStart(2, '0');
    const titleText = `${num}. ${hazard.title}`;
    const obsLines = doc.splitTextToSize(`What is not done: ${hazard.description}`, contentWidth - 8);
    const fixLines = doc.splitTextToSize(`How to do it: ${hazard.correctiveAction}`, contentWidth - 8);
    const cardHeight = 12 + obsLines.length * 4.3 + fixLines.length * 4.3 + 8;

    ensureSpace(cardHeight + 4);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, y, contentWidth, cardHeight, 1.5, 1.5, 'FD');

    let cy = y + 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(titleText, margin + 4, cy);

    cy += 5;
    doc.setFontSize(8.5);
    if (hazard.severity === 'Critical') doc.setTextColor(185, 28, 28);
    else if (hazard.severity === 'High') doc.setTextColor(194, 65, 12);
    else doc.setTextColor(180, 83, 9);
    doc.text(
      `${getSimpleRiskLabel(hazard.severity)}  ·  Status: ${hazard.status}${
        hazard.timestampLabel ? `  ·  Video @ ${hazard.timestampLabel}` : ''
      }`,
      margin + 4,
      cy
    );

    cy += 5.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text(obsLines, margin + 4, cy);
    cy += obsLines.length * 4.3 + 2;

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(fixLines, margin + 4, cy);

    y += cardHeight + 4;
  });

  // 3. Rule References
  if (report.hazards.length > 0) {
    ensureSpace(22);
    y += 3;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text('Rule References', margin, y);
    y += 4.5;
    if (report.standardFramework) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      const fwLines = doc.splitTextToSize(`Framework: ${report.standardFramework}`, contentWidth);
      doc.text(fwLines, margin, y);
      y += fwLines.length * 4 + 2;
    } else {
      y += 1.5;
    }

    report.hazards.forEach((hazard, index) => {
      const num = String(index + 1).padStart(2, '0');
      const refHead = `${num}. ${hazard.title} — ${hazard.regulationRef}`;
      const detailText =
        hazard.regulationDetail ||
        `Applies to ${hazard.category} under ${hazard.regulationRef}.`;
      const headLines = doc.splitTextToSize(refHead, contentWidth);
      const detailLines = doc.splitTextToSize(detailText, contentWidth);

      ensureSpace(headLines.length * 4.5 + detailLines.length * 4.2 + 6);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(headLines, margin, y);
      y += headLines.length * 4.4;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(detailLines, margin, y);
      y += detailLines.length * 4.2 + 3.5;
    });
  }

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `SiteGuard Safety Report  ·  Page ${p} of ${totalPages}`,
      margin,
      pageHeight - 8
    );
  }

  const safeZone = report.siteZone
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30);
  doc.save(`safety-report-${safeZone || report.id}.pdf`);
}
