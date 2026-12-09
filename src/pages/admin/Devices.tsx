import React, { useState } from 'react';
import { FileSpreadsheet, Monitor } from 'lucide-react';
import { useVideolab } from '../../lib/videolabStore';
import type { DeviceStatus } from '../../lib/videolabTypes';
import { SearchField, SectionCard, StatusText, statusTone } from '../../components/videolab/ui';

export default function Devices() {
  const { devices, employees, setDeviceStatus, reassignDevice, syncSingleTabNow } = useVideolab();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const filtered = devices.filter((d) => {
    if (statusFilter !== 'All' && d.status !== statusFilter) return false;
    if (!search.trim()) return true;
    return (
      d.id.toLowerCase().includes(search.toLowerCase()) ||
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.assignedTo.toLowerCase().includes(search.toLowerCase()) ||
      d.gpu.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
            <Monitor size={20} className="text-gold-600" /> Device Management
          </h1>
          <p className="text-[12px] text-ink-600">
            {devices.length} studio editing bays · hardware inventory, IP binding & instant approval/revocation
          </p>
        </div>
        <button
          type="button"
          onClick={() => syncSingleTabNow('Devices', 'Sync Devices fleet tab to Google Sheets.')}
          className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-ink-900 cursor-pointer"
        >
          <FileSpreadsheet size={13} className="text-emerald-700" /> Sync to Sheet
        </button>
      </div>

      <SectionCard
        title="Workstation Fleet"
        sub="Approve, block, or reassign any editing PC"
        right={
          <div className="flex items-center gap-2">
            <SearchField value={search} onChange={setSearch} placeholder="Search bay, GPU, editor..." className="w-52" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded-lg border border-line bg-white px-2.5 text-[11.5px]"
            >
              <option value="All">All Status</option>
              <option value="Approved">Approved</option>
              <option value="Pending">Pending</option>
              <option value="Blocked">Blocked</option>
              <option value="Revoked">Revoked</option>
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-[10.5px] font-bold text-ink-400">
                <th className="py-2 pr-3">Workstation</th>
                <th className="py-2 px-3">Hardware Specs</th>
                <th className="py-2 px-3">Assigned Editor</th>
                <th className="py-2 px-3">Last Connected</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 pl-3 text-right">Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 text-[12px]">
              {filtered.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3">
                    <p className="font-bold text-ink-900 font-mono">{d.id}</p>
                    <p className="text-[10.5px] text-ink-400 font-mono">
                      {d.name} · {d.ip}
                    </p>
                  </td>
                  <td className="py-2.5 px-3 text-[11.5px] text-ink-600">
                    <p className="font-semibold text-ink-900">{d.gpu}</p>
                    <p className="text-[10.5px] text-ink-400">
                      {d.cpu} · {d.ram}
                    </p>
                  </td>
                  <td className="py-2.5 px-3">
                    <select
                      value={d.assignedToId || ''}
                      onChange={(e) => reassignDevice(d.id, e.target.value || null)}
                      className="rounded-md border border-line bg-white px-2 py-1 text-[11.5px]"
                    >
                      <option value="">— Unassigned —</option>
                      {employees.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-ink-600 tnum">{d.lastConnected}</td>
                  <td className="py-2.5 px-3">
                    <StatusText label={d.status} tone={statusTone(d.status)} />
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      {(['Approved', 'Blocked', 'Revoked'] as DeviceStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={d.status === st}
                          onClick={() => setDeviceStatus([d.id], st)}
                          className={`px-2 py-1 rounded-md text-[10.5px] font-semibold cursor-pointer transition disabled:opacity-40 ${
                            st === 'Approved'
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : st === 'Blocked'
                                ? 'bg-red-50 text-red-700 hover:bg-red-100'
                                : 'bg-slate-100 text-ink-600 hover:bg-slate-200'
                          }`}
                        >
                          {st === 'Approved' ? 'Approve' : st === 'Blocked' ? 'Block' : 'Revoke'}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
