import React, { useState } from 'react';
import { AlertTriangle, Coffee, FileSpreadsheet, Plus } from 'lucide-react';
import { useVideolab } from '../../lib/videolabStore';
import type { BreakRecord } from '../../lib/videolabTypes';
import { Modal, SectionCard, StatusText, statusTone } from '../../components/videolab/ui';

export default function Breaks() {
  const { breaks, employees, addBreak, syncSingleTabNow, toast } = useVideolab();
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    employeeId: employees[0]?.id || '',
    startTime: '13:00',
    endTime: '13:55',
    durationMin: '55',
    note: 'Lunch break',
  });

  const overLimit = breaks.filter((b) => b.extraMin > 0);
  const avgDuration = Math.round(
    breaks.reduce((sum, b) => sum + b.durationMin, 0) / Math.max(1, breaks.length)
  );

  const handleLog = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((m) => m.id === form.employeeId) || employees[0];
    const dur = Number(form.durationMin) || 45;
    const extra = Math.max(0, dur - 60);
    const rec: BreakRecord = {
      id: `BRK-${String(breaks.length + 1).padStart(3, '0')}`,
      date: new Date().toISOString().slice(0, 10),
      employeeId: emp?.id || 'VL-2024-001',
      employee: emp?.name || 'Editor',
      startTime: form.startTime,
      endTime: form.endTime,
      durationMin: dur,
      allowanceMin: 60,
      extraMin: extra,
      status: extra > 0 ? 'Over Limit' : 'Within Limit',
      note: form.note.trim() || 'Daily break',
    };
    addBreak(rec);
    toast('ok', 'Break logged', `${rec.employee} — ${rec.durationMin} min`);
    setAddOpen(false);
  };

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
            <Coffee size={20} className="text-gold-600" /> Break Management
          </h1>
          <p className="text-[12px] text-ink-600">
            1 hour daily paid break allowance · automatic extra-break alerts synced to Google Sheets
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => syncSingleTabNow('Breaks', 'Sync Breaks tab to Google Sheets.')}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-ink-900 cursor-pointer"
          >
            <FileSpreadsheet size={13} className="text-emerald-700" /> Sync to Sheet
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-gold-300 text-[11.5px] font-bold cursor-pointer"
          >
            <Plus size={14} /> Log Break
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-line p-3.5 shadow-card">
          <p className="text-[11px] font-semibold text-ink-400">Logged Breaks Today</p>
          <p className="text-[22px] font-extrabold text-ink-900 tnum mt-0.5">{breaks.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-line p-3.5 shadow-card">
          <p className="text-[11px] font-semibold text-ink-400">Average Break Duration</p>
          <p className="text-[22px] font-extrabold text-navy-900 tnum mt-0.5">{avgDuration} min</p>
        </div>
        <div className="bg-white rounded-xl border border-line p-3.5 shadow-card">
          <p className="text-[11px] font-semibold text-ink-400">Over 60-min Allowance</p>
          <p className="text-[22px] font-extrabold text-amber-700 tnum mt-0.5">{overLimit.length}</p>
        </div>
      </div>

      <SectionCard title="Break Log" sub="Breaks are paid time up to 60 min/day">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-[10.5px] font-bold text-ink-400">
                <th className="py-2 pr-3">Editor</th>
                <th className="py-2 px-3">Date</th>
                <th className="py-2 px-3">Start</th>
                <th className="py-2 px-3">End</th>
                <th className="py-2 px-3 text-right">Total</th>
                <th className="py-2 px-3 text-right">Extra</th>
                <th className="py-2 pl-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 text-[12px]">
              {breaks.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3">
                    <p className="font-bold text-ink-900">{b.employee}</p>
                    <p className="text-[10.5px] text-ink-400">{b.note}</p>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11.5px] text-ink-600 tnum">{b.date}</td>
                  <td className="py-2.5 px-3 font-mono text-[11.5px] tnum">{b.startTime}</td>
                  <td className="py-2.5 px-3 font-mono text-[11.5px] tnum">{b.endTime}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold tnum">{b.durationMin} min</td>
                  <td className="py-2.5 px-3 text-right font-mono tnum">
                    {b.extraMin > 0 ? (
                      <span className="text-red-700 font-bold">+{b.extraMin} min</span>
                    ) : (
                      <span className="text-ink-400">0</span>
                    )}
                  </td>
                  <td className="py-2.5 pl-3">
                    <StatusText label={b.status} tone={statusTone(b.status)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {overLimit.length > 0 && (
          <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-[12px] text-amber-900">
            <AlertTriangle size={15} className="text-amber-600 mt-0.5 shrink-0" />
            <p>
              <strong>Extra-break alerts:</strong> {overLimit.length} editor(s) exceeded the 60-minute daily break
              allowance today.
            </p>
          </div>
        )}
      </SectionCard>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Log Studio Break">
        <form onSubmit={handleLog} className="space-y-3 text-[12px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-ink-600 mb-1">Employee</label>
              <select
                value={form.employeeId}
                onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 bg-white"
              >
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Start Time</label>
              <input
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">End Time</label>
              <input
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Duration (minutes)</label>
              <input
                type="number"
                value={form.durationMin}
                onChange={(e) => setForm({ ...form, durationMin: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Note</label>
              <input
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="px-4 py-2 rounded-lg border border-line text-ink-600 font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-navy-900 text-gold-300 font-bold cursor-pointer"
            >
              Save Break
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
