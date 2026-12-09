import React, { useMemo, useState } from 'react';
import { CalendarCheck, Download, FileSpreadsheet, Plus } from 'lucide-react';
import { exportTabCsv } from '../../lib/googleSheetsDb';
import { useVideolab } from '../../lib/videolabStore';
import type { AttendanceRecord, AttendanceStatus } from '../../lib/videolabTypes';
import { Modal, SearchField, SectionCard, StatusText, statusTone } from '../../components/videolab/ui';

export default function Attendance() {
  const { attendance, employees, snapshot, addAttendance, updateAttendanceStatus, syncSingleTabNow, toast } =
    useVideolab();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    employeeId: employees[0]?.id || '',
    checkIn: '10:00',
    checkOut: '19:00',
    officeHours: '8.5',
    status: 'Present' as AttendanceStatus,
    workSummary: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attendance.filter((a) => {
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.employee.toLowerCase().includes(q) ||
        a.department.toLowerCase().includes(q) ||
        a.workSummary.toLowerCase().includes(q) ||
        a.date.includes(q)
      );
    });
  }, [attendance, search, statusFilter]);

  const counts = {
    present: attendance.filter((a) => a.status === 'Present').length,
    late: attendance.filter((a) => a.status === 'Late').length,
    halfDay: attendance.filter((a) => a.status === 'Half Day').length,
    absent: attendance.filter((a) => a.status === 'Absent' || a.status === 'On Leave').length,
  };

  const handleLog = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((m) => m.id === form.employeeId) || employees[0];
    const rec: AttendanceRecord = {
      id: `ATT-${String(attendance.length + 1).padStart(3, '0')}`,
      date: form.date,
      employeeId: emp?.id || 'VL-2024-001',
      employee: emp?.name || 'Studio Staff',
      department: emp?.department || 'Editing',
      checkIn: form.checkIn,
      checkOut: form.checkOut,
      officeHours: Number(form.officeHours) || 0,
      status: form.status,
      location: emp?.location || 'Surat HQ',
      workSummary: form.workSummary.trim() || 'Daily editing & studio deliverables',
    };
    addAttendance(rec);
    toast('ok', 'Attendance logged', `${rec.employee} (${rec.date}) recorded.`);
    setForm({ ...form, workSummary: '' });
    setAddOpen(false);
  };

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
            <CalendarCheck size={20} className="text-gold-600" /> Attendance & Daily Work Log
          </h1>
          <p className="text-[12px] text-ink-600">
            Check-in / check-out · late · early departure · daily work summaries synced to Google Sheets
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportTabCsv('Attendance', snapshot)}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-ink-900 cursor-pointer"
          >
            <Download size={13} /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => syncSingleTabNow('Attendance', 'Sync Attendance tab to Google Sheets.')}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-ink-900 cursor-pointer"
          >
            <FileSpreadsheet size={13} className="text-emerald-700" /> Sync to Sheet
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-gold-300 text-[11.5px] font-bold cursor-pointer"
          >
            <Plus size={14} /> Mark Attendance
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-line p-3.5 shadow-card">
          <p className="text-[11px] font-semibold text-ink-400">On-Time Present</p>
          <p className="text-[22px] font-extrabold text-emerald-700 tnum mt-0.5">{counts.present}</p>
        </div>
        <div className="bg-white rounded-xl border border-line p-3.5 shadow-card">
          <p className="text-[11px] font-semibold text-ink-400">Late Check-in (&gt;10:15)</p>
          <p className="text-[22px] font-extrabold text-amber-700 tnum mt-0.5">{counts.late}</p>
        </div>
        <div className="bg-white rounded-xl border border-line p-3.5 shadow-card">
          <p className="text-[11px] font-semibold text-ink-400">Half Day</p>
          <p className="text-[22px] font-extrabold text-info tnum mt-0.5">{counts.halfDay}</p>
        </div>
        <div className="bg-white rounded-xl border border-line p-3.5 shadow-card">
          <p className="text-[11px] font-semibold text-ink-400">Absent / On Leave</p>
          <p className="text-[22px] font-extrabold text-red-700 tnum mt-0.5">{counts.absent}</p>
        </div>
      </div>

      <SectionCard
        title="Daily Attendance Register"
        sub="Shift 10:00–19:00 · Grace 10:15 · Every update auto-fills into the Google Sheets Attendance tab"
        right={
          <div className="flex items-center gap-2">
            <SearchField value={search} onChange={setSearch} placeholder="Search staff, work..." className="w-48" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded-lg border border-line bg-white px-2.5 text-[11.5px]"
            >
              <option value="All">All Status</option>
              <option value="Present">Present</option>
              <option value="Late">Late</option>
              <option value="Half Day">Half Day</option>
              <option value="Absent">Absent</option>
              <option value="On Leave">On Leave</option>
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-[10.5px] font-bold text-ink-400">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 px-3">Employee</th>
                <th className="py-2 px-3">Check-In</th>
                <th className="py-2 px-3">Check-Out</th>
                <th className="py-2 px-3 text-right">Office Hrs</th>
                <th className="py-2 px-3">Daily Work Done</th>
                <th className="py-2 pl-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 text-[12px]">
              {filtered.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3 font-mono text-[11.5px] text-ink-600 tnum whitespace-nowrap">
                    {a.date}
                  </td>
                  <td className="py-2.5 px-3">
                    <p className="font-bold text-ink-900">{a.employee}</p>
                    <p className="text-[10.5px] text-ink-400">
                      {a.department} · {a.location}
                    </p>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11.5px] tnum text-ink-900">{a.checkIn}</td>
                  <td className="py-2.5 px-3 font-mono text-[11.5px] tnum text-ink-900">{a.checkOut}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold tnum text-ink-900">
                    {a.officeHours}h
                  </td>
                  <td className="py-2.5 px-3 text-ink-600 max-w-[280px] truncate">{a.workSummary}</td>
                  <td className="py-2.5 pl-3">
                    <select
                      value={a.status}
                      onChange={(e) => updateAttendanceStatus(a.id, e.target.value as AttendanceStatus)}
                      className="rounded-md border border-line bg-white px-2 py-1 text-[11.5px] font-semibold text-ink-900"
                    >
                      <option value="Present">Present</option>
                      <option value="Late">Late</option>
                      <option value="Half Day">Half Day</option>
                      <option value="Absent">Absent</option>
                      <option value="On Leave">On Leave</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Log Daily Attendance & Work"
        subtitle="Automatically populates the Google Sheets Attendance tab when synced."
      >
        <form onSubmit={handleLog} className="space-y-3 text-[12px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Date</label>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Employee</label>
              <select
                value={form.employeeId}
                onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 bg-white"
              >
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} ({e.department})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Check-In Time</label>
              <input
                value={form.checkIn}
                onChange={(e) => setForm({ ...form, checkIn: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Check-Out Time</label>
              <input
                value={form.checkOut}
                onChange={(e) => setForm({ ...form, checkOut: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Office Hours</label>
              <input
                type="number"
                step="0.1"
                value={form.officeHours}
                onChange={(e) => setForm({ ...form, officeHours: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as AttendanceStatus })}
                className="w-full rounded-lg border border-line px-3 py-2 bg-white"
              >
                <option value="Present">Present</option>
                <option value="Late">Late</option>
                <option value="Half Day">Half Day</option>
                <option value="Absent">Absent</option>
                <option value="On Leave">On Leave</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-ink-600 mb-1">Daily Work Summary</label>
              <textarea
                rows={2}
                value={form.workSummary}
                onChange={(e) => setForm({ ...form, workSummary: e.target.value })}
                placeholder="e.g. Completed Rahul & Priya Highlight Cut + Colour Grade pass"
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500"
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
              Save Attendance
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
