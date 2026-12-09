import { AttendanceRow, MessageLanguage, ReportConfig } from '../types';
import { computeDurationLabel } from './excelParser';

export interface AttendanceStats {
  total: number;
  present: number;
  late: number;
  absent: number;
  halfDay: number;
  leave: number;
  effectivePresent: number;
  attendanceRate: number;
}

export function computeStats(rows: AttendanceRow[]): AttendanceStats {
  const total = rows.length;
  let present = 0;
  let late = 0;
  let absent = 0;
  let halfDay = 0;
  let leave = 0;

  for (const row of rows) {
    if (row.status === 'present') present++;
    else if (row.status === 'late') late++;
    else if (row.status === 'absent') absent++;
    else if (row.status === 'half-day') halfDay++;
    else if (row.status === 'leave') leave++;
  }

  const effectivePresent = present + late + halfDay * 0.5;
  const attendanceRate = total > 0 ? Math.round((effectivePresent / total) * 100) : 0;

  return {
    total,
    present,
    late,
    absent,
    halfDay,
    leave,
    effectivePresent,
    attendanceRate,
  };
}

export function formatReadableDate(dateStr: string, lang: MessageLanguage): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
  const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
  if (lang === 'hi') {
    return dateObj.toLocaleDateString('hi-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      weekday: 'long',
    });
  }
  return dateObj.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    weekday: 'short',
  });
}

const MSG_DICT: Record<
  MessageLanguage,
  {
    headerTag: string;
    individualTag: string;
    date: string;
    dept: string;
    staff: string;
    status: string;
    inTime: string;
    outTime: string;
    duration: string;
    workCount: string;
    summaryTitle: string;
    total: string;
    present: string;
    late: string;
    absent: string;
    halfDay: string;
    leave: string;
    rate: string;
    presentListTitle: string;
    halfDayListTitle: string;
    absentListTitle: string;
    leaveListTitle: string;
    workReportTitle: string;
    noteTitle: string;
    lateTag: string;
    halfDayTag: string;
    statusMap: Record<AttendanceRow['status'], string>;
  }
> = {
  hi: {
    headerTag: 'डेली हाजिरी और वर्क रिपोर्ट',
    individualTag: 'व्यक्तिगत डेली वर्क रिपोर्ट',
    date: 'तारीख',
    dept: 'विभाग',
    staff: 'स्टाफ',
    status: 'स्थिति',
    inTime: 'इन टाइम',
    outTime: 'आउट टाइम',
    duration: 'कुल समय',
    workCount: 'काम की मात्रा',
    summaryTitle: 'आज का सारांश',
    total: 'कुल स्टाफ',
    present: 'प्रेजेंट (उपस्थित)',
    late: 'लेट',
    absent: 'एब्सेंट (अनुपस्थित)',
    halfDay: 'हाफ डे',
    leave: 'छुट्टी (Leave)',
    rate: 'हाजिरी प्रतिशत',
    presentListTitle: 'प्रेजेंट स्टाफ',
    halfDayListTitle: 'हाफ डे स्टाफ',
    absentListTitle: 'एब्सेंट स्टाफ',
    leaveListTitle: 'छुट्टी पर',
    workReportTitle: 'डेली वर्क रिपोर्ट',
    noteTitle: 'विशेष नोट',
    lateTag: 'लेट',
    halfDayTag: 'हाफ डे',
    statusMap: {
      present: 'प्रेजेंट',
      absent: 'एब्सेंट',
      'half-day': 'हाफ डे',
      leave: 'छुट्टी',
      late: 'लेट',
    },
  },
  hinglish: {
    headerTag: 'Daily Attendance & Work Report',
    individualTag: 'Individual Daily Work Report',
    date: 'Date',
    dept: 'Department',
    staff: 'Staff',
    status: 'Status',
    inTime: 'In Time',
    outTime: 'Out Time',
    duration: 'Duration',
    workCount: 'Work Output',
    summaryTitle: 'Aaj Ka Summary',
    total: 'Total Staff',
    present: 'Present',
    late: 'Late',
    absent: 'Absent',
    halfDay: 'Half Day',
    leave: 'Leave',
    rate: 'Attendance',
    presentListTitle: 'Present Staff',
    halfDayListTitle: 'Half Day Staff',
    absentListTitle: 'Absent Staff',
    leaveListTitle: 'On Leave',
    workReportTitle: 'Daily Work Report',
    noteTitle: 'Note',
    lateTag: 'Late',
    halfDayTag: 'Half Day',
    statusMap: {
      present: 'Present',
      absent: 'Absent',
      'half-day': 'Half Day',
      leave: 'Leave',
      late: 'Late',
    },
  },
  en: {
    headerTag: 'Daily Attendance & Work Report',
    individualTag: 'Staff Daily Work Report',
    date: 'Date',
    dept: 'Department',
    staff: 'Staff',
    status: 'Status',
    inTime: 'In Time',
    outTime: 'Out Time',
    duration: 'Hours',
    workCount: 'Work Output',
    summaryTitle: 'Attendance Summary',
    total: 'Total Staff',
    present: 'Present',
    late: 'Late',
    absent: 'Absent',
    halfDay: 'Half Day',
    leave: 'On Leave',
    rate: 'Attendance Rate',
    presentListTitle: 'Present Staff',
    halfDayListTitle: 'Half Day',
    absentListTitle: 'Absent Staff',
    leaveListTitle: 'On Leave',
    workReportTitle: 'Daily Work Report',
    noteTitle: 'Remarks',
    lateTag: 'Late',
    halfDayTag: 'Half Day',
    statusMap: {
      present: 'Present',
      absent: 'Absent',
      'half-day': 'Half Day',
      leave: 'On Leave',
      late: 'Late',
    },
  },
};

function formatRowWorkDetail(row: AttendanceRow): string {
  const parts: string[] = [];
  if (row.workCount.trim()) parts.push(`[${row.workCount.trim()}]`);
  if (row.workReport.trim()) parts.push(row.workReport.trim());
  if (row.extraFields.length > 0) {
    const extrasStr = row.extraFields.map((ef) => `${ef.label}: ${ef.value}`).join(' · ');
    if (extrasStr) parts.push(`(${extrasStr})`);
  }
  return parts.join(' ');
}

export function generateWhatsAppMessage(rows: AttendanceRow[], config: ReportConfig): string {
  let filteredRows =
    config.departmentFilter && config.departmentFilter !== 'ALL'
      ? rows.filter((r) => r.department === config.departmentFilter)
      : rows;

  const isSingleStaff = Boolean(config.staffFilter && config.staffFilter !== 'ALL');
  if (isSingleStaff) {
    filteredRows = filteredRows.filter((r) => r.name === config.staffFilter);
  }

  const d = MSG_DICT[config.messageLanguage];
  const e = config.includeEmojis;
  const lines: string[] = [];
  const title = config.companyName.trim() || 'Team Daily Report';

  // Dedicated Individual Staff Daily Report Format when a single staff member is selected
  if (isSingleStaff) {
    const primary = filteredRows[0];
    lines.push(`${e ? '👤 ' : ''}*${config.staffFilter}* — ${title}`);
    lines.push(`_${d.individualTag}_`);
    lines.push(
      `${e ? '📅 ' : ''}${d.date}: *${formatReadableDate(config.reportDate, config.messageLanguage)}*`
    );
    if (primary?.department) {
      lines.push(`${d.dept}: *${primary.department}*`);
    }
    lines.push('━━━━━━━━━━━━━━━━━━━━');

    if (primary) {
      lines.push(`• ${d.status}: *${d.statusMap[primary.status]}*`);
      if (primary.inTime || primary.outTime) {
        const dur = computeDurationLabel(primary.inTime, primary.outTime);
        lines.push(
          `• ${d.inTime} / ${d.outTime}: *${primary.inTime || '--'} to ${primary.outTime || '--'}*${
            dur ? ` (${dur})` : ''
          }`
        );
      }

      const workOutputs = filteredRows.map((r) => r.workCount.trim()).filter(Boolean);
      if (workOutputs.length > 0) {
        lines.push(`• ${d.workCount}: *${workOutputs.join(' · ')}*`);
      }

      lines.push('');
      lines.push(`${e ? '📋 ' : ''}*${d.workReportTitle}:*`);
      filteredRows.forEach((row, idx) => {
        const prefix = filteredRows.length > 1 ? `${idx + 1}. ` : '• ';
        const mainWork = row.workReport.trim() || d.statusMap[row.status];
        const qtyPrefix = filteredRows.length > 1 && row.workCount.trim() ? `[${row.workCount.trim()}] ` : '';
        lines.push(`${prefix}${qtyPrefix}${mainWork}`);
        row.extraFields.forEach((ef) => {
          lines.push(`   - ${ef.label}: ${ef.value}`);
        });
      });
    }

    if (config.customNote.trim()) {
      lines.push('');
      lines.push(`${e ? '📌 ' : ''}*${d.noteTitle}:* ${config.customNote.trim()}`);
    }
    if (config.footerSignature.trim()) {
      lines.push('');
      lines.push(`_${config.footerSignature.trim()}_`);
    }
    return lines.join('\n');
  }

  // Standard All-Staff Unified Daily Report
  const stats = computeStats(filteredRows);

  lines.push(`${e ? '🏢 ' : ''}*${title}*`);
  lines.push(`_${d.headerTag}_`);
  lines.push(
    `${e ? '📅 ' : ''}${d.date}: *${formatReadableDate(config.reportDate, config.messageLanguage)}*`
  );
  if (config.departmentFilter && config.departmentFilter !== 'ALL') {
    lines.push(`${d.dept}: *${config.departmentFilter}*`);
  }
  lines.push('━━━━━━━━━━━━━━━━━━━━');

  const showSummary = config.includeSummary && config.format !== 'work-only';
  if (showSummary) {
    lines.push(`${e ? '📊 ' : ''}*${d.summaryTitle}*`);
    lines.push(`• ${d.total}: *${stats.total}*`);
    lines.push(
      `• ${d.present}: *${stats.present + stats.late}*${stats.late > 0 ? ` (${d.late}: ${stats.late})` : ''}`
    );
    lines.push(`• ${d.absent}: *${stats.absent}*`);
    if (stats.halfDay > 0) {
      lines.push(`• ${d.halfDay}: *${stats.halfDay}*`);
    }
    if (stats.leave > 0) {
      lines.push(`• ${d.leave}: *${stats.leave}*`);
    }
    lines.push(`• ${d.rate}: *${stats.attendanceRate}%*`);
  }

  const fullPresentRows = filteredRows.filter(
    (r) => r.status === 'present' || r.status === 'late'
  );
  const halfDayRows = filteredRows.filter((r) => r.status === 'half-day');
  const absentRows = filteredRows.filter((r) => r.status === 'absent');
  const leaveRows = filteredRows.filter((r) => r.status === 'leave');
  const workingRows = [...fullPresentRows, ...halfDayRows];

  if (config.format === 'full' && config.includePresentList) {
    if (fullPresentRows.length > 0) {
      lines.push('');
      lines.push(`${e ? '✅ ' : ''}*${d.presentListTitle} (${fullPresentRows.length}):*`);
      fullPresentRows.forEach((row, idx) => {
        const deptPart = row.department ? ` (${row.department})` : '';
        const tagPart = row.status === 'late' ? ` [${d.lateTag}]` : '';
        const timePart =
          config.includeTimings && (row.inTime || row.outTime)
            ? ` — ${row.inTime || '--'} to ${row.outTime || '--'}`
            : '';
        lines.push(`${idx + 1}. ${row.name}${deptPart}${tagPart}${timePart}`);
      });
    }

    if (halfDayRows.length > 0) {
      lines.push('');
      lines.push(`${e ? '🌗 ' : ''}*${d.halfDayListTitle} (${halfDayRows.length}):*`);
      halfDayRows.forEach((row, idx) => {
        const deptPart = row.department ? ` (${row.department})` : '';
        const timePart =
          config.includeTimings && (row.inTime || row.outTime)
            ? ` — ${row.inTime || '--'} to ${row.outTime || '--'}`
            : '';
        lines.push(`${idx + 1}. ${row.name}${deptPart}${timePart}`);
      });
    }
  }

  if (config.format !== 'work-only' && config.includeAbsentList) {
    if (absentRows.length > 0) {
      lines.push('');
      lines.push(`${e ? '❌ ' : ''}*${d.absentListTitle} (${absentRows.length}):*`);
      absentRows.forEach((row, idx) => {
        const deptPart = row.department ? ` (${row.department})` : '';
        const reasonPart = row.workReport ? ` — ${row.workReport}` : '';
        lines.push(`${idx + 1}. ${row.name}${deptPart}${reasonPart}`);
      });
    }
    if (leaveRows.length > 0) {
      lines.push('');
      lines.push(`${e ? '🗓️ ' : ''}*${d.leaveListTitle} (${leaveRows.length}):*`);
      leaveRows.forEach((row, idx) => {
        const deptPart = row.department ? ` (${row.department})` : '';
        const reasonPart = row.workReport ? ` — ${row.workReport}` : '';
        lines.push(`${idx + 1}. ${row.name}${deptPart}${reasonPart}`);
      });
    }
  }

  const showWork =
    config.format === 'work-only' || (config.format === 'full' && config.includeWorkDetails);
  if (showWork) {
    const workRows = workingRows.filter((r) => formatRowWorkDetail(r).length > 0);
    if (workRows.length > 0) {
      lines.push('');
      lines.push(`${e ? '📋 ' : ''}*${d.workReportTitle}:*`);
      workRows.forEach((row, idx) => {
        const deptPart = row.department ? ` (${row.department})` : '';
        const timePart =
          config.includeTimings && (row.inTime || row.outTime)
            ? ` [${row.inTime || '--'}-${row.outTime || '--'}]`
            : '';
        const detailText = formatRowWorkDetail(row);
        lines.push(`${idx + 1}. *${row.name}*${deptPart}${timePart}: ${detailText}`);
      });
    }
  }

  if (config.customNote.trim()) {
    lines.push('');
    lines.push(`${e ? '📌 ' : ''}*${d.noteTitle}:* ${config.customNote.trim()}`);
  }

  if (config.footerSignature.trim()) {
    lines.push('');
    lines.push(`_${config.footerSignature.trim()}_`);
  }

  return lines.join('\n');
}

export function normalizeWhatsAppPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

export function buildWhatsAppUrl(message: string, phone?: string): string {
  const encoded = encodeURIComponent(message);
  const cleanPhone = phone ? normalizeWhatsAppPhone(phone) : '';
  if (cleanPhone) {
    return `https://wa.me/${cleanPhone}?text=${encoded}`;
  }
  return `https://api.whatsapp.com/send?text=${encoded}`;
}

export function buildIndividualFollowUpUrl(
  row: AttendanceRow,
  reportDate: string,
  lang: MessageLanguage
): string {
  const cleanPhone = normalizeWhatsAppPhone(row.phone);
  if (!cleanPhone) return '';

  let msg = '';
  if (row.status === 'absent') {
    msg =
      lang === 'hi'
        ? `नमस्ते ${row.name}, आज (${reportDate}) आपकी हाजिरी एब्सेंट दर्ज हुई है। कृपया कारण बताएं।`
        : `Hi ${row.name}, you are marked Absent today (${reportDate}). Please share an update.`;
  } else {
    msg =
      lang === 'hi'
        ? `नमस्ते ${row.name}, आज (${reportDate}) की आपकी डेली वर्क रिपोर्ट प्राप्त हुई: "${row.workReport || 'उपस्थित'}"। धन्यवाद।`
        : `Hi ${row.name}, received your daily work update for ${reportDate}: "${row.workReport || 'Present'}". Thanks.`;
  }
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
}
