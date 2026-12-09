import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CalendarOff,
  FileSpreadsheet,
  Monitor,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import {
  ATTENDANCE_TREND,
  formatINR,
  MONTHLY_TASKS,
  useVideolab,
} from '../../lib/videolabStore';
import { Avatar, SectionCard } from '../../components/videolab/ui';

export default function Dashboard() {
  const navigate = useNavigate();
  const {
    employees,
    projects,
    tasks,
    leaves,
    devices,
    activity,
    payroll,
    sheets,
    googleAuthenticated,
    pushAllToGoogleSheets,
    pullFromGoogleSheets,
  } = useVideolab();

  const presentCount = employees.filter((e) => e.checkedIn).length;
  const activeProjects = projects.filter((p) => p.status !== 'Completed');
  const openTasks = tasks.filter((t) => t.status !== 'Completed');
  const overdueTasks = tasks.filter((t) => t.status === 'Overdue');
  const pendingLeaves = leaves.filter((l) => l.status === 'Pending');
  const pendingOrBlockedDevices = devices.filter((d) => d.status === 'Pending' || d.status === 'Blocked');
  const monthlyPayrollTotal = payroll.reduce((sum, r) => sum + r.net, 0);

  const kpis = [
    {
      label: 'Active Team',
      value: `${presentCount}/${employees.length}`,
      sub: `${Math.round((presentCount / Math.max(1, employees.length)) * 100)}% checked in today`,
      to: '/admin/attendance',
    },
    {
      label: 'Active Projects',
      value: String(activeProjects.length),
      sub: `${projects.length} total wedding & film orders`,
      to: '/admin/projects',
    },
    {
      label: 'Open Tasks',
      value: String(openTasks.length),
      sub: `${overdueTasks.length} overdue · ${tasks.filter((t) => t.status === 'Completed').length} completed`,
      to: '/admin/tasks',
    },
    {
      label: 'Pending Leave',
      value: String(pendingLeaves.length),
      sub: 'Awaiting owner approval',
      to: '/admin/leave',
    },
    {
      label: 'Fleet Bays',
      value: `${devices.filter((d) => d.status === 'Approved').length}/${devices.length}`,
      sub: `${pendingOrBlockedDevices.length} need attention`,
      to: '/admin/devices',
    },
    {
      label: 'Monthly Payroll',
      value: formatINR(monthlyPayrollTotal),
      sub: `${payroll.filter((p) => p.status === 'Paid').length}/${payroll.length} disbursed`,
      to: '/admin/payroll',
    },
  ];

  const isSheetConnected = Boolean(sheets.spreadsheetId && googleAuthenticated);

  return (
    <div className="space-y-5 max-w-[1440px] mx-auto">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[24px] font-bold text-ink-900 leading-tight">
            Studio Command Overview
          </h1>
          <p className="text-[12px] text-ink-600 mt-0.5">
            VIDEOLAB Management · Surat HQ & Mumbai Post-Production · Live Google Sheets Database
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/admin/leave')}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white border border-line text-[11.5px] font-semibold text-ink-900 hover:bg-slate-50 transition cursor-pointer whitespace-nowrap"
          >
            <CalendarOff size={13} className="text-violet-600" />
            {pendingLeaves.length} Leave Pending
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/devices')}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white border border-line text-[11.5px] font-semibold text-ink-900 hover:bg-slate-50 transition cursor-pointer whitespace-nowrap"
          >
            <Monitor size={13} className="text-sky-600" />
            {pendingOrBlockedDevices.length} Fleet Alerts
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/reports')}
            className="flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-navy-900 text-gold-300 text-[11.5px] font-bold hover:bg-navy-800 transition cursor-pointer whitespace-nowrap"
          >
            Open Reports →
          </button>
        </div>
      </div>

      {/* Live Google Sheets Database Status Bar */}
      <div className="bg-white rounded-xl border border-line shadow-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-navy-900 text-gold-300 flex items-center justify-center shrink-0">
            <FileSpreadsheet size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-[12.5px] font-bold text-ink-900 truncate">
              {isSheetConnected
                ? `Google Sheets Database Connected · ${sheets.spreadsheetTitle}`
                : 'Connect Google Sheets to auto-fill studio data & pull live reports'}
            </p>
            <p className="text-[11px] text-ink-600 truncate">
              {isSheetConnected
                ? `${sheets.lastSyncSummary || 'Ready for live auto-fill'} ${sheets.lastSyncedAt ? `· Last synced at ${sheets.lastSyncedAt}` : ''}`
                : 'Every employee, client, project, task, attendance, break, payroll & leave entry syncs cleanly into 10 Google Sheet tabs.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isSheetConnected ? (
            <>
              <button
                type="button"
                disabled={sheets.syncing}
                onClick={pullFromGoogleSheets}
                className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-ink-900 transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={13} className={sheets.syncing ? 'animate-spin' : ''} />
                Pull from Sheet
              </button>
              <button
                type="button"
                disabled={sheets.syncing}
                onClick={pushAllToGoogleSheets}
                className="flex items-center gap-1.5 h-8 px-3 rounded-lg bg-gold-500 hover:bg-gold-600 text-navy-950 text-[11.5px] font-bold transition cursor-pointer disabled:opacity-50"
              >
                <UploadCloud size={13} />
                Sync All Tabs
              </button>
              <a
                href={sheets.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 px-3 rounded-lg border border-line bg-slate-50 hover:bg-slate-100 text-[11.5px] font-semibold text-navy-800 inline-flex items-center transition"
              >
                Open Sheet ↗
              </a>
            </>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/admin/settings')}
              className="h-8 px-4 rounded-lg bg-gold-500 hover:bg-gold-600 text-navy-950 text-[11.5px] font-bold transition cursor-pointer"
            >
              Setup Google Sheets DB →
            </button>
          )}
        </div>
      </div>

      {/* 6 KPI Metric Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => navigate(k.to)}
            className="text-left bg-white rounded-xl border border-line shadow-card p-3.5 hover:border-gold-400 transition cursor-pointer"
          >
            <span className="block text-[11px] font-semibold text-ink-400">{k.label}</span>
            <span className="block text-[20px] font-extrabold text-ink-900 tnum mt-1 leading-tight">
              {k.value}
            </span>
            <span className="block text-[10.5px] text-ink-600 mt-1 truncate">{k.sub}</span>
          </button>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionCard
          title="Task Completion Trend"
          sub="Assigned vs completed · Jun – Nov 2026"
          right={
            <button
              type="button"
              onClick={() => navigate('/admin/reports')}
              className="text-[11px] font-semibold text-info hover:underline cursor-pointer"
            >
              Full report →
            </button>
          }
        >
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_TASKS} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e6ec" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#8a94a6' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#8a94a6' }} axisLine={false} tickLine={false} width={32} />
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#e4e6ec', fontSize: 12 }} />
                <Bar dataKey="assigned" name="Assigned" fill="#1e3454" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#c9a227" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Attendance — Last 14 Working Days"
          sub={`Headcount present per day (of ${employees.length} team members)`}
          right={
            <button
              type="button"
              onClick={() => navigate('/admin/attendance')}
              className="text-[11px] font-semibold text-info hover:underline cursor-pointer"
            >
              Attendance →
            </button>
          }
        >
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ATTENDANCE_TREND}>
                <defs>
                  <linearGradient id="attFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14263f" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#14263f" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e6ec" vertical={false} />
                <XAxis dataKey="d" tick={{ fontSize: 10, fill: '#8a94a6' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 15]} tick={{ fontSize: 11, fill: '#8a94a6' }} axisLine={false} tickLine={false} width={28} />
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#e4e6ec', fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="present"
                  name="Present"
                  stroke="#14263f"
                  strokeWidth={2}
                  fill="url(#attFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      {/* Bottom Split: Project Progress + Live Floor & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SectionCard
          title="Project Progress"
          sub="Active wedding & commercial projects · % complete"
          right={
            <button
              type="button"
              onClick={() => navigate('/admin/projects')}
              className="text-[11px] font-semibold text-info hover:underline cursor-pointer"
            >
              Projects →
            </button>
          }
          className="lg:col-span-2"
        >
          <div className="space-y-3.5">
            {projects.slice(0, 6).map((p) => (
              <div key={p.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <div className="min-w-0">
                    <span className="font-bold text-ink-900">{p.name}</span>
                    <span className="text-ink-400"> · {p.client}</span>
                  </div>
                  <span className="font-mono font-bold text-ink-900 tnum shrink-0">{p.progress}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      p.progress >= 100
                        ? 'bg-emerald-600'
                        : p.priority === 'Critical'
                          ? 'bg-gold-500'
                          : 'bg-navy-800'
                    }`}
                    style={{ width: `${p.progress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-ink-400">
                  <span>
                    {p.tasksDone}/{p.tasksTotal} tasks · due {p.deadline}
                  </span>
                  <span className="font-mono tnum">{formatINR(p.budget)}</span>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Live on Studio Floor"
          sub={`${presentCount} editors currently checked in`}
          right={
            <button
              type="button"
              onClick={() => navigate('/admin/employees')}
              className="text-[11px] font-semibold text-info hover:underline cursor-pointer"
            >
              Team →
            </button>
          }
        >
          <div className="space-y-2.5 max-h-[300px] overflow-y-auto slim-scroll pr-1">
            {employees.slice(0, 8).map((emp) => (
              <div
                key={emp.id}
                className="flex items-center justify-between gap-2.5 py-1.5 border-b border-line/60 last:border-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar initials={emp.initials} hue={emp.hue} size={28} />
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-ink-900 truncate">{emp.name}</p>
                    <p className="text-[10.5px] text-ink-400 truncate">
                      {emp.role} · {emp.pcId || 'Remote'}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[10.5px] font-semibold whitespace-nowrap ${
                    emp.status === 'Blocked'
                      ? 'text-red-700'
                      : emp.checkedIn
                        ? 'text-emerald-700'
                        : 'text-ink-400'
                  }`}
                >
                  {emp.status === 'Blocked' ? 'Blocked' : emp.checkedIn ? 'Online' : 'Offline'}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      {/* Recent Activity */}
      <SectionCard
        title="Recent Activity"
        sub="Studio-wide event stream · latest first"
        right={
          <button
            type="button"
            onClick={() => navigate('/admin/audit')}
            className="text-[11px] font-semibold text-info hover:underline cursor-pointer"
          >
            Audit log →
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5">
          {activity.slice(0, 8).map((ev) => (
            <div
              key={ev.id}
              className="flex items-start justify-between gap-3 py-2 border-b border-line/60 last:border-0 text-[12px]"
            >
              <p className="text-ink-600 leading-snug">
                <strong className="text-ink-900">{ev.actor}</strong> {ev.action}{' '}
                <span className="font-semibold text-navy-800">{ev.target}</span>
              </p>
              <span className="text-[10.5px] text-ink-400 whitespace-nowrap shrink-0">{ev.time}</span>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
