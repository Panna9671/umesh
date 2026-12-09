import { useMemo, useState } from 'react';
import {
  Eye,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { AttendanceRow, AttendanceStatus, MessageLanguage, UILanguage } from '../types';
import { computeDurationLabel } from '../utils/excelParser';
import { getT, STATUS_LABELS } from '../utils/i18n';
import { buildIndividualFollowUpUrl } from '../utils/whatsappFormatter';

interface AttendanceTableProps {
  lang: UILanguage;
  messageLang: MessageLanguage;
  reportDate: string;
  rows: AttendanceRow[];
  departments: string[];
  selectedStaff: string;
  onSelectStaff: (name: string) => void;
  onUpdateRow: (id: string, patch: Partial<AttendanceRow>) => void;
  onAddRow: () => void;
  onDeleteRow: (id: string) => void;
  onClearAll: () => void;
  onLoadSample: () => void;
}

const STATUS_OPTIONS: AttendanceStatus[] = ['present', 'absent', 'half-day', 'leave', 'late'];

function statusTextClass(status: AttendanceStatus): string {
  switch (status) {
    case 'present':
      return 'text-emerald-700';
    case 'absent':
      return 'text-red-600';
    case 'half-day':
    case 'late':
      return 'text-amber-700';
    case 'leave':
      return 'text-slate-600';
  }
}

export function AttendanceTable({
  lang,
  messageLang,
  reportDate,
  rows,
  departments,
  selectedStaff,
  onSelectStaff,
  onUpdateRow,
  onAddRow,
  onDeleteRow,
  onClearAll,
  onLoadSample,
}: AttendanceTableProps) {
  const t = getT(lang);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AttendanceStatus>('all');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (deptFilter !== 'ALL' && row.department !== deptFilter) return false;
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        row.department.toLowerCase().includes(q) ||
        row.workCount.toLowerCase().includes(q) ||
        row.workReport.toLowerCase().includes(q) ||
        row.extraFields.some(
          (ef) =>
            ef.label.toLowerCase().includes(q) || ef.value.toLowerCase().includes(q)
        ) ||
        row.phone.includes(q)
      );
    });
  }, [rows, search, statusFilter, deptFilter]);

  const counts = useMemo(() => {
    return {
      all: rows.length,
      present: rows.filter((r) => r.status === 'present').length,
      absent: rows.filter((r) => r.status === 'absent').length,
      'half-day': rows.filter((r) => r.status === 'half-day').length,
      leave: rows.filter((r) => r.status === 'leave').length,
      late: rows.filter((r) => r.status === 'late').length,
    };
  }, [rows]);

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Filter & Search Toolbar */}
      <div className="p-4 border-b border-slate-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-emerald-600"
            />
          </div>

          {/* Right Toolbar Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {departments.length > 0 && (
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                aria-label={t.allDepartments}
                className="text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-600"
              >
                <option value="ALL">{t.allDepartments}</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={onAddRow}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.addRow}
            </button>

            {rows.length > 0 ? (
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-600 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t.clearData}
              </button>
            ) : (
              <button
                type="button"
                onClick={onLoadSample}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-700 hover:text-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t.loadDemo}
              </button>
            )}
          </div>
        </div>

        {/* Interactive Segmented Status Filter Bar */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(['all', ...STATUS_OPTIONS] as const).map((key) => {
            const active = statusFilter === key;
            const label = key === 'all' ? t.allStatus : STATUS_LABELS[key][lang];
            const count = counts[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{label}</span>
                <span className="font-mono tabular-nums text-[11px] text-slate-400">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Data Grid */}
      {rows.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <p className="text-base font-semibold text-slate-900">{t.emptyTitle}</p>
          <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">{t.emptyDesc}</p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onAddRow}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
            >
              <Plus className="h-4 w-4" />
              {t.addRow}
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              {t.loadDemo}
            </button>
          </div>
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-slate-500">
          {lang === 'hi'
            ? 'खोज या फ़िल्टर से कोई एंट्री नहीं मिली।'
            : 'No entries match your current search or status filter.'}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 pl-4 pr-2 w-10 font-mono">#</th>
                <th className="py-2.5 px-2 min-w-[150px]">{t.colName}</th>
                <th className="py-2.5 px-2 min-w-[105px]">{t.colStatus}</th>
                <th className="py-2.5 px-2 min-w-[160px]">{t.colTiming}</th>
                <th className="py-2.5 px-2 min-w-[260px]">{t.colWork}</th>
                <th className="py-2.5 pl-2 pr-4 w-24 text-right">{t.colActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredRows.map((row, idx) => {
                const waFollowUp = buildIndividualFollowUpUrl(row, reportDate, messageLang);
                const duration = computeDurationLabel(row.inTime, row.outTime);
                const isSelected = selectedStaff !== 'ALL' && selectedStaff === row.name;

                return (
                  <tr
                    key={row.id}
                    className={`transition-colors align-top ${
                      isSelected ? 'bg-emerald-50/40' : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="py-3 pl-4 pr-2 font-mono text-xs text-slate-400 tabular-nums pt-3.5">
                      {idx + 1}
                    </td>

                    {/* Name & Department */}
                    <td className="py-2.5 px-2">
                      <input
                        type="text"
                        value={row.name}
                        onChange={(e) => onUpdateRow(row.id, { name: e.target.value })}
                        aria-label={t.colName}
                        placeholder={lang === 'hi' ? 'नाम लिखें' : 'Staff name'}
                        className="w-full text-sm font-medium text-slate-900 bg-transparent border border-transparent hover:border-slate-200 focus:border-emerald-600 focus:bg-white rounded px-1.5 py-1 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={row.department}
                        onChange={(e) => onUpdateRow(row.id, { department: e.target.value })}
                        aria-label={t.colDept}
                        placeholder={lang === 'hi' ? 'विभाग / टीम' : 'Department'}
                        className="w-full text-xs text-slate-500 bg-transparent border border-transparent hover:border-slate-200 focus:border-emerald-600 focus:bg-white rounded px-1.5 py-0.5 mt-0.5 focus:outline-none"
                      />
                    </td>

                    {/* Status Selector */}
                    <td className="py-2.5 px-2 pt-3">
                      <select
                        value={row.status}
                        onChange={(e) =>
                          onUpdateRow(row.id, { status: e.target.value as AttendanceStatus })
                        }
                        aria-label={t.colStatus}
                        className={`w-full text-xs font-semibold bg-white border border-slate-200 rounded-md px-2 py-1.5 focus:outline-none focus:border-emerald-600 ${statusTextClass(
                          row.status
                        )}`}
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st} className="text-slate-900 font-normal">
                            {STATUS_LABELS[st][lang]}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* In / Out Timings + Calculated Hours */}
                    <td className="py-2.5 px-2 pt-3">
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={row.inTime}
                          onChange={(e) => onUpdateRow(row.id, { inTime: e.target.value })}
                          placeholder="09:30 AM"
                          aria-label="In time"
                          className="w-[74px] text-xs font-mono tabular-nums text-slate-700 bg-transparent border border-slate-200/70 hover:border-slate-300 focus:border-emerald-600 focus:bg-white rounded px-1.5 py-1 focus:outline-none"
                        />
                        <span className="text-slate-300 text-xs">–</span>
                        <input
                          type="text"
                          value={row.outTime}
                          onChange={(e) => onUpdateRow(row.id, { outTime: e.target.value })}
                          placeholder="06:30 PM"
                          aria-label="Out time"
                          className="w-[74px] text-xs font-mono tabular-nums text-slate-700 bg-transparent border border-slate-200/70 hover:border-slate-300 focus:border-emerald-600 focus:bg-white rounded px-1.5 py-1 focus:outline-none"
                        />
                      </div>
                      {duration && (
                        <div className="mt-1 px-1 text-[11px] font-mono tabular-nums text-slate-400">
                          {duration}
                        </div>
                      )}
                    </td>

                    {/* Work Output / Qty + Daily Work Report + Extra Excel Columns */}
                    <td className="py-2.5 px-2 space-y-1">
                      <input
                        type="text"
                        value={row.workCount}
                        onChange={(e) => onUpdateRow(row.id, { workCount: e.target.value })}
                        placeholder={
                          lang === 'hi'
                            ? 'कितना काम किया (जैसे 4 Reels / 10 Tasks)'
                            : 'Work output / qty (e.g. 4 Reels, 10 Tasks)'
                        }
                        aria-label="Work output or quantity"
                        className="w-full text-xs font-medium text-emerald-800 bg-transparent border border-transparent hover:border-slate-200 focus:border-emerald-600 focus:bg-white rounded px-1.5 py-0.5 placeholder:text-slate-400 placeholder:font-normal focus:outline-none"
                      />
                      <textarea
                        rows={2}
                        value={row.workReport}
                        onChange={(e) => onUpdateRow(row.id, { workReport: e.target.value })}
                        placeholder={
                          lang === 'hi'
                            ? 'आज का काम या अनुपस्थिति का कारण लिखें...'
                            : 'Enter daily work completed or absence reason...'
                        }
                        aria-label={t.colWork}
                        className="w-full text-xs leading-relaxed text-slate-700 bg-transparent border border-transparent hover:border-slate-200 focus:border-emerald-600 focus:bg-white rounded px-1.5 py-1 resize-none focus:outline-none"
                      />
                      {row.extraFields.length > 0 && (
                        <div className="px-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500">
                          {row.extraFields.map((ef, efIdx) => (
                            <span key={`${ef.label}-${efIdx}`}>
                              <span className="text-slate-400">{ef.label}:</span>{' '}
                              <span className="text-slate-700 font-medium">{ef.value}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>

                    {/* Row Actions: View Name-Wise + Individual WhatsApp + Delete */}
                    <td className="py-3 pl-2 pr-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        {row.name.trim() && (
                          <button
                            type="button"
                            onClick={() =>
                              onSelectStaff(isSelected ? 'ALL' : row.name)
                            }
                            title={
                              lang === 'hi'
                                ? `${row.name} की पूरी डेली डिटेल देखें`
                                : `View ${row.name}'s daily details`
                            }
                            aria-label={`View ${row.name} details`}
                            className={`p-1.5 rounded-md transition-colors ${
                              isSelected
                                ? 'text-emerald-700 bg-emerald-100'
                                : 'text-slate-400 hover:text-slate-900 hover:bg-slate-100'
                            }`}
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                        )}
                        {waFollowUp && (
                          <a
                            href={waFollowUp}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={
                              lang === 'hi'
                                ? `${row.name} को WhatsApp मैसेज भेजें`
                                : `Send WhatsApp message to ${row.name}`
                            }
                            className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                          >
                            <MessageSquare className="h-4 w-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteRow(row.id)}
                          title={lang === 'hi' ? 'हटाएं' : 'Delete row'}
                          aria-label={`Delete ${row.name}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
