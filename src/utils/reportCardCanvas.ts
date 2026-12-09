import { AttendanceRow, ReportConfig } from '../types';
import { computeStats, formatReadableDate } from './whatsappFormatter';

const FONT_STACK = '"Plus Jakarta Sans", "DM Sans", "Noto Sans Devanagari", system-ui, sans-serif';
const MONO_STACK = '"JetBrains Mono", ui-monospace, monospace';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function renderReportCardCanvas(
  rows: AttendanceRow[],
  config: ReportConfig
): HTMLCanvasElement {
  let filteredRows =
    config.departmentFilter && config.departmentFilter !== 'ALL'
      ? rows.filter((r) => r.department === config.departmentFilter)
      : rows;

  if (config.staffFilter && config.staffFilter !== 'ALL') {
    filteredRows = filteredRows.filter((r) => r.name === config.staffFilter);
  }

  const stats = computeStats(filteredRows);
  const isHi = config.messageLanguage === 'hi';

  const absentRows = filteredRows.filter((r) => r.status === 'absent');
  const leaveRows = filteredRows.filter((r) => r.status === 'leave');
  const halfDayRows = filteredRows.filter((r) => r.status === 'half-day');
  const workRows = filteredRows
    .filter(
      (r) =>
        (r.status === 'present' || r.status === 'late' || r.status === 'half-day') &&
        (r.workReport.trim().length > 0 || r.workCount.trim().length > 0 || r.extraFields.length > 0)
    )
    .slice(0, 14);

  const buildWorkSummaryText = (row: AttendanceRow): string => {
    const parts: string[] = [];
    if (row.workCount.trim()) parts.push(`[${row.workCount.trim()}]`);
    if (row.workReport.trim()) parts.push(row.workReport.trim());
    if (row.extraFields.length > 0) {
      parts.push(row.extraFields.map((ef) => `${ef.label}: ${ef.value}`).join(' · '));
    }
    return parts.join(' ');
  };

  const width = 960;
  const padX = 48;
  const contentWidth = width - padX * 2;
  const dpr = 2;

  // Measure dynamic height first with an offscreen canvas context
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;
  mCtx.font = `400 18px ${FONT_STACK}`;

  let totalHeight = 176; // Header band
  totalHeight += 156; // KPI summary grid + progress bar

  if (absentRows.length > 0 || leaveRows.length > 0 || halfDayRows.length > 0) {
    totalHeight += 54; // Section title
    const exceptionItems = [
      ...absentRows.map((r) => ({ tag: isHi ? 'एब्सेंट' : 'ABSENT', row: r })),
      ...leaveRows.map((r) => ({ tag: isHi ? 'छुट्टी' : 'LEAVE', row: r })),
      ...halfDayRows.map((r) => ({ tag: isHi ? 'हाफ डे' : 'HALF DAY', row: r })),
    ];
    for (const item of exceptionItems) {
      const text = `${item.row.name}${item.row.department ? ` (${item.row.department})` : ''}${
        item.row.workReport ? ` — ${item.row.workReport}` : ''
      }`;
      const wrapped = wrapText(mCtx, text, contentWidth - 130);
      totalHeight += wrapped.length * 26 + 14;
    }
    totalHeight += 20;
  }

  if (workRows.length > 0 && config.format !== 'summary-absent') {
    totalHeight += 58; // Section title
    for (const row of workRows) {
      const timeStr =
        config.includeTimings && (row.inTime || row.outTime)
          ? `  ·  ${row.inTime || '--'} – ${row.outTime || '--'}`
          : '';
      const headingText = `${row.name}${row.department ? ` (${row.department})` : ''}${timeStr}`;
      mCtx.font = `600 18px ${FONT_STACK}`;
      const headLines = wrapText(mCtx, headingText, contentWidth - 36);
      mCtx.font = `400 17px ${FONT_STACK}`;
      const bodyLines = wrapText(mCtx, buildWorkSummaryText(row), contentWidth - 36);
      totalHeight += headLines.length * 24 + bodyLines.length * 24 + 22;
    }
  }

  if (config.customNote.trim()) {
    mCtx.font = `400 17px ${FONT_STACK}`;
    const noteLines = wrapText(mCtx, config.customNote.trim(), contentWidth - 32);
    totalHeight += 50 + noteLines.length * 24 + 20;
  }

  totalHeight += 76; // Footer

  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = totalHeight * dpr;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(dpr, dpr);

  // Canvas Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, totalHeight);

  // Top Header Band (Deep Slate)
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, width, 168);

  // Subtle top accent line
  ctx.fillStyle = '#15803D';
  ctx.fillRect(0, 0, width, 6);

  // Header Title
  const title =
    config.staffFilter && config.staffFilter !== 'ALL'
      ? `${config.staffFilter} — ${config.companyName.trim() || 'Daily Report'}`
      : config.companyName.trim() || 'Daily Attendance & Work Report';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 30px ${FONT_STACK}`;
  ctx.fillText(title, padX, 64, contentWidth - 180);

  // Subtitle + Date
  const subtitle = isHi ? 'डेली हाजिरी और वर्क रिपोर्ट' : 'Daily Attendance & Work Report';
  const dateLabel = formatReadableDate(config.reportDate, config.messageLanguage);
  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 17px ${FONT_STACK}`;
  const deptSuffix =
    config.departmentFilter && config.departmentFilter !== 'ALL'
      ? `  ·  ${config.departmentFilter}`
      : '';
  ctx.fillText(`${subtitle}${deptSuffix}`, padX, 100);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = `500 16px ${FONT_STACK}`;
  ctx.fillText(dateLabel, padX, 132);

  // Right Attendance Rate Callout inside Header
  ctx.textAlign = 'right';
  ctx.fillStyle = '#4ADE80';
  ctx.font = `700 44px ${MONO_STACK}`;
  ctx.fillText(`${stats.attendanceRate}%`, width - padX, 92);

  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 14px ${FONT_STACK}`;
  ctx.fillText(isHi ? 'हाजिरी प्रतिशत' : 'ATTENDANCE', width - padX, 122);
  ctx.textAlign = 'left';

  // KPI Strip
  let y = 196;
  const kpis = [
    { label: isHi ? 'कुल स्टाफ' : 'Total Staff', value: String(stats.total), color: '#0F172A' },
    {
      label: isHi ? 'प्रेजेंट' : 'Present',
      value: String(stats.present + stats.late),
      color: '#15803D',
    },
    { label: isHi ? 'एब्सेंट' : 'Absent', value: String(stats.absent), color: '#DC2626' },
    { label: isHi ? 'हाफ डे' : 'Half Day', value: String(stats.halfDay), color: '#D97706' },
    { label: isHi ? 'छुट्टी' : 'On Leave', value: String(stats.leave), color: '#475569' },
  ];

  drawRoundedRect(ctx, padX, y, contentWidth, 94, 12);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const colW = contentWidth / kpis.length;
  kpis.forEach((kpi, idx) => {
    const cx = padX + idx * colW + 22;
    if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(padX + idx * colW, y + 16);
      ctx.lineTo(padX + idx * colW, y + 78);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.fillStyle = '#64748B';
    ctx.font = `500 14px ${FONT_STACK}`;
    ctx.fillText(kpi.label, cx, y + 36);

    ctx.fillStyle = kpi.color;
    ctx.font = `700 30px ${MONO_STACK}`;
    ctx.fillText(kpi.value, cx, y + 74);
  });

  // Attendance Progress Bar
  y += 110;
  drawRoundedRect(ctx, padX, y, contentWidth, 10, 5);
  ctx.fillStyle = '#E2E8F0';
  ctx.fill();

  const barFillW = Math.max(
    stats.attendanceRate > 0 ? 12 : 0,
    Math.round((contentWidth * stats.attendanceRate) / 100)
  );
  if (barFillW > 0) {
    drawRoundedRect(ctx, padX, y, barFillW, 10, 5);
    ctx.fillStyle = '#15803D';
    ctx.fill();
  }

  y += 42;

  // Exceptions Section (Absent / Leave / Half-Day)
  if (absentRows.length > 0 || leaveRows.length > 0 || halfDayRows.length > 0) {
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 18px ${FONT_STACK}`;
    ctx.fillText(
      isHi ? 'एब्सेंट, छुट्टी और हाफ डे' : 'Absent, Leave & Half-Day Summary',
      padX,
      y
    );
    y += 14;

    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(width - padX, y);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.stroke();
    y += 26;

    const exceptionItems = [
      ...absentRows.map((r) => ({ tag: isHi ? 'एब्सेंट' : 'ABSENT', color: '#DC2626', row: r })),
      ...leaveRows.map((r) => ({ tag: isHi ? 'छुट्टी' : 'LEAVE', color: '#475569', row: r })),
      ...halfDayRows.map((r) => ({ tag: isHi ? 'हाफ डे' : 'HALF DAY', color: '#D97706', row: r })),
    ];

    for (const item of exceptionItems) {
      ctx.fillStyle = item.color;
      ctx.font = `700 13px ${MONO_STACK}`;
      ctx.fillText(item.tag, padX, y);

      const text = `${item.row.name}${item.row.department ? ` (${item.row.department})` : ''}${
        item.row.workReport ? ` — ${item.row.workReport}` : ''
      }`;
      ctx.fillStyle = '#1E293B';
      ctx.font = `400 17px ${FONT_STACK}`;
      const lines = wrapText(ctx, text, contentWidth - 130);
      lines.forEach((line, li) => {
        ctx.fillText(line, padX + 115, y + li * 25);
      });
      y += lines.length * 25 + 14;
    }
    y += 18;
  }

  // Daily Work Report Section
  if (workRows.length > 0 && config.format !== 'summary-absent') {
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 18px ${FONT_STACK}`;
    ctx.fillText(
      isHi
        ? `डेली वर्क रिपोर्ट (${workRows.length})`
        : `Daily Work Report (${workRows.length})`,
      padX,
      y
    );
    y += 14;

    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(width - padX, y);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.stroke();
    y += 28;

    workRows.forEach((row, idx) => {
      ctx.fillStyle = '#94A3B8';
      ctx.font = `600 15px ${MONO_STACK}`;
      ctx.fillText(`${String(idx + 1).padStart(2, '0')}.`, padX, y);

      const timeStr =
        config.includeTimings && (row.inTime || row.outTime)
          ? `  ·  ${row.inTime || '--'} – ${row.outTime || '--'}`
          : '';
      const headingText = `${row.name}${row.department ? ` (${row.department})` : ''}${timeStr}`;

      ctx.fillStyle = '#0F172A';
      ctx.font = `600 17px ${FONT_STACK}`;
      const headLines = wrapText(ctx, headingText, contentWidth - 42);
      headLines.forEach((line, li) => {
        ctx.fillText(line, padX + 40, y + li * 24);
      });
      y += headLines.length * 24;

      ctx.fillStyle = '#475569';
      ctx.font = `400 16px ${FONT_STACK}`;
      const bodyLines = wrapText(ctx, buildWorkSummaryText(row), contentWidth - 42);
      bodyLines.forEach((line, li) => {
        ctx.fillText(line, padX + 40, y + li * 23);
      });
      y += bodyLines.length * 23 + 18;
    });
  }

  // Optional Note
  if (config.customNote.trim()) {
    y += 4;
    ctx.font = `400 16px ${FONT_STACK}`;
    const noteLines = wrapText(ctx, config.customNote.trim(), contentWidth - 36);
    const boxH = 34 + noteLines.length * 24 + 14;
    drawRoundedRect(ctx, padX, y, contentWidth, boxH, 10);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = `600 14px ${FONT_STACK}`;
    ctx.fillText(isHi ? 'विशेष नोट' : 'Remarks', padX + 18, y + 26);

    ctx.fillStyle = '#334155';
    ctx.font = `400 16px ${FONT_STACK}`;
    noteLines.forEach((line, li) => {
      ctx.fillText(line, padX + 18, y + 52 + li * 24);
    });
    y += boxH + 16;
  }

  // Footer
  const footerY = totalHeight - 44;
  ctx.beginPath();
  ctx.moveTo(padX, footerY - 18);
  ctx.lineTo(width - padX, footerY - 18);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = `500 14px ${FONT_STACK}`;
  const sig = config.footerSignature.trim() || 'ReportDesk — Daily Attendance & Work Report';
  ctx.fillText(sig, padX, footerY + 8);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 13px ${MONO_STACK}`;
  ctx.fillText(config.reportDate, width - padX, footerY + 8);
  ctx.textAlign = 'left';

  return canvas;
}
