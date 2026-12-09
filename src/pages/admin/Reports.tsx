import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  MessageSquareShare,
  RefreshCw,
} from 'lucide-react';
import {
  buildStudioWhatsAppSummary,
  exportStudioWorkbookXlsx,
  exportTabCsv,
  STUDIO_SHEET_TABS,
} from '../../lib/googleSheetsDb';
import {
  CATEGORY_SPLIT,
  formatINR,
  MONTHLY_TASKS,
  useVideolab,
} from '../../lib/videolabStore';
import type { SheetTabName } from '../../lib/videolabTypes';
import { SectionCard } from '../../components/videolab/ui';

const PIE_COLORS = ['#0b1526', '#c9a227', '#1e3454', '#b08d3e', '#1d5fd6', '#15803d', '#8a94a6'];

export default function Reports() {
  const navigate = useNavigate();
  const {
    snapshot,
    tasks,
    payroll,
    attendance,
    sheets,
    googleAuthenticated,
    pullFromGoogleSheets,
    pushAllToGoogleSheets,
    toast,
  } = useVideolab();

  const [selectedCsvTab, setSelectedCsvTab] = useState<SheetTabName>('Attendance');
  const waReport = buildStudioWhatsAppSummary(snapshot);

  const isSheetConnected = Boolean(sheets.spreadsheetId && googleAuthenticated);
  const taskEstVsActual = tasks.slice(0, 8).map((t) => ({
    name: t.id,
    est: t.estHours,
    actual: t.actualHours,
  }));

  const handleCopyWhatsApp = async () => {
    try {
      await navigator.clipboard.writeText(waReport);
      toast('ok', 'Daily WhatsApp report copied', 'Paste directly into any WhatsApp group or chat.');
    } catch {
      toast('err', 'Copy failed', 'Please select and copy the text manually.');
    }
  };

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
            <BarChart3 size={20} className="text-gold-600" /> Reports & Analytics
          </h1>
          <p className="text-[12px] text-ink-600">
            Pull live studio data directly from Google Sheets, export multi-tab Excel reports, or share daily WhatsApp
            summaries
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isSheetConnected ? (
            <button
              type="button"
              disabled={sheets.syncing}
              onClick={pullFromGoogleSheets}
              className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-[11.5px] font-semibold text-emerald-800 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={13} className={sheets.syncing ? 'animate-spin' : ''} /> Pull Latest from Google Sheet
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/admin/settings')}
              className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-gold-400 bg-amber-50 hover:bg-amber-100 text-[11.5px] font-bold text-gold-700 cursor-pointer"
            >
              <FileSpreadsheet size={13} /> Connect Google Sheet
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              exportStudioWorkbookXlsx(snapshot);
              toast('ok', 'Full Excel report downloaded', 'All 10 studio tabs exported to .xlsx');
            }}
            className="flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-gold-300 text-[11.5px] font-bold cursor-pointer"
          >
            <Download size={13} /> Download 10-Tab Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* Google Sheets Report Center */}
      <SectionCard
        title="Google Sheets Live Report Hub"
        sub={
          isSheetConnected
            ? `Connected to "${sheets.spreadsheetTitle}" · ${sheets.lastSyncSummary || 'Ready'}`
            : 'Link your Google Sheet in Settings to auto-fill entries and pull live reports here'
        }
        right={
          isSheetConnected && (
            <a
              href={sheets.spreadsheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11.5px] font-bold text-info hover:underline"
            >
              Open Google Sheet <ExternalLink size={12} />
            </a>
          )
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold text-ink-400">Live Report Totals</p>
            <p className="text-[13px] font-bold text-ink-900 tnum">
              {attendance.filter((a) => a.status === 'Present' || a.status === 'Late').length} Present Today ·{' '}
              {tasks.filter((t) => t.status === 'Completed').length} Tasks Completed
            </p>
            <p className="text-[11.5px] text-ink-600 font-mono tnum">
              Total Payroll: {formatINR(payroll.reduce((s, p) => s + p.net, 0))}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={selectedCsvTab}
              onChange={(e) => setSelectedCsvTab(e.target.value as SheetTabName)}
              className="flex-1 h-9 rounded-lg border border-line bg-white px-3 text-[12px]"
            >
              {STUDIO_SHEET_TABS.map((tab) => (
                <option key={tab} value={tab}>
                  {tab} Tab
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => exportTabCsv(selectedCsvTab, snapshot)}
              className="h-9 px-3 rounded-lg border border-line bg-slate-50 hover:bg-slate-100 text-[11.5px] font-semibold text-ink-900 cursor-pointer whitespace-nowrap"
            >
              Export CSV
            </button>
          </div>
          <div className="flex justify-end gap-2">
            {isSheetConnected && (
              <button
                type="button"
                onClick={pushAllToGoogleSheets}
                className="h-9 px-3.5 rounded-lg bg-gold-500 hover:bg-gold-600 text-navy-950 text-[11.5px] font-bold cursor-pointer whitespace-nowrap"
              >
                Push Fresh Snapshot
              </button>
            )}
          </div>
        </div>
      </SectionCard>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionCard title="Work Category Mix" sub="Where editing hours actually go">
          <div className="h-[240px] flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={CATEGORY_SPLIT}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={88}
                  paddingAngle={2}
                >
                  {CATEGORY_SPLIT.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#e4e6ec', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="w-40 space-y-1.5 text-[11.5px] shrink-0">
              {CATEGORY_SPLIT.map((c, i) => (
                <div key={c.name} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 truncate">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                    />
                    <span className="text-ink-600 truncate">{c.name}</span>
                  </span>
                  <span className="font-mono font-bold text-ink-900 tnum">{c.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Assigned vs Completed — 6 Months" sub="Studio throughput across wedding season">
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_TASKS}>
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

        <SectionCard title="Estimated vs Actual Duration" sub="Per task — editing hours logged">
          <div className="h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={taskEstVsActual}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e6ec" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#8a94a6' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#8a94a6' }} axisLine={false} tickLine={false} width={28} />
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#e4e6ec', fontSize: 12 }} />
                <Bar dataKey="est" name="Estimated (h)" fill="#dce4ef" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actual" name="Actual (h)" fill="#14263f" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        {/* Daily WhatsApp Studio Report Generator */}
        <SectionCard
          title="Daily WhatsApp Summary Report"
          sub="Generated from your live Attendance & Tasks data (synced with Google Sheets)"
          right={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-line bg-white hover:bg-slate-50 text-[11px] font-semibold text-ink-900 cursor-pointer"
              >
                <Copy size={12} /> Copy
              </button>
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(waReport)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
              >
                <MessageSquareShare size={12} /> Send WhatsApp
              </a>
            </div>
          }
        >
          <pre className="text-[11.5px] font-mono bg-slate-50 border border-line rounded-lg p-3 max-h-[220px] overflow-y-auto slim-scroll whitespace-pre-wrap text-ink-900 leading-relaxed">
            {waReport}
          </pre>
        </SectionCard>
      </div>
    </div>
  );
}
