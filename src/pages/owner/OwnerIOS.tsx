import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarOff,
  Check,
  FolderKanban,
  LayoutDashboard,
  Lock,
  ShieldAlert,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { formatINR, useVideolab } from '../../lib/videolabStore';
import { VideolabMark } from '../../components/videolab/Brand';

type OwnerTab = 'overview' | 'approvals' | 'team' | 'projects' | 'control';

export default function OwnerIOS() {
  const navigate = useNavigate();
  const {
    employees,
    projects,
    tasks,
    leaves,
    setLeaveStatus,
    payroll,
    globalLocked,
    setGlobalLocked,
  } = useVideolab();
  const [tab, setTab] = useState<OwnerTab>('overview');

  const pendingLeaves = leaves.filter((l) => l.status === 'Pending');
  const checkedIn = employees.filter((e) => e.checkedIn).length;

  return (
    <div className="min-h-screen bg-navy-950 text-white px-6 py-8 flex items-center justify-center">
      <div className="max-w-[1050px] w-full grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
        {/* Left Pitch Copy */}
        <div className="space-y-5">
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-[12px] font-semibold cursor-pointer"
          >
            <ArrowLeft size={14} /> Back to Admin Dashboard
          </button>
          <p className="text-[10.5px] font-mono tracking-[0.22em] text-gold-400">
            APPLICATION 03 — UMESH BHAI · POCKET STUDIO
          </p>
          <h1 className="font-display text-[34px] sm:text-[42px] font-bold leading-tight">
            Run all of VIDEOLAB from your pocket.
          </h1>
          <p className="text-[14px] text-white/65 leading-relaxed">
            Approve leave between ceremonies. Lock every bay from the venue. Check who is editing right now — every
            action updates the live Admin Web console and syncs to your Google Sheet.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2 text-[12px]">
            <div className="p-3.5 rounded-xl bg-white/[.05] border border-white/10">
              <p className="text-gold-300 font-bold">Live Shared State</p>
              <p className="text-white/60 mt-1">Approvals and PC locks apply instantaneously across all views.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-white/[.05] border border-white/10">
              <p className="text-gold-300 font-bold">Google Sheets Backed</p>
              <p className="text-white/60 mt-1">Every decision writes straight into Leave &amp; AuditLogs tabs.</p>
            </div>
          </div>
        </div>

        {/* Right iPhone Frame */}
        <div className="flex justify-center">
          <div className="w-[340px] h-[680px] rounded-[48px] bg-[#0b1526] border-[8px] border-[#1e293b] shadow-2xl overflow-hidden flex flex-col relative">
            {/* Notch */}
            <div className="h-9 bg-navy-950 flex items-center justify-between px-6 text-[11px] font-mono text-white/80 shrink-0">
              <span>9:41</span>
              <span className="w-20 h-4 bg-black rounded-full" />
              <span>5G · 98%</span>
            </div>

            {/* App Header */}
            <div className="px-4 py-3 bg-navy-900 border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <VideolabMark size={24} />
                <div>
                  <p className="font-display text-[13px] font-bold text-gold-300 leading-none">VIDEOLAB Owner</p>
                  <p className="text-[9.5px] text-white/50 mt-0.5">Umesh Bhai · Surat HQ</p>
                </div>
              </div>
              {globalLocked && (
                <span className="text-[10px] font-bold text-red-400">LOCKED</span>
              )}
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto ios-scroll p-3.5 bg-[#f2f3f6] text-ink-900 space-y-3">
              {tab === 'overview' && (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-white rounded-xl p-3 border border-line">
                      <p className="text-[10px] text-ink-400 font-semibold">Team Present</p>
                      <p className="text-[20px] font-extrabold tnum mt-0.5">
                        {checkedIn}/{employees.length}
                      </p>
                    </div>
                    <div className="bg-white rounded-xl p-3 border border-line">
                      <p className="text-[10px] text-ink-400 font-semibold">Pending Leave</p>
                      <p className="text-[20px] font-extrabold text-amber-700 tnum mt-0.5">{pendingLeaves.length}</p>
                    </div>
                    <div className="bg-white rounded-xl p-3 border border-line">
                      <p className="text-[10px] text-ink-400 font-semibold">Open Tasks</p>
                      <p className="text-[20px] font-extrabold tnum mt-0.5">
                        {tasks.filter((t) => t.status !== 'Completed').length}
                      </p>
                    </div>
                    <div className="bg-white rounded-xl p-3 border border-line">
                      <p className="text-[10px] text-ink-400 font-semibold">Monthly Payroll</p>
                      <p className="text-[15px] font-extrabold font-mono tnum mt-1">
                        {formatINR(payroll.reduce((s, p) => s + p.net, 0))}
                      </p>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-line space-y-2">
                    <p className="text-[11px] font-bold text-ink-900">Top Active Weddings</p>
                    {projects.slice(0, 3).map((p) => (
                      <div key={p.id} className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="font-semibold truncate">{p.name}</span>
                          <span className="font-mono font-bold">{p.progress}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full bg-gold-500 rounded-full" style={{ width: `${p.progress}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {tab === 'approvals' && (
                <div className="space-y-2.5">
                  <p className="text-[11.5px] font-bold text-ink-900">Pending Leave ({pendingLeaves.length})</p>
                  {pendingLeaves.length === 0 && (
                    <p className="text-[12px] text-ink-400 bg-white rounded-xl p-4 border border-line text-center">
                      All leave requests are cleared.
                    </p>
                  )}
                  {pendingLeaves.map((l) => (
                    <div key={l.id} className="bg-white rounded-xl p-3 border border-line space-y-2">
                      <div>
                        <p className="text-[12.5px] font-bold">{l.employee}</p>
                        <p className="text-[10.5px] text-ink-400 font-mono">
                          {l.type} · {l.from} ({l.days}d)
                        </p>
                        <p className="text-[11px] text-ink-600 mt-1">{l.reason}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setLeaveStatus(l.id, 'Approved')}
                          className="flex-1 h-8 rounded-lg bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Check size={12} /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => setLeaveStatus(l.id, 'Rejected')}
                          className="flex-1 h-8 rounded-lg bg-red-50 text-red-700 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <X size={12} /> Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'team' && (
                <div className="space-y-2">
                  {employees.map((e) => (
                    <div
                      key={e.id}
                      className="bg-white rounded-xl px-3 py-2.5 border border-line flex items-center justify-between"
                    >
                      <div>
                        <p className="text-[12px] font-bold">{e.name}</p>
                        <p className="text-[10px] text-ink-400">{e.role}</p>
                      </div>
                      <span
                        className={`text-[10.5px] font-bold ${
                          e.checkedIn ? 'text-emerald-700' : 'text-ink-400'
                        }`}
                      >
                        {e.checkedIn ? 'Online' : 'Offline'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'projects' && (
                <div className="space-y-2">
                  {projects.map((p) => (
                    <div key={p.id} className="bg-white rounded-xl p-3 border border-line space-y-1.5">
                      <div className="flex justify-between text-[12px] font-bold">
                        <span className="truncate">{p.name}</span>
                        <span className="font-mono">{p.progress}%</span>
                      </div>
                      <p className="text-[10.5px] text-ink-400">
                        {p.client} · Due {p.deadline}
                      </p>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-navy-800 rounded-full" style={{ width: `${p.progress}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'control' && (
                <div className="bg-navy-900 text-white rounded-xl p-4 space-y-3 text-center">
                  <ShieldAlert size={28} className="mx-auto text-gold-400" />
                  <p className="font-display text-[17px] font-bold">
                    {globalLocked ? 'All Studio Bays Locked' : 'Remote Studio Lock'}
                  </p>
                  <p className="text-[11.5px] text-white/70">
                    Freeze every Windows editing workstation across Surat HQ with one tap.
                  </p>
                  <button
                    type="button"
                    onClick={() => setGlobalLocked(!globalLocked, 'Toggled remotely via Owner iOS')}
                    className={`w-full h-10 rounded-xl font-bold text-[12px] inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      globalLocked ? 'bg-emerald-500 text-navy-950' : 'bg-red-600 text-white'
                    }`}
                  >
                    {globalLocked ? (
                      <>
                        <Unlock size={14} /> Unlock All Bays
                      </>
                    ) : (
                      <>
                        <Lock size={14} /> Lock All Bays
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Bottom iOS Tab Bar */}
            <div className="grid grid-cols-5 h-[56px] bg-white border-t border-line shrink-0">
              {[
                { id: 'overview', label: 'Home', icon: LayoutDashboard },
                { id: 'approvals', label: 'Leave', icon: CalendarOff },
                { id: 'team', label: 'Team', icon: Users },
                { id: 'projects', label: 'Work', icon: FolderKanban },
                { id: 'control', label: 'Lock', icon: ShieldAlert },
              ].map((item) => {
                const active = tab === item.id;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id as OwnerTab)}
                    className={`flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                      active ? 'text-gold-600' : 'text-ink-400'
                    }`}
                  >
                    <Icon size={17} strokeWidth={active ? 2.2 : 1.7} />
                    <span className="text-[9.5px] font-semibold">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
