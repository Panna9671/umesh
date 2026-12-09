import React from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { APP_USAGE, EDITOR_TIMELINE, WEEKLY_PRODUCTIVITY, useVideolab } from '../../lib/videolabStore';
import { Avatar, SectionCard } from '../../components/videolab/ui';

export default function Productivity() {
  const { employees } = useVideolab();

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      <div>
        <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
          <TrendingUp size={20} className="text-gold-600" /> Studio Productivity
        </h1>
        <p className="text-[12px] text-ink-600">
          Daily productive hours, approved editing software breakdown, and editor workstation timelines
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <SectionCard
          title="Weekly Productivity Score & Active Hours"
          sub="Studio-wide focus score (%) vs logged editing hours"
          className="lg:col-span-2"
        >
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={WEEKLY_PRODUCTIVITY}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e6ec" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#8a94a6' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" domain={[0, 100]} tick={{ fontSize: 11, fill: '#8a94a6' }} axisLine={false} tickLine={false} width={32} />
                <YAxis yAxisId="right" orientation="right" domain={[0, 10]} tick={{ fontSize: 11, fill: '#8a94a6' }} axisLine={false} tickLine={false} width={32} />
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#e4e6ec', fontSize: 12 }} />
                <Bar yAxisId="right" dataKey="hours" name="Avg Hours" fill="#1e3454" radius={[4, 4, 0, 0]} />
                <Line yAxisId="left" type="monotone" dataKey="score" name="Score %" stroke="#c9a227" strokeWidth={2.5} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Editing Software Breakdown" sub="Foreground hours today · Surat HQ">
          <div className="space-y-3">
            {APP_USAGE.map((app) => (
              <div key={app.app} className="space-y-1">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="font-semibold text-ink-900">{app.app}</span>
                  <span className="font-mono text-ink-600 tnum">
                    {app.hours}h · {app.approved ? 'Approved' : 'Unproductive'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${app.approved ? 'bg-navy-800' : 'bg-amber-500'}`}
                    style={{ width: `${Math.min(100, (app.hours / 6) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionCard title="Editor Performance Leaderboard" sub="Ranked by completed deliverables & attendance">
          <div className="space-y-2.5">
            {[...employees]
              .sort((a, b) => b.tasksCompleted - a.tasksCompleted)
              .slice(0, 7)
              .map((emp) => (
                <div key={emp.id} className="flex items-center justify-between py-1.5 border-b border-line/60 last:border-0 text-[12px]">
                  <div className="flex items-center gap-2.5">
                    <Avatar initials={emp.initials} hue={emp.hue} size={26} />
                    <div>
                      <p className="font-bold text-ink-900">{emp.name}</p>
                      <p className="text-[10.5px] text-ink-400">{emp.role}</p>
                    </div>
                  </div>
                  <div className="text-right font-mono tnum">
                    <p className="font-bold text-ink-900">{emp.tasksCompleted} tasks</p>
                    <p className="text-[10.5px] text-emerald-700">{emp.attendancePct}% att · ★ {emp.rating}</p>
                  </div>
                </div>
              ))}
          </div>
        </SectionCard>

        <SectionCard title="Bay 04 Live Activity Timeline" sub="Divyesh Patel · PC-VL-01 · Shift 10:00–19:00">
          <div className="space-y-2 max-h-[300px] overflow-y-auto slim-scroll pr-1">
            {EDITOR_TIMELINE.map((item, idx) => (
              <div key={idx} className="flex items-start gap-3 text-[12px] py-1 border-b border-line/50 last:border-0">
                <span className="font-mono text-[11px] font-bold text-navy-800 tnum w-11 shrink-0">
                  {item.t}
                </span>
                <p className="text-ink-600">{item.label}</p>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
