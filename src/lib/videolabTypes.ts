export type EmployeeStatus = 'Active' | 'Blocked' | 'On Leave';

export interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  phone: string;
  email: string;
  joining: string;
  status: EmployeeStatus;
  salary: number;
  salaryType: string;
  initials: string;
  hue: number;
  pcId: string | null;
  shift: string;
  experience: number;
  rating: number;
  attendancePct: number;
  tasksCompleted: number;
  checkedIn: boolean;
  location: string;
}

export interface Client {
  id: string;
  name: string;
  contact: string;
  phone: string;
  email: string;
  event: string;
  eventDate: string;
  city: string;
  budget: number;
  projects: number;
  since: string;
  source: string;
}

export type PriorityLevel = 'Critical' | 'High' | 'Medium' | 'Low';
export type ProjectStatus = 'In Progress' | 'Completed' | 'Review' | 'On Hold';

export interface Project {
  id: string;
  name: string;
  clientId: string;
  client: string;
  event: string;
  eventDate: string;
  deadline: string;
  priority: PriorityLevel;
  status: ProjectStatus;
  progress: number;
  budget: number;
  category: string;
  team: number;
  tasksTotal: number;
  tasksDone: number;
}

export type TaskStatus =
  | 'Assigned'
  | 'In Progress'
  | 'In Review'
  | 'Completed'
  | 'Overdue'
  | 'On Hold';

export interface StudioTask {
  id: string;
  projectId: string;
  project: string;
  title: string;
  assigneeId: string;
  assignee: string;
  category: string;
  priority: PriorityLevel;
  deadline: string;
  estHours: number;
  actualHours: number;
  status: TaskStatus;
  instructions: string;
  reference: string;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  note?: string;
  output?: string;
}

export type DeviceStatus = 'Approved' | 'Pending' | 'Blocked' | 'Revoked';

export interface Device {
  id: string;
  name: string;
  assetTag: string;
  assignedToId: string | null;
  assignedTo: string;
  status: DeviceStatus;
  lastConnected: string;
  ip: string;
  os: string;
  cpu: string;
  ram: string;
  gpu: string;
  approvedOn: string | null;
}

export type LeaveStatus = 'Pending' | 'Approved' | 'Rejected';

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employee: string;
  type: string;
  from: string;
  to: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  appliedOn: string;
}

export type PayrollStatus = 'Paid' | 'Processing' | 'Pending';

export interface PayrollRecord {
  id: string;
  employeeId: string;
  employee: string;
  month: string;
  base: number;
  bonus: number;
  advance: number;
  deduction: number;
  net: number;
  status: PayrollStatus;
  paidOn: string | null;
}

export type AttendanceStatus = 'Present' | 'Late' | 'Half Day' | 'Absent' | 'On Leave';

export interface AttendanceRecord {
  id: string;
  date: string;
  employeeId: string;
  employee: string;
  department: string;
  checkIn: string;
  checkOut: string;
  officeHours: number;
  status: AttendanceStatus;
  location: string;
  workSummary: string;
}

export type BreakStatus = 'Within Limit' | 'Over Limit' | 'Active';

export interface BreakRecord {
  id: string;
  date: string;
  employeeId: string;
  employee: string;
  startTime: string;
  endTime: string;
  durationMin: number;
  allowanceMin: number;
  extraMin: number;
  status: BreakStatus;
  note: string;
}

export interface AuditEntry {
  id: string;
  user: string;
  role: string;
  action: string;
  entity: string;
  oldValue: string;
  newValue: string;
  reason: string;
  time: string;
}

export interface StudioNotification {
  id: string;
  kind:
    | 'overdue'
    | 'leave'
    | 'attendance'
    | 'inactivity'
    | 'device'
    | 'task'
    | 'lock'
    | 'project'
    | 'system';
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  screen?: string;
}

export interface ActivityEvent {
  id: string;
  actor: string;
  action: string;
  target: string;
  time: string;
  kind: string;
}

export interface ToastMessage {
  id: number;
  kind: 'ok' | 'info' | 'warn' | 'err';
  title: string;
  detail?: string;
}

export type SheetTabName =
  | 'Employees'
  | 'Clients'
  | 'Projects'
  | 'Tasks'
  | 'Attendance'
  | 'Breaks'
  | 'Payroll'
  | 'Leave'
  | 'Devices'
  | 'AuditLogs';

export interface StudioDatabaseSnapshot {
  employees: Employee[];
  clients: Client[];
  projects: Project[];
  tasks: StudioTask[];
  attendance: AttendanceRecord[];
  breaks: BreakRecord[];
  payroll: PayrollRecord[];
  leaves: LeaveRequest[];
  devices: Device[];
  audit: AuditEntry[];
}

export interface GoogleSheetsConnectionState {
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  autoSync: boolean;
  connectedAt: string | null;
  lastSyncedAt: string | null;
  lastSyncSummary: string | null;
  syncing: boolean;
  syncError: string | null;
}

export interface ConfirmDialogRequest {
  title: string;
  description: string;
  affectedItems?: string[];
  confirmLabel?: string;
  tone?: 'gold' | 'danger' | 'navy';
  onConfirm: () => Promise<void> | void;
}
