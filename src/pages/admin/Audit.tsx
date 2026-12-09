import React, { useState } from 'react';
import { FileSpreadsheet, ScrollText } from 'lucide-react';
import { useVideolab } from '../../lib/videolabStore';
import { SearchField, SectionCard } from '../../components/videolab/ui';

export default function Audit() {
  const { audit, syncSingleTabNow } = useVideolab();
  const [search, setSearch] = useState('');

  const filtered = audit.filter(
    (a) =>
      !search.trim() ||
      a.action.toLowerCase().includes(search.toLowerCase()) ||
      a.entity.toLowerCase().includes(search.toLowerCase()) ||
      a.user.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
            <ScrollText size={20} className="text-gold-600" /> Audit Logs
          </h1>
          <p className="text-[12px] text-ink-600">
            Immutable record of studio changes · auto-appended to the Google Sheets AuditLogs tab
          </p>
        </div>
        <button
          type="button"
          onClick={() => syncSingleTabNow('AuditLogs', 'Sync AuditLogs tab to Google Sheets.')}
          className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-ink-900 cursor-pointer"
        >
          <FileSpreadsheet size={13} className="text-emerald-700" /> Sync to Sheet
        </button>
      </div>

      <SectionCard
        title="Security & Activity Ledger"
        sub={`${audit.length} logged events`}
        right={<SearchField value={search} onChange={setSearch} placeholder="Search action, entity..." className="w-56" />}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-[10.5px] font-bold text-ink-400">
                <th className="py-2 pr-3">ID & Time</th>
                <th className="py-2 px-3">Actor</th>
                <th className="py-2 px-3">Action</th>
                <th className="py-2 px-3">Entity</th>
                <th className="py-2 px-3">Change</th>
                <th className="py-2 pl-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 text-[12px]">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3 font-mono text-[11px] text-ink-600 whitespace-nowrap tnum">
                    <p className="font-bold text-ink-900">{a.id}</p>
                    <p className="text-ink-400">{a.time}</p>
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-ink-900">{a.user}</td>
                  <td className="py-2.5 px-3 font-mono text-[11px] font-bold text-navy-800">{a.action}</td>
                  <td className="py-2.5 px-3 text-ink-900">{a.entity}</td>
                  <td className="py-2.5 px-3 text-[11.5px] text-ink-600">
                    {a.oldValue} → <strong className="text-ink-900">{a.newValue}</strong>
                  </td>
                  <td className="py-2.5 pl-3 text-ink-600 max-w-[260px]">{a.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
