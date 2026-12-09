import React from 'react';
import { Activity, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { useVideolab } from '../../lib/videolabStore';
import { SectionCard, StatusText, statusTone } from '../../components/videolab/ui';

export default function TaskMonitor() {
  const { tasks, setTaskStatus } = useVideolab();
  const inProgress = tasks.filter((t) => t.status === 'In Progress');
  const overdue = tasks.filter((t) => t.status === 'Overdue');
  const inReview = tasks.filter((t) => t.status === 'In Review');

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      <div>
        <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
          <Activity size={20} className="text-gold-600" /> Live Task Monitoring
        </h1>
        <p className="text-[12px] text-ink-600">
          Real-time editing bay progress · estimated vs actual hours · immediate escalation controls
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-line p-4 shadow-card">
          <p className="text-[11px] font-semibold text-ink-400">Active Timers Running</p>
          <p className="text-[24px] font-extrabold text-ink-900 tnum mt-1">{inProgress.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-line p-4 shadow-card">
          <p className="text-[11px] font-semibold text-ink-400">Awaiting QA Review</p>
          <p className="text-[24px] font-extrabold text-info tnum mt-1">{inReview.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-line p-4 shadow-card">
          <p className="text-[11px] font-semibold text-ink-400">Overdue Alerts</p>
          <p className="text-[24px] font-extrabold text-red-600 tnum mt-1">{overdue.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionCard title="Active on Editing Bays" sub="Currently in progress with live time tracking">
          <div className="space-y-3">
            {inProgress.map((t) => {
              const pct = Math.min(100, Math.round((t.actualHours / Math.max(1, t.estHours)) * 100));
              return (
                <div key={t.id} className="p-3 rounded-lg border border-line bg-slate-50/60 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[12.5px] font-bold text-ink-900">{t.title}</p>
                      <p className="text-[11px] text-ink-600">
                        {t.assignee} · {t.project}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTaskStatus(t.id, 'Completed')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 cursor-pointer whitespace-nowrap"
                    >
                      <CheckCircle2 size={12} /> Complete
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-mono tnum text-ink-600">
                    <Clock size={12} />
                    <span>
                      {t.actualHours}h / {t.estHours}h ({pct}%)
                    </span>
                    <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-gold-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard title="Overdue & Review Attention" sub="Tasks requiring owner follow-up or approval">
          <div className="space-y-3">
            {[...overdue, ...inReview].map((t) => (
              <div key={t.id} className="p-3 rounded-lg border border-line bg-white flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {t.status === 'Overdue' && <AlertTriangle size={13} className="text-red-600 shrink-0" />}
                    <p className="text-[12.5px] font-bold text-ink-900 truncate">{t.title}</p>
                  </div>
                  <p className="text-[11px] text-ink-600 mt-0.5">
                    {t.assignee} · Due <span className="font-mono">{t.deadline}</span>
                  </p>
                  <div className="mt-1">
                    <StatusText label={t.status} tone={statusTone(t.status)} />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTaskStatus(t.id, 'Completed')}
                  className="px-2.5 py-1 rounded-md border border-line hover:bg-slate-50 text-[11px] font-semibold text-ink-900 cursor-pointer whitespace-nowrap"
                >
                  Approve Done
                </button>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
