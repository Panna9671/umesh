import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, FileSpreadsheet, Plus, Wallet } from 'lucide-react';
import { formatINR, PAYROLL_TREND, useVideolab } from '../../lib/videolabStore';
import type { PayrollRecord } from '../../lib/videolabTypes';
import { Modal, SectionCard, StatusText, statusTone } from '../../components/videolab/ui';

export default function Payroll() {
  const { payroll, employees, addPayroll, setPayrollStatus, syncSingleTabNow, toast } = useVideolab();
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    employeeId: employees[0]?.id || '',
    month: 'November 2026',
    base: '42000',
    bonus: '3000',
    advance: '0',
    deduction: '0',
  });

  const totalNet = payroll.reduce((sum, p) => sum + p.net, 0);
  const totalBonus = payroll.reduce((sum, p) => sum + p.bonus, 0);
  const paidCount = payroll.filter((p) => p.status === 'Paid').length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((m) => m.id === form.employeeId) || employees[0];
    const base = Number(form.base) || 0;
    const bonus = Number(form.bonus) || 0;
    const advance = Number(form.advance) || 0;
    const deduction = Number(form.deduction) || 0;
    const net = Math.max(0, base + bonus - advance - deduction);

    const rec: PayrollRecord = {
      id: `SAL-2026-${String(payroll.length + 1).padStart(3, '0')}`,
      employeeId: emp?.id || 'VL-2024-001',
      employee: emp?.name || 'Editor',
      month: form.month,
      base,
      bonus,
      advance,
      deduction,
      net,
      status: 'Processing',
      paidOn: null,
    };
    addPayroll(rec);
    toast('ok', 'Payroll entry created', `${rec.employee} — Net ${formatINR(rec.net)}`);
    setAddOpen(false);
  };

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
            <Wallet size={20} className="text-gold-600" /> Salary & Payroll
          </h1>
          <p className="text-[12px] text-ink-600">
            Monthly disbursement register · bonuses, advances & deductions synced to Google Sheets
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => syncSingleTabNow('Payroll', 'Sync Payroll tab to Google Sheets.')}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-ink-900 cursor-pointer"
          >
            <FileSpreadsheet size={13} className="text-emerald-700" /> Sync to Sheet
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-gold-300 text-[11.5px] font-bold cursor-pointer"
          >
            <Plus size={14} /> Add Payroll
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-line p-4 shadow-card">
          <p className="text-[11px] font-semibold text-ink-400">Total Net Payable</p>
          <p className="text-[22px] font-extrabold text-ink-900 font-mono tnum mt-1">{formatINR(totalNet)}</p>
        </div>
        <div className="bg-white rounded-xl border border-line p-4 shadow-card">
          <p className="text-[11px] font-semibold text-ink-400">Performance Bonuses</p>
          <p className="text-[22px] font-extrabold text-gold-700 font-mono tnum mt-1">{formatINR(totalBonus)}</p>
        </div>
        <div className="bg-white rounded-xl border border-line p-4 shadow-card">
          <p className="text-[11px] font-semibold text-ink-400">Disbursed</p>
          <p className="text-[22px] font-extrabold text-emerald-700 tnum mt-1">
            {paidCount} / {payroll.length} staff
          </p>
        </div>
      </div>

      <SectionCard title="6-Month Payroll Outflow" sub="Studio-wide monthly salary disbursements (₹)">
        <div className="h-[190px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={PAYROLL_TREND}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e6ec" vertical={false} />
              <XAxis dataKey="m" tick={{ fontSize: 11, fill: '#8a94a6' }} axisLine={false} tickLine={false} />
              <YAxis
                tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                tick={{ fontSize: 11, fill: '#8a94a6' }}
                axisLine={false}
                tickLine={false}
                width={48}
              />
              <Tooltip
                formatter={(val: any) => formatINR(Number(val))}
                contentStyle={{ borderRadius: 10, borderColor: '#e4e6ec', fontSize: 12 }}
              />
              <Area type="monotone" dataKey="payroll" stroke="#c9a227" strokeWidth={2.5} fill="#c9a227" fillOpacity={0.14} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>

      <SectionCard title="Payroll Register" sub="Mark entries as Paid to stamp date and sync to Google Sheets">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-[10.5px] font-bold text-ink-400">
                <th className="py-2 pr-3">Employee</th>
                <th className="py-2 px-3">Month</th>
                <th className="py-2 px-3 text-right">Base</th>
                <th className="py-2 px-3 text-right">Bonus</th>
                <th className="py-2 px-3 text-right">Advance / Ded.</th>
                <th className="py-2 px-3 text-right">Net Payable</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 text-[12px]">
              {payroll.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3">
                    <p className="font-bold text-ink-900">{p.employee}</p>
                    <p className="text-[10.5px] text-ink-400 font-mono">{p.id}</p>
                  </td>
                  <td className="py-2.5 px-3 text-ink-600">{p.month}</td>
                  <td className="py-2.5 px-3 text-right font-mono tnum">{formatINR(p.base)}</td>
                  <td className="py-2.5 px-3 text-right font-mono tnum text-emerald-700">+{formatINR(p.bonus)}</td>
                  <td className="py-2.5 px-3 text-right font-mono tnum text-red-700">
                    -{formatINR(p.advance + p.deduction)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-ink-900 tnum">
                    {formatINR(p.net)}
                  </td>
                  <td className="py-2.5 px-3">
                    <StatusText label={p.status} tone={statusTone(p.status)} />
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    {p.status !== 'Paid' ? (
                      <button
                        type="button"
                        onClick={() => setPayrollStatus(p.id, 'Paid')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 cursor-pointer"
                      >
                        <CheckCircle2 size={12} /> Mark Paid
                      </button>
                    ) : (
                      <span className="font-mono text-[11px] text-ink-400">{p.paidOn || 'Paid'}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Payroll Entry">
        <form onSubmit={handleAdd} className="space-y-3 text-[12px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Employee</label>
              <select
                value={form.employeeId}
                onChange={(e) => {
                  const emp = employees.find((m) => m.id === e.target.value);
                  setForm({
                    ...form,
                    employeeId: e.target.value,
                    base: String(emp?.salary || 30000),
                  });
                }}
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
              <label className="block font-semibold text-ink-600 mb-1">Month</label>
              <input
                value={form.month}
                onChange={(e) => setForm({ ...form, month: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Base Salary (₹)</label>
              <input
                type="number"
                value={form.base}
                onChange={(e) => setForm({ ...form, base: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Bonus (₹)</label>
              <input
                type="number"
                value={form.bonus}
                onChange={(e) => setForm({ ...form, bonus: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Advance (₹)</label>
              <input
                type="number"
                value={form.advance}
                onChange={(e) => setForm({ ...form, advance: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Deduction (₹)</label>
              <input
                type="number"
                value={form.deduction}
                onChange={(e) => setForm({ ...form, deduction: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono"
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
              Save Payroll
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
