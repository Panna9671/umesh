import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarOff,
  CheckCircle2,
  Clock,
  Coffee,
  Lock,
  LogIn,
  LogOut,
  Monitor,
  Play,
} from 'lucide-react';
import { APP_USAGE, useVideolab } from '../../lib/videolabStore';
import { VideolabMark } from '../../components/videolab/Brand';

export default function EditorDesktop() {
  const navigate = useNavigate();
  const {
    tasks,
    setTaskStatus,
    globalLocked,
    editorCheckedIn,
    setEditorCheckedIn,
    editorOnBreak,
    setEditorOnBreak,
    activeTaskId,
    setActiveTaskId,
    taskTimerStart,
    setTaskTimerStart,
    addAttendance,
    addBreak,
    applyLeave,
    toast,
  } = useVideolab();

  const [now, setNow] = useState(Date.now());
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveDate, setLeaveDate] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 10));

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const myTasks = tasks.filter((t) => t.assigneeId === 'VL-2024-001');
  const activeTask = myTasks.find((t) => t.id === activeTaskId) || myTasks[0];

  const elapsedSec = Math.max(0, Math.floor((now - taskTimerStart) / 1000));
  const hrs = String(Math.floor(elapsedSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((elapsedSec % 3600) / 60)).padStart(2, '0');
  const secs = String(elapsedSec % 60).padStart(2, '0');

  const handleToggleCheckIn = () => {
    const next = !editorCheckedIn;
    setEditorCheckedIn(next);
    const timeStr = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    addAttendance({
      id: `ATT-${Date.now().toString().slice(-4)}`,
      date: new Date().toISOString().slice(0, 10),
      employeeId: 'VL-2024-001',
      employee: 'Divyesh Patel',
      department: 'Editing',
      checkIn: next ? timeStr : '09:58',
      checkOut: next ? 'Active' : timeStr,
      officeHours: next ? 0.5 : 8.5,
      status: 'Present',
      location: 'Surat HQ — Bay 04',
      workSummary: activeTask ? `${activeTask.title} (${activeTask.project})` : 'Studio editing shift',
    });
    toast('ok', next ? 'Checked in — Bay 04' : 'Checked out — Bay 04', `Logged at ${timeStr}`);
  };

  const handleToggleBreak = () => {
    const next = !editorOnBreak;
    setEditorOnBreak(next);
    if (!next) {
      addBreak({
        id: `BRK-${Date.now().toString().slice(-4)}`,
        date: new Date().toISOString().slice(0, 10),
        employeeId: 'VL-2024-001',
        employee: 'Divyesh Patel',
        startTime: '13:00',
        endTime: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
        durationMin: 42,
        allowanceMin: 60,
        extraMin: 0,
        status: 'Within Limit',
        note: 'Logged via Editor Desktop',
      });
    }
    toast('info', next ? 'Break started (60 min allowance)' : 'Break ended — logged');
  };

  const handleQuickLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveReason.trim()) return;
    applyLeave({
      id: `LV-${Date.now().toString().slice(-4)}`,
      employeeId: 'VL-2024-001',
      employee: 'Divyesh Patel',
      type: 'Casual Leave',
      from: leaveDate,
      to: leaveDate,
      days: 1,
      reason: leaveReason.trim(),
      status: 'Pending',
      appliedOn: new Date().toISOString().slice(0, 10),
    });
    setLeaveReason('');
    toast('ok', 'Leave submitted to Owner', 'Visible immediately in Admin & Owner iOS.');
  };

  return (
    <div className="min-h-screen bg-[#0c1626] p-4 sm:p-6 flex flex-col justify-between gap-4">
      {/* Top helper strip */}
      <div className="max-w-[1280px] w-full mx-auto flex flex-wrap items-center justify-between gap-3 text-white/80 text-[12px]">
        <button
          type="button"
          onClick={() => navigate('/admin')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 font-semibold cursor-pointer"
        >
          <ArrowLeft size={14} /> Back to Admin Dashboard
        </button>
        <span className="font-mono text-[11px] text-gold-300">
          VIDEOLAB Desktop · PC-VL-01 · Divyesh Patel (Senior Video Editor)
        </span>
      </div>

      {/* Simulated Windows App Window */}
      <div className="relative max-w-[1280px] w-full mx-auto flex-1 bg-canvas rounded-2xl border border-white/15 shadow-2xl overflow-hidden flex flex-col">
        {/* Window Titlebar */}
        <div className="h-11 bg-navy-900 text-white px-4 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <VideolabMark size={22} />
            <span className="text-[12px] font-bold tracking-wide text-gold-300">
              VIDEOLAB Desktop — Divyesh Patel
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono text-white/60">
            <span>Bay 04 · 192.168.1.41</span>
            <span className={editorCheckedIn ? 'text-emerald-400' : 'text-amber-400'}>
              {editorCheckedIn ? '● Checked In' : '● Offline'}
            </span>
          </div>
        </div>

        {/* Global Lock Overlay */}
        {globalLocked && (
          <div className="absolute inset-0 top-11 z-40 bg-navy-950/95 text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-400">
              <Lock size={28} />
            </div>
            <h2 className="font-display text-[26px] font-bold">Workstation Locked by Studio Owner</h2>
            <p className="text-[13px] text-white/70 max-w-md">
              Global Emergency Lock is active. Contact Umesh Bhai or lift the lock from Admin → System Control or Owner
              iOS.
            </p>
            <button
              type="button"
              onClick={() => navigate('/admin/system-control')}
              className="px-4 py-2 rounded-lg bg-gold-500 text-navy-950 text-[12px] font-bold cursor-pointer"
            >
              Go to System Control →
            </button>
          </div>
        )}

        {/* Workspace Content */}
        <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1">
          {/* Left: Shift, Timer, Software */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-line p-4 space-y-3">
              <p className="text-[11px] font-bold text-ink-400">SHIFT &amp; BREAK CONTROLS</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleToggleCheckIn}
                  className={`flex items-center justify-center gap-1.5 h-10 rounded-lg text-[12px] font-bold cursor-pointer ${
                    editorCheckedIn
                      ? 'bg-red-50 text-red-700 hover:bg-red-100'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  {editorCheckedIn ? (
                    <>
                      <LogOut size={14} /> Check Out
                    </>
                  ) : (
                    <>
                      <LogIn size={14} /> Check In
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleToggleBreak}
                  className={`flex items-center justify-center gap-1.5 h-10 rounded-lg text-[12px] font-bold cursor-pointer ${
                    editorOnBreak
                      ? 'bg-amber-500 text-navy-950'
                      : 'bg-slate-100 text-ink-900 hover:bg-slate-200'
                  }`}
                >
                  <Coffee size={14} /> {editorOnBreak ? 'End Break' : 'Start Break'}
                </button>
              </div>
            </div>

            <div className="bg-navy-900 text-white rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-[11px] text-gold-300 font-semibold">
                <span className="flex items-center gap-1.5">
                  <Clock size={13} /> LIVE TASK TIMER
                </span>
                <span className="font-mono">{activeTask?.id}</span>
              </div>
              <p className="font-mono text-[32px] font-bold tnum tracking-tight">
                {hrs}:{mins}:{secs}
              </p>
              <p className="text-[12px] text-white/80 truncate">{activeTask?.title}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setTaskTimerStart(Date.now())}
                  className="flex-1 h-8 rounded-lg bg-white/10 hover:bg-white/15 text-[11.5px] font-semibold cursor-pointer"
                >
                  Reset Session
                </button>
                {activeTask && (
                  <button
                    type="button"
                    onClick={() => {
                      setTaskStatus(activeTask.id, 'Completed', {
                        completedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
                      });
                      toast('ok', 'Deliverable submitted', `${activeTask.id} marked Completed.`);
                    }}
                    className="flex-1 h-8 rounded-lg bg-gold-500 hover:bg-gold-600 text-navy-950 text-[11.5px] font-bold cursor-pointer"
                  >
                    Submit Done
                  </button>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-line p-4 space-y-2">
              <p className="text-[11px] font-bold text-ink-400 flex items-center gap-1.5">
                <Monitor size={13} /> ACTIVE SOFTWARE MONITOR
              </p>
              {APP_USAGE.slice(0, 4).map((a) => (
                <div key={a.app} className="flex items-center justify-between text-[12px] py-1 border-b border-line/50 last:border-0">
                  <span className="font-medium text-ink-900">{a.app}</span>
                  <span className="font-mono text-[11.5px] text-ink-600 tnum">{a.hours}h</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right 2 Cols: Assigned Tasks + Leave Application */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-xl border border-line p-4 space-y-3">
              <p className="text-[13px] font-bold text-ink-900">My Assigned Editing Tasks ({myTasks.length})</p>
              <div className="space-y-2.5">
                {myTasks.map((t) => (
                  <div
                    key={t.id}
                    className={`p-3 rounded-xl border transition ${
                      activeTaskId === t.id ? 'border-gold-500 bg-amber-50/30' : 'border-line bg-white'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-bold text-ink-900">{t.title}</p>
                        <p className="text-[11px] text-ink-400 font-mono">
                          {t.id} · {t.project} · Due {t.deadline} · {t.actualHours}/{t.estHours}h
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTaskId(t.id);
                            setTaskStatus(t.id, 'In Progress');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-navy-900 text-gold-300 text-[11px] font-bold cursor-pointer"
                        >
                          <Play size={11} /> Work on Task
                        </button>
                        {t.status !== 'Completed' && (
                          <button
                            type="button"
                            onClick={() => setTaskStatus(t.id, 'Completed')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            <CheckCircle2 size={11} /> Done
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-[11.5px] text-ink-600 mt-2 leading-relaxed">{t.instructions}</p>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleQuickLeave} className="bg-white rounded-xl border border-line p-4 space-y-3">
              <p className="text-[13px] font-bold text-ink-900 flex items-center gap-1.5">
                <CalendarOff size={15} className="text-gold-600" /> Quick Leave Application (Syncs to Owner &amp; Google
                Sheets)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="date"
                  value={leaveDate}
                  onChange={(e) => setLeaveDate(e.target.value)}
                  className="rounded-lg border border-line px-3 py-2 text-[12px]"
                />
                <input
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="Reason for leave..."
                  className="sm:col-span-2 rounded-lg border border-line px-3 py-2 text-[12px]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-navy-900 text-gold-300 text-[12px] font-bold cursor-pointer"
              >
                Send Leave Request to Umesh Bhai
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
