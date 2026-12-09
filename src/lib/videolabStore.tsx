import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import seedData from '../data/videolabSeed.json';
import {
  clearCachedToken,
  getAccessToken,
  googleSignIn,
  initAuth,
  logoutGoogle,
} from './googleAuth';
import {
  buildSpreadsheetUrl,
  createStudioSpreadsheet,
  inspectSpreadsheet,
  parseSpreadsheetId,
  pullDatabaseFromGoogleSheet,
  STUDIO_SHEET_TABS,
  syncTabsToGoogleSheet,
} from './googleSheetsDb';
import type {
  ActivityEvent,
  AttendanceRecord,
  AuditEntry,
  BreakRecord,
  Client,
  ConfirmDialogRequest,
  Device,
  DeviceStatus,
  Employee,
  GoogleSheetsConnectionState,
  LeaveRequest,
  LeaveStatus,
  PayrollRecord,
  PayrollStatus,
  Project,
  SheetTabName,
  StudioDatabaseSnapshot,
  StudioNotification,
  StudioTask,
  TaskStatus,
  ToastMessage,
} from './videolabTypes';

const STORAGE_KEY_DB = 'videolab_studio_db_v1';
const STORAGE_KEY_SHEET_META = 'videolab_sheets_meta_v1';

export const formatINR = (amount: number) => '₹' + Math.round(amount).toLocaleString('en-IN');

export const WEEKLY_PRODUCTIVITY = seedData.weeklyProductivity;
export const MONTHLY_TASKS = seedData.monthlyTasks;
export const ATTENDANCE_TREND = seedData.attendanceTrend;
export const PAYROLL_TREND = seedData.payrollTrend;
export const CATEGORY_SPLIT = seedData.categorySplit;
export const EDITOR_TIMELINE = seedData.editorTimeline;
export const APP_USAGE = seedData.appUsage;

function buildInitialAttendance(employees: Employee[], tasks: StudioTask[]): AttendanceRecord[] {
  const today = new Date().toISOString().slice(0, 10);
  const checkInTimes = [
    '09:58', '10:02', '09:54', '10:18', '—', '10:04', '10:09',
    '10:01', '10:26', '09:55', '10:06', '10:11', '09:59', '—',
  ];
  const checkOutTimes = [
    '19:02', '19:10', '18:55', '19:08', '—', '19:00', '18:45',
    '19:15', '18:50', '19:05', '19:12', '14:30', '19:04', '—',
  ];
  const hours = [8.5, 8.6, 8.4, 8.1, 0, 8.3, 7.9, 8.7, 7.7, 8.5, 8.4, 4.2, 8.5, 0];

  return employees.map((emp, idx) => {
    const activeTask = tasks.find((t) => t.assigneeId === emp.id && t.status === 'In Progress')
      || tasks.find((t) => t.assigneeId === emp.id);
    const ci = checkInTimes[idx % checkInTimes.length];
    const co = checkOutTimes[idx % checkOutTimes.length];
    let status: AttendanceRecord['status'] = 'Present';
    if (!emp.checkedIn && idx === 4) status = 'On Leave';
    else if (!emp.checkedIn && idx === 13) status = 'Absent';
    else if (idx === 11) status = 'Half Day';
    else if (ci > '10:15' && ci !== '—') status = 'Late';

    return {
      id: `ATT-${String(idx + 1).padStart(3, '0')}`,
      date: today,
      employeeId: emp.id,
      employee: emp.name,
      department: emp.department,
      checkIn: ci,
      checkOut: co,
      officeHours: hours[idx % hours.length],
      status,
      location: emp.location,
      workSummary: activeTask
        ? `${activeTask.title} (${activeTask.project})`
        : `${emp.role} — daily bay workflow`,
    };
  });
}

function buildInitialBreaks(employees: Employee[]): BreakRecord[] {
  const today = new Date().toISOString().slice(0, 10);
  const templates = [
    { start: '13:00', end: '13:48', dur: 48, note: 'Lunch break — Bay 04' },
    { start: '13:05', end: '14:02', dur: 57, note: 'Lunch break' },
    { start: '13:10', end: '14:24', dur: 74, note: 'Extended lunch + tea' },
    { start: '13:00', end: '13:55', dur: 55, note: 'Lunch break' },
    { start: '13:15', end: '14:32', dur: 77, note: 'Personal errand + lunch' },
    { start: '13:02', end: '13:50', dur: 48, note: 'Lunch break' },
    { start: '13:20', end: '14:15', dur: 55, note: 'Lunch break' },
    { start: '13:00', end: '13:58', dur: 58, note: 'Lunch break' },
  ];

  return employees.slice(0, 8).map((emp, idx) => {
    const t = templates[idx % templates.length];
    const extra = Math.max(0, t.dur - 60);
    return {
      id: `BRK-${String(idx + 1).padStart(3, '0')}`,
      date: today,
      employeeId: emp.id,
      employee: emp.name,
      startTime: t.start,
      endTime: t.end,
      durationMin: t.dur,
      allowanceMin: 60,
      extraMin: extra,
      status: extra > 0 ? 'Over Limit' : 'Within Limit',
      note: t.note,
    };
  });
}

function loadInitialSnapshot(): StudioDatabaseSnapshot {
  const defaultEmployees = seedData.employees as Employee[];
  const defaultClients = seedData.clients as Client[];
  const defaultProjects = seedData.projects as Project[];
  const defaultTasks = seedData.tasks as StudioTask[];
  const defaultDevices = seedData.devices as Device[];
  const defaultLeaves = seedData.leaves as LeaveRequest[];
  const defaultPayroll = seedData.breaks as PayrollRecord[];
  const defaultAudit = seedData.audit as AuditEntry[];

  const fallback: StudioDatabaseSnapshot = {
    employees: defaultEmployees,
    clients: defaultClients,
    projects: defaultProjects,
    tasks: defaultTasks,
    attendance: buildInitialAttendance(defaultEmployees, defaultTasks),
    breaks: buildInitialBreaks(defaultEmployees),
    payroll: defaultPayroll,
    leaves: defaultLeaves,
    devices: defaultDevices,
    audit: defaultAudit,
  };

  try {
    const saved = localStorage.getItem(STORAGE_KEY_DB);
    if (!saved) return fallback;
    const parsed = JSON.parse(saved) as Partial<StudioDatabaseSnapshot>;
    return {
      employees: parsed.employees?.length ? parsed.employees : fallback.employees,
      clients: parsed.clients?.length ? parsed.clients : fallback.clients,
      projects: parsed.projects?.length ? parsed.projects : fallback.projects,
      tasks: parsed.tasks?.length ? parsed.tasks : fallback.tasks,
      attendance: parsed.attendance?.length ? parsed.attendance : fallback.attendance,
      breaks: parsed.breaks?.length ? parsed.breaks : fallback.breaks,
      payroll: parsed.payroll?.length ? parsed.payroll : fallback.payroll,
      leaves: parsed.leaves?.length ? parsed.leaves : fallback.leaves,
      devices: parsed.devices?.length ? parsed.devices : fallback.devices,
      audit: parsed.audit?.length ? parsed.audit : fallback.audit,
    };
  } catch {
    return fallback;
  }
}

function loadInitialSheetMeta(): GoogleSheetsConnectionState {
  const defaults: GoogleSheetsConnectionState = {
    spreadsheetId: '',
    spreadsheetTitle: '',
    spreadsheetUrl: '',
    autoSync: true,
    connectedAt: null,
    lastSyncedAt: null,
    lastSyncSummary: null,
    syncing: false,
    syncError: null,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SHEET_META);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      spreadsheetId: parsed.spreadsheetId || '',
      spreadsheetTitle: parsed.spreadsheetTitle || '',
      spreadsheetUrl: parsed.spreadsheetUrl || '',
      autoSync: parsed.autoSync !== false,
      connectedAt: parsed.connectedAt || null,
      lastSyncedAt: parsed.lastSyncedAt || null,
      lastSyncSummary: parsed.lastSyncSummary || null,
    };
  } catch {
    return defaults;
  }
}

interface VideolabContextValue {
  // Data collections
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
  notifications: StudioNotification[];
  activity: ActivityEvent[];
  snapshot: StudioDatabaseSnapshot;

  // Mutations (all trigger optional Google Sheets sync confirmation when connected)
  addEmployee: (emp: Employee) => void;
  toggleEmployeeBlock: (id: string) => void;
  bulkEmployeeBlock: (ids: string[], block: boolean) => void;

  addClient: (client: Client) => void;

  addProject: (project: Project) => void;
  updateProjectProgress: (id: string, progress: number) => void;

  addTask: (task: StudioTask) => void;
  setTaskStatus: (id: string, status: TaskStatus, extra?: Partial<StudioTask>) => void;
  reassignTask: (id: string, assigneeId: string) => void;

  addAttendance: (record: AttendanceRecord) => void;
  updateAttendanceStatus: (id: string, status: AttendanceRecord['status']) => void;

  addBreak: (record: BreakRecord) => void;

  addPayroll: (record: PayrollRecord) => void;
  setPayrollStatus: (id: string, status: PayrollStatus) => void;

  applyLeave: (leave: LeaveRequest) => void;
  setLeaveStatus: (id: string, status: LeaveStatus) => void;

  setDeviceStatus: (ids: string[], status: DeviceStatus) => void;
  reassignDevice: (deviceId: string, employeeId: string | null) => void;

  markAllRead: () => void;
  markRead: (id: string) => void;

  globalLocked: boolean;
  setGlobalLocked: (locked: boolean, reason?: string) => void;
  logAudit: (action: string, entity: string, oldValue: string, newValue: string, reason: string) => void;

  // Editor Desktop live simulation state
  editorCheckedIn: boolean;
  setEditorCheckedIn: React.Dispatch<React.SetStateAction<boolean>>;
  editorOnBreak: boolean;
  setEditorOnBreak: React.Dispatch<React.SetStateAction<boolean>>;
  activeTaskId: string;
  setActiveTaskId: React.Dispatch<React.SetStateAction<string>>;
  taskTimerStart: number;
  setTaskTimerStart: React.Dispatch<React.SetStateAction<number>>;

  // Toasts & explicit confirmation dialog
  toasts: ToastMessage[];
  toast: (kind: ToastMessage['kind'], title: string, detail?: string) => void;
  dismissToast: (id: number) => void;
  confirmDialog: ConfirmDialogRequest | null;
  requestConfirm: (req: ConfirmDialogRequest) => void;
  closeConfirmDialog: () => void;

  // Google Auth + Google Sheets Live Database
  googleUser: User | null;
  googleAuthenticated: boolean;
  isSigningInGoogle: boolean;
  signInWithGoogle: () => Promise<boolean>;
  signOutGoogle: () => Promise<void>;
  sheets: GoogleSheetsConnectionState;
  setAutoSync: (enabled: boolean) => void;
  createAndConnectGoogleSheet: (title?: string) => void;
  connectExistingGoogleSheet: (urlOrId: string) => void;
  disconnectGoogleSheet: () => void;
  pushAllToGoogleSheets: () => void;
  syncSingleTabNow: (tab: SheetTabName, reasonLabel?: string) => void;
  pullFromGoogleSheets: () => Promise<void>;
  resetDemoData: () => void;
}

const VideolabContext = createContext<VideolabContextValue | null>(null);

export const useVideolab = () => {
  const ctx = useContext(VideolabContext);
  if (!ctx) throw new Error('useVideolab must be used within VideolabProvider');
  return ctx;
};

let toastSeq = 0;

export function VideolabProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadInitialSnapshot(), []);
  const [employees, setEmployees] = useState<Employee[]>(initial.employees);
  const [clients, setClients] = useState<Client[]>(initial.clients);
  const [projects, setProjects] = useState<Project[]>(initial.projects);
  const [tasks, setTasks] = useState<StudioTask[]>(initial.tasks);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(initial.attendance);
  const [breaks, setBreaks] = useState<BreakRecord[]>(initial.breaks);
  const [payroll, setPayroll] = useState<PayrollRecord[]>(initial.payroll);
  const [leaves, setLeaves] = useState<LeaveRequest[]>(initial.leaves);
  const [devices, setDevices] = useState<Device[]>(initial.devices);
  const [audit, setAudit] = useState<AuditEntry[]>(initial.audit);

  const [notifications, setNotifications] = useState<StudioNotification[]>(
    seedData.notifications as StudioNotification[]
  );
  const [activity, setActivity] = useState<ActivityEvent[]>(seedData.activity as ActivityEvent[]);
  const [globalLocked, setGlobalLockedState] = useState(false);

  const [editorCheckedIn, setEditorCheckedIn] = useState(true);
  const [editorOnBreak, setEditorOnBreak] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState('TSK-1042');
  const [taskTimerStart, setTaskTimerStart] = useState(() => Date.now() - 1000 * 60 * 90);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogRequest | null>(null);

  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [googleAuthenticated, setGoogleAuthenticated] = useState(false);
  const [isSigningInGoogle, setIsSigningInGoogle] = useState(false);
  const [sheets, setSheets] = useState<GoogleSheetsConnectionState>(loadInitialSheetMeta);

  const snapshot: StudioDatabaseSnapshot = useMemo(
    () => ({
      employees,
      clients,
      projects,
      tasks,
      attendance,
      breaks,
      payroll,
      leaves,
      devices,
      audit,
    }),
    [employees, clients, projects, tasks, attendance, breaks, payroll, leaves, devices, audit]
  );

  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const sheetsRef = useRef(sheets);
  sheetsRef.current = sheets;

  // Persist local copy to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_DB, JSON.stringify(snapshot));
    } catch {
      // ignore storage quota
    }
  }, [snapshot]);

  // Persist non-secret Google Sheet metadata (never tokens)
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_SHEET_META,
        JSON.stringify({
          spreadsheetId: sheets.spreadsheetId,
          spreadsheetTitle: sheets.spreadsheetTitle,
          spreadsheetUrl: sheets.spreadsheetUrl,
          autoSync: sheets.autoSync,
          connectedAt: sheets.connectedAt,
          lastSyncedAt: sheets.lastSyncedAt,
          lastSyncSummary: sheets.lastSyncSummary,
        })
      );
    } catch {
      // ignore
    }
  }, [
    sheets.spreadsheetId,
    sheets.spreadsheetTitle,
    sheets.spreadsheetUrl,
    sheets.autoSync,
    sheets.connectedAt,
    sheets.lastSyncedAt,
    sheets.lastSyncSummary,
  ]);

  // Initialize Firebase Auth listener
  useEffect(() => {
    const unsub = initAuth(
      (user) => {
        setGoogleUser(user);
        setGoogleAuthenticated(true);
      },
      (user) => {
        setGoogleUser(user);
        setGoogleAuthenticated(false);
      }
    );
    return () => unsub();
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (kind: ToastMessage['kind'], title: string, detail?: string) => {
      const id = ++toastSeq;
      setToasts((prev) => [...prev.slice(-2), { id, kind, title, detail }]);
      window.setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  const requestConfirm = useCallback((req: ConfirmDialogRequest) => {
    setConfirmDialog(req);
  }, []);

  const closeConfirmDialog = useCallback(() => {
    setConfirmDialog(null);
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setIsSigningInGoogle(true);
    try {
      const result = await googleSignIn();
      setGoogleUser(result.user);
      setGoogleAuthenticated(true);
      toast('ok', 'Signed in with Google', result.user.email || result.user.displayName || 'Google Sheets connected');
      return true;
    } catch (err: any) {
      toast('err', 'Google Sign-In failed', err?.message || 'Please allow popups and try again.');
      return false;
    } finally {
      setIsSigningInGoogle(false);
    }
  }, [toast]);

  const signOutGoogle = useCallback(async () => {
    await logoutGoogle();
    setGoogleUser(null);
    setGoogleAuthenticated(false);
    toast('info', 'Signed out of Google', 'In-memory Google Sheets session cleared.');
  }, [toast]);

  const executeSheetSync = useCallback(
    async (tabs: SheetTabName[], customSnapshot?: StudioDatabaseSnapshot) => {
      const token = getAccessToken();
      const s = sheetsRef.current;
      if (!token) {
        setGoogleAuthenticated(false);
        toast('warn', 'Google sign-in required', 'Click "Sign in with Google" to sync to Google Sheets.');
        return;
      }
      if (!s.spreadsheetId) {
        toast('warn', 'No Google Sheet linked', 'Create or link a Google Sheet in Settings first.');
        return;
      }

      setSheets((prev) => ({ ...prev, syncing: true, syncError: null }));
      try {
        const snap = customSnapshot || snapshotRef.current;
        const result = await syncTabsToGoogleSheet(token, s.spreadsheetId, snap, tabs);
        const now = new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
        const summary = `${result.totalRows} rows synced across ${result.tabsSynced} tab${result.tabsSynced > 1 ? 's' : ''}`;
        setSheets((prev) => ({
          ...prev,
          syncing: false,
          lastSyncedAt: now,
          lastSyncSummary: summary,
          syncError: null,
        }));
        toast('ok', 'Google Sheet updated', `${summary} (${tabs.join(', ')})`);
      } catch (err: any) {
        const msg = err?.message || 'Sync failed';
        if (msg.includes('expired')) {
          clearCachedToken();
          setGoogleAuthenticated(false);
        }
        setSheets((prev) => ({ ...prev, syncing: false, syncError: msg }));
        toast('err', 'Google Sheets sync error', msg);
      }
    },
    [toast]
  );

  // Prompts explicit user confirmation before writing updated tab(s) to Google Sheets
  const queueTabSyncConfirmation = useCallback(
    (tabs: SheetTabName[], actionDescription: string, updatedSnapshot: StudioDatabaseSnapshot) => {
      const s = sheetsRef.current;
      const token = getAccessToken();
      if (!s.spreadsheetId || !s.autoSync || !token) return;

      requestConfirm({
        title: `Auto-Fill Google Sheet (${tabs.join(', ')})?`,
        description: `${actionDescription} Confirm to update "${s.spreadsheetTitle || 'VIDEOLAB Studio Database'}" in Google Sheets.`,
        affectedItems: tabs.map((tab) => {
          const count =
            tab === 'Employees'
              ? updatedSnapshot.employees.length
              : tab === 'Clients'
                ? updatedSnapshot.clients.length
                : tab === 'Projects'
                  ? updatedSnapshot.projects.length
                  : tab === 'Tasks'
                    ? updatedSnapshot.tasks.length
                    : tab === 'Attendance'
                      ? updatedSnapshot.attendance.length
                      : tab === 'Breaks'
                        ? updatedSnapshot.breaks.length
                        : tab === 'Payroll'
                          ? updatedSnapshot.payroll.length
                          : tab === 'Leave'
                            ? updatedSnapshot.leaves.length
                            : tab === 'Devices'
                              ? updatedSnapshot.devices.length
                              : updatedSnapshot.audit.length;
          return `Tab "${tab}" — ${count} record${count === 1 ? '' : 's'}`;
        }),
        confirmLabel: 'Confirm & Update Sheet',
        tone: 'gold',
        onConfirm: () => executeSheetSync(tabs, updatedSnapshot),
      });
    },
    [executeSheetSync, requestConfirm]
  );

  const createAndConnectGoogleSheet = useCallback(
    (title = 'VIDEOLAB Studio Database') => {
      const token = getAccessToken();
      if (!token) {
        toast('warn', 'Sign in with Google first', 'Please authenticate with Google before creating a spreadsheet.');
        return;
      }
      requestConfirm({
        title: `Create "${title}" in Google Sheets?`,
        description:
          'This will create a new Google Spreadsheet in your Google account with 10 structured tabs and populate it with your current VIDEOLAB studio data.',
        affectedItems: STUDIO_SHEET_TABS.map((t) => `Create & populate "${t}" tab`),
        confirmLabel: 'Create & Populate Sheet',
        tone: 'gold',
        onConfirm: async () => {
          setSheets((prev) => ({ ...prev, syncing: true, syncError: null }));
          try {
            const created = await createStudioSpreadsheet(token, title);
            const result = await syncTabsToGoogleSheet(
              token,
              created.spreadsheetId,
              snapshotRef.current,
              STUDIO_SHEET_TABS
            );
            const now = new Date().toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });
            setSheets({
              spreadsheetId: created.spreadsheetId,
              spreadsheetTitle: created.title,
              spreadsheetUrl: created.url,
              autoSync: true,
              connectedAt: new Date().toISOString(),
              lastSyncedAt: now,
              lastSyncSummary: `${result.totalRows} rows initialized across 10 tabs`,
              syncing: false,
              syncError: null,
            });
            toast('ok', 'Google Sheet created & synced', `"${created.title}" is now your live studio database.`);
          } catch (err: any) {
            const msg = err?.message || 'Failed to create spreadsheet';
            setSheets((prev) => ({ ...prev, syncing: false, syncError: msg }));
            toast('err', 'Could not create Google Sheet', msg);
          }
        },
      });
    },
    [requestConfirm, toast]
  );

  const connectExistingGoogleSheet = useCallback(
    (urlOrId: string) => {
      const token = getAccessToken();
      if (!token) {
        toast('warn', 'Sign in with Google first', 'Sign in before linking a Google Sheet.');
        return;
      }
      const spreadsheetId = parseSpreadsheetId(urlOrId);
      if (!spreadsheetId) {
        toast('err', 'Invalid Google Sheet link', 'Paste a valid Google Sheets URL or Spreadsheet ID.');
        return;
      }

      setSheets((prev) => ({ ...prev, syncing: true, syncError: null }));
      inspectSpreadsheet(token, spreadsheetId)
        .then((meta) => {
          setSheets((prev) => ({ ...prev, syncing: false }));
          const missingTabs = STUDIO_SHEET_TABS.filter((t) => !meta.existingTabs.includes(t));
          requestConfirm({
            title: `Connect to "${meta.title}"?`,
            description:
              'Confirm to link this Google Sheet as your VIDEOLAB database. Missing VIDEOLAB tabs will be created, and your current studio records will be synced.',
            affectedItems: [
              `Spreadsheet: ${meta.title}`,
              `Existing tabs found: ${meta.existingTabs.join(', ') || 'None'}`,
              missingTabs.length > 0
                ? `Will create ${missingTabs.length} tabs: ${missingTabs.join(', ')}`
                : 'All 10 VIDEOLAB tabs already present — existing tab rows will be updated',
            ],
            confirmLabel: 'Connect & Sync Tabs',
            tone: 'navy',
            onConfirm: async () => {
              setSheets((prev) => ({ ...prev, syncing: true, syncError: null }));
              try {
                const res = await syncTabsToGoogleSheet(
                  token,
                  spreadsheetId,
                  snapshotRef.current,
                  STUDIO_SHEET_TABS
                );
                const now = new Date().toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                });
                setSheets({
                  spreadsheetId,
                  spreadsheetTitle: meta.title,
                  spreadsheetUrl: buildSpreadsheetUrl(spreadsheetId),
                  autoSync: true,
                  connectedAt: new Date().toISOString(),
                  lastSyncedAt: now,
                  lastSyncSummary: `${res.totalRows} rows synced across ${res.tabsSynced} tabs`,
                  syncing: false,
                  syncError: null,
                });
                toast('ok', 'Connected to Google Sheet', `"${meta.title}" is now synced.`);
              } catch (err: any) {
                const msg = err?.message || 'Failed to sync spreadsheet';
                setSheets((prev) => ({ ...prev, syncing: false, syncError: msg }));
                toast('err', 'Sync failed', msg);
              }
            },
          });
        })
        .catch((err: any) => {
          const msg = err?.message || 'Could not inspect spreadsheet';
          setSheets((prev) => ({ ...prev, syncing: false, syncError: msg }));
          toast('err', 'Could not open Google Sheet', msg);
        });
    },
    [requestConfirm, toast]
  );

  const disconnectGoogleSheet = useCallback(() => {
    setSheets({
      spreadsheetId: '',
      spreadsheetTitle: '',
      spreadsheetUrl: '',
      autoSync: true,
      connectedAt: null,
      lastSyncedAt: null,
      lastSyncSummary: null,
      syncing: false,
      syncError: null,
    });
    toast('info', 'Google Sheet disconnected', 'Local studio data remains safe in this browser.');
  }, [toast]);

  const pushAllToGoogleSheets = useCallback(() => {
    const s = sheetsRef.current;
    const token = getAccessToken();
    if (!token) {
      toast('warn', 'Sign in with Google first', 'Authenticate to push data to Google Sheets.');
      return;
    }
    if (!s.spreadsheetId) {
      toast('warn', 'No Google Sheet connected', 'Create or paste a Google Sheet link first.');
      return;
    }
    const snap = snapshotRef.current;
    requestConfirm({
      title: `Push All 10 Studio Tabs to "${s.spreadsheetTitle}"?`,
      description:
        'This will overwrite the 10 VIDEOLAB tabs in your connected Google Sheet with the latest dashboard records.',
      affectedItems: [
        `Employees (${snap.employees.length}) · Clients (${snap.clients.length}) · Projects (${snap.projects.length})`,
        `Tasks (${snap.tasks.length}) · Attendance (${snap.attendance.length}) · Breaks (${snap.breaks.length})`,
        `Payroll (${snap.payroll.length}) · Leave (${snap.leaves.length}) · Devices (${snap.devices.length}) · AuditLogs (${snap.audit.length})`,
      ],
      confirmLabel: 'Confirm & Push All',
      tone: 'gold',
      onConfirm: () => executeSheetSync(STUDIO_SHEET_TABS, snap),
    });
  }, [executeSheetSync, requestConfirm, toast]);

  const syncSingleTabNow = useCallback(
    (tab: SheetTabName, reasonLabel?: string) => {
      const s = sheetsRef.current;
      const token = getAccessToken();
      if (!token) {
        toast('warn', 'Sign in with Google first', 'Click "Sign in with Google" to sync.');
        return;
      }
      if (!s.spreadsheetId) {
        toast('warn', 'No Google Sheet connected', 'Connect a Google Sheet in Settings first.');
        return;
      }
      queueTabSyncConfirmation([tab], reasonLabel || `Sync ${tab} tab now.`, snapshotRef.current);
    },
    [queueTabSyncConfirmation, toast]
  );

  const pullFromGoogleSheets = useCallback(async () => {
    const token = getAccessToken();
    const s = sheetsRef.current;
    if (!token) {
      toast('warn', 'Sign in with Google first', 'Authenticate to pull live data from Google Sheets.');
      return;
    }
    if (!s.spreadsheetId) {
      toast('warn', 'No Google Sheet connected', 'Connect a Google Sheet in Settings first.');
      return;
    }
    setSheets((prev) => ({ ...prev, syncing: true, syncError: null }));
    try {
      const result = await pullDatabaseFromGoogleSheet(token, s.spreadsheetId);
      if (result.data.employees) setEmployees(result.data.employees);
      if (result.data.clients) setClients(result.data.clients);
      if (result.data.projects) setProjects(result.data.projects);
      if (result.data.tasks) setTasks(result.data.tasks);
      if (result.data.attendance) setAttendance(result.data.attendance);
      if (result.data.breaks) setBreaks(result.data.breaks);
      if (result.data.payroll) setPayroll(result.data.payroll);
      if (result.data.leaves) setLeaves(result.data.leaves);
      if (result.data.devices) setDevices(result.data.devices);
      if (result.data.audit) setAudit(result.data.audit);

      const now = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setSheets((prev) => ({
        ...prev,
        spreadsheetTitle: result.title || prev.spreadsheetTitle,
        syncing: false,
        lastSyncedAt: now,
        lastSyncSummary: `Pulled ${result.tabsLoaded.length} tabs from Google Sheets`,
        syncError: null,
      }));
      toast(
        'ok',
        'Pulled live data from Google Sheets',
        `Loaded ${result.tabsLoaded.length} tabs from "${result.title}".`
      );
    } catch (err: any) {
      const msg = err?.message || 'Failed to read from Google Sheets';
      if (msg.includes('expired')) {
        clearCachedToken();
        setGoogleAuthenticated(false);
      }
      setSheets((prev) => ({ ...prev, syncing: false, syncError: msg }));
      toast('err', 'Could not pull from Google Sheets', msg);
    }
  }, [toast]);

  const setAutoSync = useCallback((enabled: boolean) => {
    setSheets((prev) => ({ ...prev, autoSync: enabled }));
  }, []);

  // ---------- STUDIO ENTITY MUTATIONS ----------

  const appendAuditEntry = useCallback(
    (action: string, entity: string, oldValue: string, newValue: string, reason: string): AuditEntry => {
      const entry: AuditEntry = {
        id: `AUD-${3412 + snapshotRef.current.audit.length}`,
        user: 'Umesh Bhai (Owner)',
        role: 'Owner',
        action,
        entity,
        oldValue,
        newValue,
        reason,
        time: new Date().toISOString().slice(0, 16).replace('T', ' '),
      };
      setAudit((prev) => [entry, ...prev]);
      return entry;
    },
    []
  );

  const pushActivity = useCallback((actor: string, action: string, target: string, kind: string) => {
    setActivity((prev) => [
      { id: `ACT-${Date.now()}`, actor, action, target, time: 'Just now', kind },
      ...prev.slice(0, 19),
    ]);
  }, []);

  const addEmployee = useCallback(
    (emp: Employee) => {
      const nextEmployees = [emp, ...snapshotRef.current.employees];
      const auditEntry = appendAuditEntry(
        'EMPLOYEE_ADDED',
        `${emp.id} · ${emp.name}`,
        '—',
        `${emp.role} (${emp.department})`,
        'Added via Admin Employee Management'
      );
      setEmployees(nextEmployees);
      pushActivity('Umesh Bhai (Owner)', 'added employee', `${emp.name} (${emp.role})`, 'task');
      const nextSnap: StudioDatabaseSnapshot = {
        ...snapshotRef.current,
        employees: nextEmployees,
        audit: [auditEntry, ...snapshotRef.current.audit],
      };
      queueTabSyncConfirmation(['Employees', 'AuditLogs'], `Added employee "${emp.name}".`, nextSnap);
    },
    [appendAuditEntry, pushActivity, queueTabSyncConfirmation]
  );

  const toggleEmployeeBlock = useCallback(
    (id: string) => {
      const target = snapshotRef.current.employees.find((e) => e.id === id);
      if (!target) return;
      const newStatus: Employee['status'] = target.status === 'Blocked' ? 'Active' : 'Blocked';
      const nextEmployees = snapshotRef.current.employees.map((e) =>
        e.id === id ? { ...e, status: newStatus } : e
      );
      const auditEntry = appendAuditEntry(
        newStatus === 'Blocked' ? 'ACCOUNT_BLOCKED' : 'ACCOUNT_UNBLOCKED',
        `${target.id} · ${target.name}`,
        target.status,
        newStatus,
        'Updated from Admin panel'
      );
      setEmployees(nextEmployees);
      const nextSnap: StudioDatabaseSnapshot = {
        ...snapshotRef.current,
        employees: nextEmployees,
        audit: [auditEntry, ...snapshotRef.current.audit],
      };
      queueTabSyncConfirmation(
        ['Employees', 'AuditLogs'],
        `Changed ${target.name} status to ${newStatus}.`,
        nextSnap
      );
    },
    [appendAuditEntry, queueTabSyncConfirmation]
  );

  const bulkEmployeeBlock = useCallback(
    (ids: string[], block: boolean) => {
      const status: Employee['status'] = block ? 'Blocked' : 'Active';
      const nextEmployees = snapshotRef.current.employees.map((e) =>
        ids.includes(e.id) ? { ...e, status } : e
      );
      const auditEntry = appendAuditEntry(
        block ? 'BULK_BLOCK' : 'BULK_UNBLOCK',
        `${ids.length} employees`,
        'Mixed',
        status,
        'Bulk action in System Control'
      );
      setEmployees(nextEmployees);
      const nextSnap: StudioDatabaseSnapshot = {
        ...snapshotRef.current,
        employees: nextEmployees,
        audit: [auditEntry, ...snapshotRef.current.audit],
      };
      queueTabSyncConfirmation(
        ['Employees', 'AuditLogs'],
        `${block ? 'Blocked' : 'Unblocked'} ${ids.length} employee accounts.`,
        nextSnap
      );
    },
    [appendAuditEntry, queueTabSyncConfirmation]
  );

  const addClient = useCallback(
    (client: Client) => {
      const nextClients = [client, ...snapshotRef.current.clients];
      const auditEntry = appendAuditEntry(
        'CLIENT_CREATED',
        `${client.id} · ${client.name}`,
        '—',
        `${client.event} · ${formatINR(client.budget)}`,
        'New client onboarded'
      );
      setClients(nextClients);
      pushActivity('Umesh Bhai (Owner)', 'onboarded client', `${client.name} (${client.city})`, 'task');
      const nextSnap: StudioDatabaseSnapshot = {
        ...snapshotRef.current,
        clients: nextClients,
        audit: [auditEntry, ...snapshotRef.current.audit],
      };
      queueTabSyncConfirmation(['Clients', 'AuditLogs'], `Added client "${client.name}".`, nextSnap);
    },
    [appendAuditEntry, pushActivity, queueTabSyncConfirmation]
  );

  const addProject = useCallback(
    (project: Project) => {
      const nextProjects = [project, ...snapshotRef.current.projects];
      const auditEntry = appendAuditEntry(
        'PROJECT_CREATED',
        `${project.id} · ${project.name}`,
        '—',
        `${project.category} · Due ${project.deadline}`,
        'Created in Project Management'
      );
      setProjects(nextProjects);
      pushActivity('Admin Desk', 'created project', `${project.name} (${project.client})`, 'task');
      const nextSnap: StudioDatabaseSnapshot = {
        ...snapshotRef.current,
        projects: nextProjects,
        audit: [auditEntry, ...snapshotRef.current.audit],
      };
      queueTabSyncConfirmation(['Projects', 'AuditLogs'], `Created project "${project.name}".`, nextSnap);
    },
    [appendAuditEntry, pushActivity, queueTabSyncConfirmation]
  );

  const updateProjectProgress = useCallback(
    (id: string, progress: number) => {
      const clamped = Math.max(0, Math.min(100, progress));
      const nextProjects = snapshotRef.current.projects.map((p) =>
        p.id === id
          ? {
              ...p,
              progress: clamped,
              status: (clamped >= 100 ? 'Completed' : 'In Progress') as Project['status'],
            }
          : p
      );
      setProjects(nextProjects);
      const target = nextProjects.find((p) => p.id === id);
      const nextSnap: StudioDatabaseSnapshot = { ...snapshotRef.current, projects: nextProjects };
      if (target) {
        queueTabSyncConfirmation(
          ['Projects'],
          `Updated "${target.name}" progress to ${clamped}%.`,
          nextSnap
        );
      }
    },
    [queueTabSyncConfirmation]
  );

  const addTask = useCallback(
    (task: StudioTask) => {
      const nextTasks = [task, ...snapshotRef.current.tasks];
      const auditEntry = appendAuditEntry(
        'TASK_CREATED',
        `${task.id} · ${task.title}`,
        '—',
        `Assigned to ${task.assignee}`,
        'Created in Task Management'
      );
      setTasks(nextTasks);
      pushActivity('Admin Desk', 'created task', `${task.id} · assigned to ${task.assignee}`, 'task');
      const nextSnap: StudioDatabaseSnapshot = {
        ...snapshotRef.current,
        tasks: nextTasks,
        audit: [auditEntry, ...snapshotRef.current.audit],
      };
      queueTabSyncConfirmation(['Tasks', 'AuditLogs'], `Created task "${task.title}".`, nextSnap);
    },
    [appendAuditEntry, pushActivity, queueTabSyncConfirmation]
  );

  const setTaskStatus = useCallback(
    (id: string, status: TaskStatus, extra?: Partial<StudioTask>) => {
      const target = snapshotRef.current.tasks.find((t) => t.id === id);
      const nextTasks = snapshotRef.current.tasks.map((t) =>
        t.id === id ? { ...t, status, ...extra } : t
      );
      setTasks(nextTasks);
      if (target) {
        pushActivity(target.assignee, `marked ${status.toLowerCase()}`, `${target.id} · ${target.title}`, 'complete');
      }
      const nextSnap: StudioDatabaseSnapshot = { ...snapshotRef.current, tasks: nextTasks };
      queueTabSyncConfirmation(['Tasks'], `Updated task ${id} status to "${status}".`, nextSnap);
    },
    [pushActivity, queueTabSyncConfirmation]
  );

  const reassignTask = useCallback(
    (id: string, assigneeId: string) => {
      const emp = snapshotRef.current.employees.find((e) => e.id === assigneeId);
      const nextTasks = snapshotRef.current.tasks.map((t) =>
        t.id === id ? { ...t, assigneeId, assignee: emp?.name ?? t.assignee } : t
      );
      setTasks(nextTasks);
      const nextSnap: StudioDatabaseSnapshot = { ...snapshotRef.current, tasks: nextTasks };
      queueTabSyncConfirmation(
        ['Tasks'],
        `Reassigned task ${id} to ${emp?.name || assigneeId}.`,
        nextSnap
      );
    },
    [queueTabSyncConfirmation]
  );

  const addAttendance = useCallback(
    (record: AttendanceRecord) => {
      const nextAttendance = [record, ...snapshotRef.current.attendance];
      const auditEntry = appendAuditEntry(
        'ATTENDANCE_LOGGED',
        `${record.employee} · ${record.date}`,
        '—',
        `${record.status} (${record.checkIn}–${record.checkOut})`,
        'Logged from Attendance panel'
      );
      setAttendance(nextAttendance);
      pushActivity(record.employee, `marked ${record.status.toLowerCase()}`, `${record.location} · ${record.checkIn}`, 'attendance');
      const nextSnap: StudioDatabaseSnapshot = {
        ...snapshotRef.current,
        attendance: nextAttendance,
        audit: [auditEntry, ...snapshotRef.current.audit],
      };
      queueTabSyncConfirmation(
        ['Attendance', 'AuditLogs'],
        `Logged attendance for ${record.employee} (${record.date}).`,
        nextSnap
      );
    },
    [appendAuditEntry, pushActivity, queueTabSyncConfirmation]
  );

  const updateAttendanceStatus = useCallback(
    (id: string, status: AttendanceRecord['status']) => {
      const nextAttendance = snapshotRef.current.attendance.map((a) =>
        a.id === id ? { ...a, status } : a
      );
      setAttendance(nextAttendance);
      const target = nextAttendance.find((a) => a.id === id);
      const nextSnap: StudioDatabaseSnapshot = { ...snapshotRef.current, attendance: nextAttendance };
      if (target) {
        queueTabSyncConfirmation(
          ['Attendance'],
          `Updated ${target.employee} attendance status to "${status}".`,
          nextSnap
        );
      }
    },
    [queueTabSyncConfirmation]
  );

  const addBreak = useCallback(
    (record: BreakRecord) => {
      const nextBreaks = [record, ...snapshotRef.current.breaks];
      setBreaks(nextBreaks);
      const nextSnap: StudioDatabaseSnapshot = { ...snapshotRef.current, breaks: nextBreaks };
      queueTabSyncConfirmation(
        ['Breaks'],
        `Logged ${record.durationMin} min break for ${record.employee}.`,
        nextSnap
      );
    },
    [queueTabSyncConfirmation]
  );

  const addPayroll = useCallback(
    (record: PayrollRecord) => {
      const nextPayroll = [record, ...snapshotRef.current.payroll];
      const auditEntry = appendAuditEntry(
        'PAYROLL_ADDED',
        `${record.employee} · ${record.month}`,
        '—',
        `Net ${formatINR(record.net)} (${record.status})`,
        'Payroll entry added'
      );
      setPayroll(nextPayroll);
      const nextSnap: StudioDatabaseSnapshot = {
        ...snapshotRef.current,
        payroll: nextPayroll,
        audit: [auditEntry, ...snapshotRef.current.audit],
      };
      queueTabSyncConfirmation(
        ['Payroll', 'AuditLogs'],
        `Added payroll entry for ${record.employee} (${formatINR(record.net)}).`,
        nextSnap
      );
    },
    [appendAuditEntry, queueTabSyncConfirmation]
  );

  const setPayrollStatus = useCallback(
    (id: string, status: PayrollStatus) => {
      const today = new Date().toISOString().slice(0, 10);
      const nextPayroll = snapshotRef.current.payroll.map((p) =>
        p.id === id ? { ...p, status, paidOn: status === 'Paid' ? today : null } : p
      );
      setPayroll(nextPayroll);
      const target = nextPayroll.find((p) => p.id === id);
      const nextSnap: StudioDatabaseSnapshot = { ...snapshotRef.current, payroll: nextPayroll };
      if (target) {
        queueTabSyncConfirmation(
          ['Payroll'],
          `Marked ${target.employee} payroll (${target.month}) as "${status}".`,
          nextSnap
        );
      }
    },
    [queueTabSyncConfirmation]
  );

  const applyLeave = useCallback(
    (leave: LeaveRequest) => {
      const nextLeaves = [leave, ...snapshotRef.current.leaves];
      setLeaves(nextLeaves);
      const nextSnap: StudioDatabaseSnapshot = { ...snapshotRef.current, leaves: nextLeaves };
      queueTabSyncConfirmation(
        ['Leave'],
        `Submitted leave request for ${leave.employee} (${leave.days} day${leave.days > 1 ? 's' : ''}).`,
        nextSnap
      );
    },
    [queueTabSyncConfirmation]
  );

  const setLeaveStatus = useCallback(
    (id: string, status: LeaveStatus) => {
      const target = snapshotRef.current.leaves.find((l) => l.id === id);
      const nextLeaves = snapshotRef.current.leaves.map((l) =>
        l.id === id ? { ...l, status } : l
      );
      const auditEntry = appendAuditEntry(
        `LEAVE_${status.toUpperCase()}`,
        `${target?.employee || id} (${target?.from || ''})`,
        target?.status || 'Pending',
        status,
        'Leave decision by Owner/Admin'
      );
      setLeaves(nextLeaves);
      const nextSnap: StudioDatabaseSnapshot = {
        ...snapshotRef.current,
        leaves: nextLeaves,
        audit: [auditEntry, ...snapshotRef.current.audit],
      };
      queueTabSyncConfirmation(
        ['Leave', 'AuditLogs'],
        `${status} leave request for ${target?.employee || id}.`,
        nextSnap
      );
    },
    [appendAuditEntry, queueTabSyncConfirmation]
  );

  const setDeviceStatus = useCallback(
    (ids: string[], status: DeviceStatus) => {
      const nextDevices = snapshotRef.current.devices.map((d) =>
        ids.includes(d.id) ? { ...d, status } : d
      );
      const auditEntry = appendAuditEntry(
        `DEVICE_${status.toUpperCase()}`,
        ids.join(', '),
        'Previous',
        status,
        'Updated via Device Management / System Control'
      );
      setDevices(nextDevices);
      const nextSnap: StudioDatabaseSnapshot = {
        ...snapshotRef.current,
        devices: nextDevices,
        audit: [auditEntry, ...snapshotRef.current.audit],
      };
      queueTabSyncConfirmation(
        ['Devices', 'AuditLogs'],
        `Set ${ids.length} device(s) to "${status}".`,
        nextSnap
      );
    },
    [appendAuditEntry, queueTabSyncConfirmation]
  );

  const reassignDevice = useCallback(
    (deviceId: string, employeeId: string | null) => {
      const emp = snapshotRef.current.employees.find((e) => e.id === employeeId);
      const nextDevices = snapshotRef.current.devices.map((d) =>
        d.id === deviceId
          ? {
              ...d,
              assignedToId: employeeId,
              assignedTo: emp?.name ?? '— Unassigned —',
              status: (employeeId ? 'Approved' : d.status) as DeviceStatus,
            }
          : d
      );
      setDevices(nextDevices);
      const nextSnap: StudioDatabaseSnapshot = { ...snapshotRef.current, devices: nextDevices };
      queueTabSyncConfirmation(
        ['Devices'],
        `Assigned ${deviceId} to ${emp?.name || 'Unassigned'}.`,
        nextSnap
      );
    },
    [queueTabSyncConfirmation]
  );

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const markRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
  }, []);

  const setGlobalLocked = useCallback(
    (locked: boolean, reason?: string) => {
      setGlobalLockedState(locked);
      const auditEntry = appendAuditEntry(
        locked ? 'GLOBAL_LOCK_ON' : 'GLOBAL_LOCK_OFF',
        'ALL_STUDIO_WORKSTATIONS',
        locked ? 'Unlocked' : 'Locked',
        locked ? 'Locked' : 'Unlocked',
        reason || (locked ? 'Emergency lock activated by Owner' : 'Emergency lock lifted by Owner')
      );
      setNotifications((prev) => [
        {
          id: `NTF-${Date.now()}`,
          kind: 'lock',
          title: locked
            ? 'Global lock activated — all employee PCs locked'
            : 'Global lock lifted — all employee PCs unlocked',
          detail: reason || (locked ? 'Locked remotely by owner' : 'Unlocked by owner'),
          time: 'Just now',
          unread: true,
          screen: '/admin/system-control',
        },
        ...prev,
      ]);
      const nextSnap: StudioDatabaseSnapshot = {
        ...snapshotRef.current,
        audit: [auditEntry, ...snapshotRef.current.audit],
      };
      queueTabSyncConfirmation(
        ['AuditLogs'],
        locked ? 'Activated Global PC Lock.' : 'Lifted Global PC Lock.',
        nextSnap
      );
    },
    [appendAuditEntry, queueTabSyncConfirmation]
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY_DB);
    const fresh = loadInitialSnapshot();
    setEmployees(fresh.employees);
    setClients(fresh.clients);
    setProjects(fresh.projects);
    setTasks(fresh.tasks);
    setAttendance(fresh.attendance);
    setBreaks(fresh.breaks);
    setPayroll(fresh.payroll);
    setLeaves(fresh.leaves);
    setDevices(fresh.devices);
    setAudit(fresh.audit);
    toast('info', 'Studio demo data reset', 'Restored all default VIDEOLAB studio records.');
  }, [toast]);

  const value: VideolabContextValue = {
    employees,
    clients,
    projects,
    tasks,
    attendance,
    breaks,
    payroll,
    leaves,
    devices,
    audit,
    notifications,
    activity,
    snapshot,
    addEmployee,
    toggleEmployeeBlock,
    bulkEmployeeBlock,
    addClient,
    addProject,
    updateProjectProgress,
    addTask,
    setTaskStatus,
    reassignTask,
    addAttendance,
    updateAttendanceStatus,
    addBreak,
    addPayroll,
    setPayrollStatus,
    applyLeave,
    setLeaveStatus,
    setDeviceStatus,
    reassignDevice,
    markAllRead,
    markRead,
    globalLocked,
    setGlobalLocked,
    logAudit: (a, e, o, n, r) => {
      appendAuditEntry(a, e, o, n, r);
    },
    editorCheckedIn,
    setEditorCheckedIn,
    editorOnBreak,
    setEditorOnBreak,
    activeTaskId,
    setActiveTaskId,
    taskTimerStart,
    setTaskTimerStart,
    toasts,
    toast,
    dismissToast,
    confirmDialog,
    requestConfirm,
    closeConfirmDialog,
    googleUser,
    googleAuthenticated,
    isSigningInGoogle,
    signInWithGoogle,
    signOutGoogle,
    sheets,
    setAutoSync,
    createAndConnectGoogleSheet,
    connectExistingGoogleSheet,
    disconnectGoogleSheet,
    pushAllToGoogleSheets,
    syncSingleTabNow,
    pullFromGoogleSheets,
    resetDemoData,
  };

  return <VideolabContext.Provider value={value}>{children}</VideolabContext.Provider>;
}
