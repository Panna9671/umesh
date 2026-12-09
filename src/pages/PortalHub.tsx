import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckSquare,
  FileSpreadsheet,
  LayoutDashboard,
  Monitor,
  Smartphone,
  Users,
} from 'lucide-react';
import { useVideolab } from '../lib/videolabStore';
import { VideolabLogo } from '../components/videolab/Brand';

export default function PortalHub() {
  const navigate = useNavigate();
  const { employees, tasks, projects, sheets, googleAuthenticated } = useVideolab();

  const apps = [
    {
      num: '01',
      title: 'Admin Web Console',
      subtitle: '18 studio management modules · Google Sheets Live DB',
      desc: 'Manage employees, clients, wedding projects, tasks, attendance, paid breaks, payroll, workstations, system locks, and live reports.',
      icon: LayoutDashboard,
      cta: 'Open Admin Console',
      to: '/admin',
    },
    {
      num: '02',
      title: 'Editor Windows Desktop',
      subtitle: 'Bay 04 · Divyesh Patel · PC-VL-01',
      desc: 'Live shift check-in, 1-hour paid break timer, Premiere Pro / DaVinci task timer, deliverable submission, and instant leave requests.',
      icon: Monitor,
      cta: 'Launch Editor Desktop',
      to: '/editor',
    },
    {
      num: '03',
      title: 'Owner iOS Pocket Studio',
      subtitle: 'Umesh Bhai · Mobile Command',
      desc: 'Approve leave between wedding ceremonies, inspect live bay attendance, track project completion, and trigger Emergency PC Lock remotely.',
      icon: Smartphone,
      cta: 'Open Owner iOS',
      to: '/owner',
    },
  ];

  return (
    <div className="min-h-screen bg-navy-950 text-white flex flex-col">
      <header className="border-b border-white/[.08] px-6 sm:px-10 h-16 flex items-center justify-between gap-6">
        <VideolabLogo />
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate('/admin/settings')}
            className="hidden sm:inline-flex items-center gap-1.5 text-[12px] font-semibold text-gold-300 hover:text-gold-400 cursor-pointer"
          >
            <FileSpreadsheet size={14} />
            {sheets.spreadsheetId && googleAuthenticated ? 'Google Sheets Connected' : 'Connect Google Sheets'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gold-500 hover:bg-gold-600 text-navy-950 text-[12px] font-bold cursor-pointer transition"
          >
            Open Admin Dashboard <ArrowRight size={13} />
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 sm:px-10 py-12 space-y-10">
        <div className="max-w-2xl space-y-4">
          <p className="text-[11px] font-semibold tracking-[0.2em] text-gold-400">
            PHOTOGRAPHY · VIDEOGRAPHY · CINEMATOGRAPHY SUITE
          </p>
          <h1 className="font-display text-[36px] sm:text-[48px] font-bold leading-[1.1] text-white">
            Every bay, task &amp; deadline — under control.
          </h1>
          <p className="text-[14px] text-white/65 leading-relaxed">
            Built for <strong>Umesh Bhai</strong> and the VIDEOLAB studio team — scaling from 14 editors to 70+
            workstations with every form and update synced live to your Google Sheets database.
          </p>
          <div className="flex flex-wrap items-center gap-6 pt-2 text-[12px] text-white/75">
            <span className="inline-flex items-center gap-1.5">
              <Users size={14} className="text-gold-400" /> {employees.length} Studio Team
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckSquare size={14} className="text-gold-400" /> {tasks.length} Tracked Tasks
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileSpreadsheet size={14} className="text-gold-400" /> {projects.length} Active &amp; Delivered Projects
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {apps.map((app) => (
            <div
              key={app.num}
              className="rounded-2xl border border-white/10 bg-navy-900/90 p-6 flex flex-col justify-between gap-6 hover:border-gold-500/50 transition"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold text-gold-400">APPLICATION {app.num}</span>
                  <app.icon size={20} className="text-gold-300" />
                </div>
                <div>
                  <h2 className="font-display text-[20px] font-bold text-white">{app.title}</h2>
                  <p className="text-[11.5px] text-gold-300/80 mt-0.5">{app.subtitle}</p>
                </div>
                <p className="text-[12.5px] text-white/65 leading-relaxed">{app.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate(app.to)}
                className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-xl bg-white/10 hover:bg-gold-500 hover:text-navy-950 text-white text-[12px] font-bold transition cursor-pointer"
              >
                {app.cta} <ArrowRight size={14} />
              </button>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
