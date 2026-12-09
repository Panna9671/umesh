import React, { useState } from 'react';
import { CalendarOff, Check, FileSpreadsheet, Plus, X } from 'lucide-react';
import { useVideolab } from '../../lib/videolabStore';
import type { LeaveRequest } from '../../lib/videolabTypes';
import { Modal, SectionCard, StatusText, statusTone } from '../../components/videolab/ui';

export default function Leave() {
  const { leaves, employees, setLeaveStatus, applyLeave, syncSingleTabNow, toast } = useVideolab();
  const [filter, setFilter] = useState('All');
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    employeeId: employees[0]?.id || '',
    type: 'Casual Leave',
    from: new Date().toISOString().slice(0, 10),
    to: new Date().toISOString().slice(0, 10),
    days: '1',
    reason: '',
  });

  const filtered = leaves.filter((l) => filter === 'All' || l.status === filter);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((m) => m.id === form.employeeId) || employees[0];
    const req: LeaveRequest = {
      id: `LV-${String(90 + leaves.length).padStart(4, '0')}`,
      employeeId: emp?.id || 'VL-2024-001',
      employee: emp?.name || 'Editor',
      type: form.type,
      from: form.from,
      to: form.to,
      days: Number(form.days) || 1,
      reason: form.reason.trim() || 'Personal leave',
      status: 'Pending',
      appliedOn: new Date().toISOString().slice(0, 10),
    };
    applyLeave(req);
    toast('ok', 'Leave request submitted', `${req.employee} · ${req.days} day(s)`);
    setForm({ ...form, reason: '' });
    setAddOpen(false);
  };

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
            <CalendarOff size={20} className="text-gold-600" /> Leave Management
          </h1>
          <p className="text-[12px] text-ink-600">
            {leaves.filter((l) => l.status === 'Pending').length} pending requests awaiting owner decision
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => syncSingleTabNow('Leave', 'Sync Leave tab to Google Sheets.')}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-ink-900 cursor-pointer"
          >
            <FileSpreadsheet size={13} className="text-emerald-700" /> Sync to Sheet
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-gold-300 text-[11.5px] font-bold cursor-pointer"
          >
            <Plus size={14} /> Apply Leave
          </button>
        </div>
      </div>

      <SectionCard
        title="Leave Applications"
        sub="Approvals immediately sync to Audit Logs & Google Sheets Leave tab"
        right={
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {['All', 'Pending', 'Approved', 'Rejected'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition ${
                  filter === st ? 'bg-white text-ink-900 shadow-xs' : 'text-ink-600 hover:text-ink-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-[10.5px] font-bold text-ink-400">
                <th className="py-2 pr-3">Employee</th>
                <th className="py-2 px-3">Type</th>
                <th className="py-2 px-3">Dates</th>
                <th className="py-2 px-3 text-right">Days</th>
                <th className="py-2 px-3">Reason</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 pl-3 text-right">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 text-[12px]">
              {filtered.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3">
                    <p className="font-bold text-ink-900">{l.employee}</p>
                    <p className="text-[10.5px] text-ink-400 font-mono">{l.id}</p>
                  </td>
                  <td className="py-2.5 px-3 text-ink-600">{l.type}</td>
                  <td className="py-2.5 px-3 font-mono text-[11.5px] tnum text-ink-900">
                    {l.from} → {l.to}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold tnum">{l.days}</td>
                  <td className="py-2.5 px-3 text-ink-600 max-w-[260px] truncate">{l.reason}</td>
                  <td className="py-2.5 px-3">
                    <StatusText label={l.status} tone={statusTone(l.status)} />
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    {l.status === 'Pending' ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setLeaveStatus(l.id, 'Approved')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 cursor-pointer"
                        >
                          <Check size={12} /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => setLeaveStatus(l.id, 'Rejected')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-50 text-red-700 text-[11px] font-semibold hover:bg-red-100 cursor-pointer"
                        >
                          <X size={12} /> Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-ink-400">Decided</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Apply Leave Request">
        <form onSubmit={handleApply} className="space-y-3 text-[12px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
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
              <label className="block font-semibold text-ink-600 mb-1">Leave Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 bg-white"
              >
                <option>Casual Leave</option>
                <option>Sick Leave</option>
                <option>Emergency Leave</option>
                <option>Festival Leave</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">From Date</label>
              <input
                type="date"
                value={form.from}
                onChange={(e) => setForm({ ...form, from: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">To Date</label>
              <input
                type="date"
                value={form.to}
                onChange={(e) => setForm({ ...form, to: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Total Days</label>
              <input
                type="number"
                min={1}
                value={form.days}
                onChange={(e) => setForm({ ...form, days: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-ink-600 mb-1">Reason *</label>
              <textarea
                required
                rows={2}
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="Reason for leave..."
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
              Submit Request
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
