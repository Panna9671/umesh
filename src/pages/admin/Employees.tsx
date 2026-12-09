import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, Plus, ShieldBan, ShieldCheck, Users } from 'lucide-react';
import { formatINR, useVideolab } from '../../lib/videolabStore';
import type { Employee } from '../../lib/videolabTypes';
import { Avatar, Modal, SearchField, SectionCard, StatusText, statusTone } from '../../components/videolab/ui';

export default function Employees() {
  const { employees, addEmployee, toggleEmployeeBlock, syncSingleTabNow, toast } = useVideolab();
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selected, setSelected] = useState<Employee | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    role: 'Video Editor',
    department: 'Editing',
    phone: '+91 ',
    email: '',
    salary: '32000',
    pcId: 'PC-VL-16',
    shift: '10:00 – 19:00',
    location: 'Surat HQ — Floor 2',
  });

  const departments = useMemo(
    () => ['All', ...Array.from(new Set(employees.map((e) => e.department)))],
    [employees]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (deptFilter !== 'All' && e.department !== deptFilter) return false;
      if (statusFilter !== 'All' && e.status !== statusFilter) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q) ||
        e.role.toLowerCase().includes(q) ||
        (e.pcId || '').toLowerCase().includes(q)
      );
    });
  }, [employees, search, deptFilter, statusFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const parts = form.name.trim().split(/\s+/);
    const initials =
      parts.length > 1
        ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
        : parts[0].slice(0, 2).toUpperCase();
    const newEmp: Employee = {
      id: `VL-2026-${String(employees.length + 1).padStart(3, '0')}`,
      name: form.name.trim(),
      role: form.role.trim() || 'Video Editor',
      department: form.department,
      phone: form.phone.trim(),
      email: form.email.trim() || `${form.name.toLowerCase().replace(/\s+/g, '.')}@videolab.in`,
      joining: new Date().toISOString().slice(0, 10),
      status: 'Active',
      salary: Number(form.salary) || 28000,
      salaryType: 'Monthly',
      initials,
      hue: (employees.length * 47 + 210) % 360,
      pcId: form.pcId.trim() || null,
      shift: form.shift,
      experience: 2,
      rating: 4.6,
      attendancePct: 100,
      tasksCompleted: 0,
      checkedIn: true,
      location: form.location,
    };
    addEmployee(newEmp);
    toast('ok', 'Employee added', `${newEmp.name} (${newEmp.id}) saved.`);
    setForm({
      name: '',
      role: 'Video Editor',
      department: 'Editing',
      phone: '+91 ',
      email: '',
      salary: '32000',
      pcId: `PC-VL-${employees.length + 2}`,
      shift: '10:00 – 19:00',
      location: 'Surat HQ — Floor 2',
    });
    setAddOpen(false);
  };

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
            <Users size={20} className="text-gold-600" /> Employee Management
          </h1>
          <p className="text-[12px] text-ink-600">
            {employees.length} studio staff · {employees.filter((e) => e.status === 'Active').length} active ·{' '}
            {employees.filter((e) => e.checkedIn).length} checked in today
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => syncSingleTabNow('Employees', 'Sync Employees roster to Google Sheets.')}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-ink-900 transition cursor-pointer"
          >
            <FileSpreadsheet size={13} className="text-emerald-700" /> Sync to Sheet
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-gold-300 text-[11.5px] font-bold transition cursor-pointer"
          >
            <Plus size={14} /> Add Employee
          </button>
        </div>
      </div>

      <SectionCard
        title="Studio Team Directory"
        sub="Click any row to inspect bay assignment, salary & performance"
        right={
          <div className="flex flex-wrap items-center gap-2">
            <SearchField value={search} onChange={setSearch} placeholder="Search name, ID, bay..." className="w-48" />
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="h-8 rounded-lg border border-line bg-white px-2.5 text-[11.5px] text-ink-900 outline-none"
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d === 'All' ? 'All Departments' : d}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded-lg border border-line bg-white px-2.5 text-[11.5px] text-ink-900 outline-none"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Blocked">Blocked</option>
              <option value="On Leave">On Leave</option>
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-[10.5px] font-bold text-ink-400">
                <th className="py-2 pr-3">Employee</th>
                <th className="py-2 px-3">Department</th>
                <th className="py-2 px-3">Workstation</th>
                <th className="py-2 px-3">Shift</th>
                <th className="py-2 px-3 text-right">Salary</th>
                <th className="py-2 px-3 text-right">Attendance</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 text-[12px]">
              {filtered.map((emp) => (
                <tr
                  key={emp.id}
                  onClick={() => setSelected(emp)}
                  className="hover:bg-slate-50/80 transition cursor-pointer"
                >
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar initials={emp.initials} hue={emp.hue} size={28} />
                      <div>
                        <p className="font-bold text-ink-900">{emp.name}</p>
                        <p className="text-[10.5px] text-ink-400 font-mono">
                          {emp.id} · {emp.role}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-ink-600">{emp.department}</td>
                  <td className="py-2.5 px-3 font-mono text-[11.5px] text-ink-900">{emp.pcId || '—'}</td>
                  <td className="py-2.5 px-3 text-ink-600 tnum">{emp.shift}</td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-ink-900 tnum">
                    {formatINR(emp.salary)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tnum text-ink-900">{emp.attendancePct}%</td>
                  <td className="py-2.5 px-3">
                    <StatusText label={emp.status} tone={statusTone(emp.status)} />
                  </td>
                  <td className="py-2.5 pl-3 text-right" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => toggleEmployeeBlock(emp.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                        emp.status === 'Blocked'
                          ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'bg-red-50 text-red-700 hover:bg-red-100'
                      }`}
                    >
                      {emp.status === 'Blocked' ? (
                        <>
                          <ShieldCheck size={12} /> Unblock
                        </>
                      ) : (
                        <>
                          <ShieldBan size={12} /> Block
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Employee Detail Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name || ''}
        subtitle={selected ? `${selected.id} · ${selected.role} · ${selected.department}` : ''}
      >
        {selected && (
          <div className="space-y-4 text-[12.5px]">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-slate-50 border border-line">
                <p className="text-[10.5px] text-ink-400">Monthly Salary</p>
                <p className="font-mono text-[15px] font-bold text-ink-900 mt-0.5 tnum">
                  {formatINR(selected.salary)}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-line">
                <p className="text-[10.5px] text-ink-400">Tasks Completed</p>
                <p className="font-mono text-[15px] font-bold text-ink-900 mt-0.5 tnum">
                  {selected.tasksCompleted} · ★ {selected.rating}
                </p>
              </div>
            </div>
            <div className="space-y-1.5 text-ink-600">
              <p>
                <strong className="text-ink-900">Phone:</strong> {selected.phone}
              </p>
              <p>
                <strong className="text-ink-900">Email:</strong> {selected.email}
              </p>
              <p>
                <strong className="text-ink-900">Location & Bay:</strong> {selected.location} ({selected.pcId || 'No PC'})
              </p>
              <p>
                <strong className="text-ink-900">Joining Date:</strong> {selected.joining} · {selected.experience} yrs exp
              </p>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Employee Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add New Studio Employee"
        subtitle="Automatically saved locally and synced to the Google Sheets Employees tab when connected."
      >
        <form onSubmit={handleCreate} className="space-y-3 text-[12px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Devansh Solanki"
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Role *</label>
              <input
                required
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Department</label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500 bg-white"
              >
                <option>Editing</option>
                <option>Colour Grading</option>
                <option>Photo & Album</option>
                <option>Cinematography</option>
                <option>Production</option>
                <option>Operations</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Monthly Salary (₹)</label>
              <input
                type="number"
                value={form.salary}
                onChange={(e) => setForm({ ...form, salary: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@videolab.in"
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Assigned Workstation</label>
              <input
                value={form.pcId}
                onChange={(e) => setForm({ ...form, pcId: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Bay / Location</label>
              <input
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="px-4 py-2 rounded-lg border border-line text-ink-600 font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-navy-900 text-gold-300 font-bold hover:bg-navy-800 cursor-pointer"
            >
              Save Employee
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
