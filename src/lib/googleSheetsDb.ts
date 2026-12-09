import * as XLSX from 'xlsx';
import type {
  AttendanceRecord,
  AttendanceStatus,
  AuditEntry,
  BreakRecord,
  BreakStatus,
  Client,
  Device,
  DeviceStatus,
  Employee,
  EmployeeStatus,
  LeaveRequest,
  LeaveStatus,
  PayrollRecord,
  PayrollStatus,
  PriorityLevel,
  Project,
  ProjectStatus,
  SheetTabName,
  StudioDatabaseSnapshot,
  StudioTask,
  TaskStatus,
} from './videolabTypes';

export const STUDIO_SHEET_TABS: SheetTabName[] = [
  'Employees',
  'Clients',
  'Projects',
  'Tasks',
  'Attendance',
  'Breaks',
  'Payroll',
  'Leave',
  'Devices',
  'AuditLogs',
];

const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

export function parseSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return '';
}

export function buildSpreadsheetUrl(spreadsheetId: string): string {
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
}

async function sheetsRequest<T>(
  url: string,
  accessToken: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let msg = `Google Sheets API error (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error?.message) {
        msg = errBody.error.message;
      }
    } catch {
      // ignore json parse error
    }
    if (res.status === 401) {
      throw new Error('Google session expired. Please click "Sign in with Google" to reconnect.');
    }
    throw new Error(msg);
  }

  return (await res.json()) as T;
}

// ---------- SERIALIZERS (Entity -> 2D Spreadsheet Matrix) ----------

const HEADERS: Record<SheetTabName, string[]> = {
  Employees: [
    'ID',
    'Name',
    'Role',
    'Department',
    'Phone',
    'Email',
    'Joining',
    'Status',
    'Salary (INR)',
    'Salary Type',
    'PC ID',
    'Shift',
    'Experience (Yrs)',
    'Rating',
    'Attendance %',
    'Tasks Completed',
    'Checked In',
    'Location',
  ],
  Clients: [
    'ID',
    'Client Name',
    'Contact Person',
    'Phone',
    'Email',
    'Event',
    'Event Date',
    'City',
    'Budget (INR)',
    'Projects',
    'Since',
    'Source',
  ],
  Projects: [
    'ID',
    'Project Name',
    'Client ID',
    'Client',
    'Event',
    'Event Date',
    'Deadline',
    'Priority',
    'Status',
    'Progress %',
    'Budget (INR)',
    'Category',
    'Team Size',
    'Tasks Total',
    'Tasks Done',
  ],
  Tasks: [
    'ID',
    'Project ID',
    'Project',
    'Title',
    'Assignee ID',
    'Assignee',
    'Category',
    'Priority',
    'Deadline',
    'Est Hours',
    'Actual Hours',
    'Status',
    'Instructions',
    'Reference URL',
    'Created At',
    'Started At',
    'Completed At',
    'Output Note',
  ],
  Attendance: [
    'ID',
    'Date',
    'Employee ID',
    'Employee',
    'Department',
    'Check In',
    'Check Out',
    'Office Hours',
    'Status',
    'Location',
    'Daily Work Summary',
  ],
  Breaks: [
    'ID',
    'Date',
    'Employee ID',
    'Employee',
    'Start Time',
    'End Time',
    'Duration (Min)',
    'Allowance (Min)',
    'Extra (Min)',
    'Status',
    'Note',
  ],
  Payroll: [
    'ID',
    'Employee ID',
    'Employee',
    'Month',
    'Base (INR)',
    'Bonus (INR)',
    'Advance (INR)',
    'Deduction (INR)',
    'Net Payable (INR)',
    'Status',
    'Paid On',
  ],
  Leave: [
    'ID',
    'Employee ID',
    'Employee',
    'Leave Type',
    'From',
    'To',
    'Days',
    'Reason',
    'Status',
    'Applied On',
  ],
  Devices: [
    'ID',
    'Workstation Name',
    'Asset Tag',
    'Assigned To ID',
    'Assigned To',
    'Status',
    'Last Connected',
    'IP Address',
    'OS',
    'CPU',
    'RAM',
    'GPU',
    'Approved On',
  ],
  AuditLogs: [
    'ID',
    'User',
    'Role',
    'Action',
    'Entity',
    'Old Value',
    'New Value',
    'Reason',
    'Timestamp',
  ],
};

export function serializeTab(
  tab: SheetTabName,
  snapshot: StudioDatabaseSnapshot
): (string | number | boolean)[][] {
  const header = HEADERS[tab];
  switch (tab) {
    case 'Employees':
      return [
        header,
        ...snapshot.employees.map((e) => [
          e.id,
          e.name,
          e.role,
          e.department,
          e.phone,
          e.email,
          e.joining,
          e.status,
          e.salary,
          e.salaryType,
          e.pcId ?? '',
          e.shift,
          e.experience,
          e.rating,
          e.attendancePct,
          e.tasksCompleted,
          e.checkedIn ? 'Yes' : 'No',
          e.location,
        ]),
      ];
    case 'Clients':
      return [
        header,
        ...snapshot.clients.map((c) => [
          c.id,
          c.name,
          c.contact,
          c.phone,
          c.email,
          c.event,
          c.eventDate,
          c.city,
          c.budget,
          c.projects,
          c.since,
          c.source,
        ]),
      ];
    case 'Projects':
      return [
        header,
        ...snapshot.projects.map((p) => [
          p.id,
          p.name,
          p.clientId,
          p.client,
          p.event,
          p.eventDate,
          p.deadline,
          p.priority,
          p.status,
          p.progress,
          p.budget,
          p.category,
          p.team,
          p.tasksTotal,
          p.tasksDone,
        ]),
      ];
    case 'Tasks':
      return [
        header,
        ...snapshot.tasks.map((t) => [
          t.id,
          t.projectId,
          t.project,
          t.title,
          t.assigneeId,
          t.assignee,
          t.category,
          t.priority,
          t.deadline,
          t.estHours,
          t.actualHours,
          t.status,
          t.instructions,
          t.reference,
          t.createdAt,
          t.startedAt ?? '',
          t.completedAt ?? '',
          t.note ?? t.output ?? '',
        ]),
      ];
    case 'Attendance':
      return [
        header,
        ...snapshot.attendance.map((a) => [
          a.id,
          a.date,
          a.employeeId,
          a.employee,
          a.department,
          a.checkIn,
          a.checkOut,
          a.officeHours,
          a.status,
          a.location,
          a.workSummary,
        ]),
      ];
    case 'Breaks':
      return [
        header,
        ...snapshot.breaks.map((b) => [
          b.id,
          b.date,
          b.employeeId,
          b.employee,
          b.startTime,
          b.endTime,
          b.durationMin,
          b.allowanceMin,
          b.extraMin,
          b.status,
          b.note,
        ]),
      ];
    case 'Payroll':
      return [
        header,
        ...snapshot.payroll.map((p) => [
          p.id,
          p.employeeId,
          p.employee,
          p.month,
          p.base,
          p.bonus,
          p.advance,
          p.deduction,
          p.net,
          p.status,
          p.paidOn ?? '',
        ]),
      ];
    case 'Leave':
      return [
        header,
        ...snapshot.leaves.map((l) => [
          l.id,
          l.employeeId,
          l.employee,
          l.type,
          l.from,
          l.to,
          l.days,
          l.reason,
          l.status,
          l.appliedOn,
        ]),
      ];
    case 'Devices':
      return [
        header,
        ...snapshot.devices.map((d) => [
          d.id,
          d.name,
          d.assetTag,
          d.assignedToId ?? '',
          d.assignedTo,
          d.status,
          d.lastConnected,
          d.ip,
          d.os,
          d.cpu,
          d.ram,
          d.gpu,
          d.approvedOn ?? '',
        ]),
      ];
    case 'AuditLogs':
      return [
        header,
        ...snapshot.audit.map((a) => [
          a.id,
          a.user,
          a.role,
          a.action,
          a.entity,
          a.oldValue,
          a.newValue,
          a.reason,
          a.time,
        ]),
      ];
  }
}

// ---------- GOOGLE SHEETS API OPERATIONS ----------

export async function createStudioSpreadsheet(
  accessToken: string,
  title = 'VIDEOLAB Studio Database'
): Promise<{ spreadsheetId: string; title: string; url: string }> {
  const payload = {
    properties: { title },
    sheets: STUDIO_SHEET_TABS.map((tabTitle, index) => ({
      properties: {
        title: tabTitle,
        index,
        gridProperties: { frozenRowCount: 1 },
      },
    })),
  };

  const created = await sheetsRequest<{
    spreadsheetId: string;
    properties: { title: string };
    spreadsheetUrl?: string;
  }>(SHEETS_API_BASE, accessToken, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return {
    spreadsheetId: created.spreadsheetId,
    title: created.properties?.title || title,
    url: created.spreadsheetUrl || buildSpreadsheetUrl(created.spreadsheetId),
  };
}

export async function inspectSpreadsheet(
  accessToken: string,
  spreadsheetId: string
): Promise<{ title: string; existingTabs: string[] }> {
  const meta = await sheetsRequest<{
    properties: { title: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  }>(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}?fields=properties.title,sheets.properties.title`,
    accessToken
  );

  return {
    title: meta.properties?.title || 'VIDEOLAB Google Sheet',
    existingTabs: (meta.sheets || [])
      .map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t)),
  };
}

export async function ensureStudioTabs(
  accessToken: string,
  spreadsheetId: string
): Promise<{ title: string; createdTabs: string[]; existingTabs: string[] }> {
  const info = await inspectSpreadsheet(accessToken, spreadsheetId);
  const missing = STUDIO_SHEET_TABS.filter((tab) => !info.existingTabs.includes(tab));

  if (missing.length > 0) {
    await sheetsRequest(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missing.map((title) => ({
            addSheet: {
              properties: {
                title,
                gridProperties: { frozenRowCount: 1 },
              },
            },
          })),
        }),
      }
    );
  }

  return {
    title: info.title,
    createdTabs: missing,
    existingTabs: [...info.existingTabs, ...missing],
  };
}

export async function syncTabsToGoogleSheet(
  accessToken: string,
  spreadsheetId: string,
  snapshot: StudioDatabaseSnapshot,
  tabs: SheetTabName[] = STUDIO_SHEET_TABS
): Promise<{ tabsSynced: number; totalRows: number }> {
  await ensureStudioTabs(accessToken, spreadsheetId);

  // Clear target tab ranges first so deleted/shortened tables never leave stale trailing rows
  await sheetsRequest(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchClear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        ranges: tabs.map((tab) => `'${tab}'!A1:Z5000`),
      }),
    }
  );

  let totalRows = 0;
  const data = tabs.map((tab) => {
    const values = serializeTab(tab, snapshot);
    totalRows += Math.max(0, values.length - 1);
    return {
      range: `'${tab}'!A1`,
      majorDimension: 'ROWS',
      values,
    };
  });

  await sheetsRequest(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data,
      }),
    }
  );

  return { tabsSynced: tabs.length, totalRows };
}

function toNum(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const cleaned = String(v ?? '').replace(/[₹,\s%]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

function toStr(v: unknown, fallback = ''): string {
  return v === undefined || v === null ? fallback : String(v).trim();
}

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'VL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function hueFromName(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % 360;
  }
  return hash;
}

export async function pullDatabaseFromGoogleSheet(
  accessToken: string,
  spreadsheetId: string
): Promise<{ title: string; data: Partial<StudioDatabaseSnapshot>; tabsLoaded: string[] }> {
  const info = await inspectSpreadsheet(accessToken, spreadsheetId);
  const readableTabs = STUDIO_SHEET_TABS.filter((tab) => info.existingTabs.includes(tab));

  if (readableTabs.length === 0) {
    return { title: info.title, data: {}, tabsLoaded: [] };
  }

  const query = readableTabs
    .map((tab) => `ranges=${encodeURIComponent(`'${tab}'!A1:Z5000`)}`)
    .join('&');

  const res = await sheetsRequest<{
    valueRanges?: Array<{ range?: string; values?: string[][] }>;
  }>(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchGet?${query}`,
    accessToken
  );

  const partial: Partial<StudioDatabaseSnapshot> = {};
  const tabsLoaded: string[] = [];

  (res.valueRanges || []).forEach((vr, idx) => {
    const tab = readableTabs[idx];
    const rows = (vr.values || []).slice(1).filter((r) => r.some((cell) => toStr(cell) !== ''));
    if (rows.length === 0) return;
    tabsLoaded.push(tab);

    switch (tab) {
      case 'Employees':
        partial.employees = rows.map((r, i): Employee => {
          const name = toStr(r[1], `Staff ${i + 1}`);
          return {
            id: toStr(r[0], `VL-2026-${String(i + 1).padStart(3, '0')}`),
            name,
            role: toStr(r[2], 'Video Editor'),
            department: toStr(r[3], 'Editing'),
            phone: toStr(r[4]),
            email: toStr(r[5]),
            joining: toStr(r[6], new Date().toISOString().slice(0, 10)),
            status: (['Active', 'Blocked', 'On Leave'].includes(toStr(r[7]))
              ? toStr(r[7])
              : 'Active') as EmployeeStatus,
            salary: toNum(r[8], 25000),
            salaryType: toStr(r[9], 'Monthly'),
            initials: initialsFromName(name),
            hue: hueFromName(name),
            pcId: toStr(r[10]) || null,
            shift: toStr(r[11], '10:00 – 19:00'),
            experience: toNum(r[12], 1),
            rating: toNum(r[13], 4.5),
            attendancePct: toNum(r[14], 95),
            tasksCompleted: toNum(r[15], 0),
            checkedIn: ['yes', 'true', '1'].includes(toStr(r[16]).toLowerCase()),
            location: toStr(r[17], 'Surat HQ'),
          };
        });
        break;
      case 'Clients':
        partial.clients = rows.map((r, i): Client => ({
          id: toStr(r[0], `CL-${100 + i}`),
          name: toStr(r[1], `Client ${i + 1}`),
          contact: toStr(r[2], toStr(r[1])),
          phone: toStr(r[3]),
          email: toStr(r[4]),
          event: toStr(r[5], 'Wedding'),
          eventDate: toStr(r[6]),
          city: toStr(r[7], 'Surat'),
          budget: toNum(r[8], 0),
          projects: toNum(r[9], 1),
          since: toStr(r[10]),
          source: toStr(r[11], 'Direct'),
        }));
        break;
      case 'Projects':
        partial.projects = rows.map((r, i): Project => ({
          id: toStr(r[0], `PRJ-2026-${100 + i}`),
          name: toStr(r[1], `Project ${i + 1}`),
          clientId: toStr(r[2]),
          client: toStr(r[3]),
          event: toStr(r[4]),
          eventDate: toStr(r[5]),
          deadline: toStr(r[6]),
          priority: (['Critical', 'High', 'Medium', 'Low'].includes(toStr(r[7]))
            ? toStr(r[7])
            : 'Medium') as PriorityLevel,
          status: (['In Progress', 'Completed', 'Review', 'On Hold'].includes(toStr(r[8]))
            ? toStr(r[8])
            : 'In Progress') as ProjectStatus,
          progress: toNum(r[9], 0),
          budget: toNum(r[10], 0),
          category: toStr(r[11], 'Wedding Film'),
          team: toNum(r[12], 1),
          tasksTotal: toNum(r[13], 0),
          tasksDone: toNum(r[14], 0),
        }));
        break;
      case 'Tasks':
        partial.tasks = rows.map((r, i): StudioTask => ({
          id: toStr(r[0], `TSK-${1100 + i}`),
          projectId: toStr(r[1]),
          project: toStr(r[2]),
          title: toStr(r[3], `Task ${i + 1}`),
          assigneeId: toStr(r[4]),
          assignee: toStr(r[5]),
          category: toStr(r[6], 'Highlight Film'),
          priority: (['Critical', 'High', 'Medium', 'Low'].includes(toStr(r[7]))
            ? toStr(r[7])
            : 'Medium') as PriorityLevel,
          deadline: toStr(r[8]),
          estHours: toNum(r[9], 4),
          actualHours: toNum(r[10], 0),
          status: (['Assigned', 'In Progress', 'In Review', 'Completed', 'Overdue', 'On Hold'].includes(
            toStr(r[11])
          )
            ? toStr(r[11])
            : 'Assigned') as TaskStatus,
          instructions: toStr(r[12]),
          reference: toStr(r[13]),
          createdAt: toStr(r[14]),
          startedAt: toStr(r[15]) || null,
          completedAt: toStr(r[16]) || null,
          note: toStr(r[17]) || undefined,
        }));
        break;
      case 'Attendance':
        partial.attendance = rows.map((r, i): AttendanceRecord => ({
          id: toStr(r[0], `ATT-${100 + i}`),
          date: toStr(r[1], new Date().toISOString().slice(0, 10)),
          employeeId: toStr(r[2]),
          employee: toStr(r[3]),
          department: toStr(r[4], 'Editing'),
          checkIn: toStr(r[5], '10:00'),
          checkOut: toStr(r[6], '19:00'),
          officeHours: toNum(r[7], 8),
          status: (['Present', 'Late', 'Half Day', 'Absent', 'On Leave'].includes(toStr(r[8]))
            ? toStr(r[8])
            : 'Present') as AttendanceStatus,
          location: toStr(r[9], 'Surat HQ'),
          workSummary: toStr(r[10]),
        }));
        break;
      case 'Breaks':
        partial.breaks = rows.map((r, i): BreakRecord => ({
          id: toStr(r[0], `BRK-${100 + i}`),
          date: toStr(r[1], new Date().toISOString().slice(0, 10)),
          employeeId: toStr(r[2]),
          employee: toStr(r[3]),
          startTime: toStr(r[4], '13:00'),
          endTime: toStr(r[5], '13:45'),
          durationMin: toNum(r[6], 45),
          allowanceMin: toNum(r[7], 60),
          extraMin: toNum(r[8], 0),
          status: (['Within Limit', 'Over Limit', 'Active'].includes(toStr(r[9]))
            ? toStr(r[9])
            : 'Within Limit') as BreakStatus,
          note: toStr(r[10]),
        }));
        break;
      case 'Payroll':
        partial.payroll = rows.map((r, i): PayrollRecord => ({
          id: toStr(r[0], `SAL-${100 + i}`),
          employeeId: toStr(r[1]),
          employee: toStr(r[2]),
          month: toStr(r[3], 'October 2026'),
          base: toNum(r[4], 0),
          bonus: toNum(r[5], 0),
          advance: toNum(r[6], 0),
          deduction: toNum(r[7], 0),
          net: toNum(r[8], 0),
          status: (['Paid', 'Processing', 'Pending'].includes(toStr(r[9]))
            ? toStr(r[9])
            : 'Processing') as PayrollStatus,
          paidOn: toStr(r[10]) || null,
        }));
        break;
      case 'Leave':
        partial.leaves = rows.map((r, i): LeaveRequest => ({
          id: toStr(r[0], `LV-${100 + i}`),
          employeeId: toStr(r[1]),
          employee: toStr(r[2]),
          type: toStr(r[3], 'Casual Leave'),
          from: toStr(r[4]),
          to: toStr(r[5]),
          days: toNum(r[6], 1),
          reason: toStr(r[7]),
          status: (['Pending', 'Approved', 'Rejected'].includes(toStr(r[8]))
            ? toStr(r[8])
            : 'Pending') as LeaveStatus,
          appliedOn: toStr(r[9]),
        }));
        break;
      case 'Devices':
        partial.devices = rows.map((r, i): Device => ({
          id: toStr(r[0], `PC-VL-${String(i + 1).padStart(2, '0')}`),
          name: toStr(r[1]),
          assetTag: toStr(r[2]),
          assignedToId: toStr(r[3]) || null,
          assignedTo: toStr(r[4], '— Unassigned —'),
          status: (['Approved', 'Pending', 'Blocked', 'Revoked'].includes(toStr(r[5]))
            ? toStr(r[5])
            : 'Approved') as DeviceStatus,
          lastConnected: toStr(r[6]),
          ip: toStr(r[7]),
          os: toStr(r[8]),
          cpu: toStr(r[9]),
          ram: toStr(r[10]),
          gpu: toStr(r[11]),
          approvedOn: toStr(r[12]) || null,
        }));
        break;
      case 'AuditLogs':
        partial.audit = rows.map((r, i): AuditEntry => ({
          id: toStr(r[0], `AUD-${3500 + i}`),
          user: toStr(r[1], 'Umesh Bhai (Owner)'),
          role: toStr(r[2], 'Owner'),
          action: toStr(r[3]),
          entity: toStr(r[4]),
          oldValue: toStr(r[5]),
          newValue: toStr(r[6]),
          reason: toStr(r[7]),
          time: toStr(r[8]),
        }));
        break;
    }
  });

  return { title: info.title, data: partial, tabsLoaded };
}

// ---------- EXCEL & REPORT EXPORTERS ----------

export function exportStudioWorkbookXlsx(
  snapshot: StudioDatabaseSnapshot,
  filename = `VIDEOLAB_Studio_Report_${new Date().toISOString().slice(0, 10)}.xlsx`
) {
  const wb = XLSX.utils.book_new();
  for (const tab of STUDIO_SHEET_TABS) {
    const matrix = serializeTab(tab, snapshot);
    const ws = XLSX.utils.aoa_to_sheet(matrix);
    XLSX.utils.book_append_sheet(wb, ws, tab);
  }
  XLSX.writeFile(wb, filename);
}

export function exportTabCsv(
  tab: SheetTabName,
  snapshot: StudioDatabaseSnapshot,
  filename = `VIDEOLAB_${tab}_${new Date().toISOString().slice(0, 10)}.csv`
) {
  const matrix = serializeTab(tab, snapshot);
  const csv = matrix
    .map((row) =>
      row
        .map((cell) => {
          const text = String(cell ?? '');
          return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
        })
        .join(',')
    )
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function buildStudioWhatsAppSummary(snapshot: StudioDatabaseSnapshot): string {
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const present = snapshot.attendance.filter(
    (a) => a.status === 'Present' || a.status === 'Late' || a.status === 'Half Day'
  );
  const absentOrLeave = snapshot.attendance.filter(
    (a) => a.status === 'Absent' || a.status === 'On Leave'
  );
  const activeTasks = snapshot.tasks.filter((t) => t.status === 'In Progress');
  const overdueTasks = snapshot.tasks.filter((t) => t.status === 'Overdue');
  const completedTasks = snapshot.tasks.filter((t) => t.status === 'Completed');

  const lines: string[] = [
    `*VIDEOLAB Management Suite — Daily Studio Report*`,
    `Date: *${today}*`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `*Attendance Summary*`,
    `• Total Team: *${snapshot.employees.length}*`,
    `• Present Today: *${present.length}*`,
    `• Absent / On Leave: *${absentOrLeave.length}*`,
    `• Active Tasks: *${activeTasks.length}* | Completed: *${completedTasks.length}* | Overdue: *${overdueTasks.length}*`,
    ``,
    `*Daily Staff & Work Log:*`,
    ...present.map(
      (a, idx) =>
        `${idx + 1}. *${a.employee}* (${a.department}) [${a.checkIn}–${a.checkOut || 'Active'}] — ${a.workSummary || 'Studio editing bay'}`
    ),
  ];

  if (absentOrLeave.length > 0) {
    lines.push(
      ``,
      `*Absent / On Leave:*`,
      ...absentOrLeave.map((a, idx) => `${idx + 1}. ${a.employee} (${a.status})`)
    );
  }

  return lines.join('\n');
}
