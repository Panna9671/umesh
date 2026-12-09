import React, { useState } from 'react';
import { Lock, ShieldAlert, ShieldCheck, Unlock } from 'lucide-react';
import { useVideolab } from '../../lib/videolabStore';
import { SectionCard, StatusText, statusTone } from '../../components/videolab/ui';

export default function SystemControl() {
  const {
    employees,
    devices,
    globalLocked,
    setGlobalLocked,
    bulkEmployeeBlock,
    setDeviceStatus,
    toast,
  } = useVideolab();
  const [selectedEmpIds, setSelectedEmpIds] = useState<string[]>([]);
  const [selectedDevIds, setSelectedDevIds] = useState<string[]>([]);

  const blockedAccounts = employees.filter((e) => e.status === 'Blocked').length;
  const blockedDevices = devices.filter((d) => d.status === 'Blocked').length;

  const toggleEmp = (id: string) =>
    setSelectedEmpIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const toggleDev = (id: string) =>
    setSelectedDevIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      <div>
        <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
          <ShieldAlert size={20} className="text-gold-600" /> System Control
        </h1>
        <p className="text-[12px] text-ink-600">
          Emergency access management · owner & admin only · every action is written to Audit Logs & Google Sheets
        </p>
      </div>

      {/* Owner Independence Notice */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-start gap-2.5 text-[12px] text-emerald-900">
        <ShieldCheck size={16} className="text-emerald-700 mt-0.5 shrink-0" />
        <p>
          <strong>Owner independence guaranteed:</strong> Global PC lock freezes all studio editing bays while keeping
          Owner Web & iOS access completely active.
        </p>
      </div>

      {/* Global Emergency Lock Banner */}
      <div
        className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
          globalLocked
            ? 'bg-red-950 border-red-800 text-white'
            : 'bg-navy-900 border-navy-950 text-white'
        }`}
      >
        <div>
          <p className="text-[11px] font-mono tracking-wider text-gold-300">
            {blockedAccounts} ACCOUNTS BLOCKED · {blockedDevices} DEVICES BLOCKED · OWNER ACCESS: UNAFFECTED
          </p>
          <h2 className="font-display text-[20px] font-bold mt-1">
            {globalLocked ? 'Studio Floor is Currently Locked' : 'Global Emergency Workstation Lock'}
          </h2>
          <p className="text-[12px] text-white/70 mt-1">
            Instantly locks every Windows Editor bay across Surat HQ and logs the event into AuditLogs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setGlobalLocked(!globalLocked);
            toast(
              globalLocked ? 'ok' : 'warn',
              globalLocked ? 'Global lock lifted' : 'Global lock activated',
              globalLocked ? 'All editing bays can resume work.' : 'All employee desktops are now locked.'
            );
          }}
          className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-[12.5px] cursor-pointer transition ${
            globalLocked
              ? 'bg-emerald-500 hover:bg-emerald-600 text-navy-950'
              : 'bg-red-600 hover:bg-red-700 text-white'
          }`}
        >
          {globalLocked ? (
            <>
              <Unlock size={16} /> UNLOCK ALL BAYS
            </>
          ) : (
            <>
              <Lock size={16} /> LOCK ALL WORKSTATIONS
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SectionCard
          title="Bulk Employee Access Control"
          sub={`${selectedEmpIds.length} selected`}
          right={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={selectedEmpIds.length === 0}
                onClick={() => {
                  bulkEmployeeBlock(selectedEmpIds, true);
                  setSelectedEmpIds([]);
                }}
                className="px-2.5 py-1 rounded-md bg-red-600 text-white text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
              >
                Block selected
              </button>
              <button
                type="button"
                disabled={selectedEmpIds.length === 0}
                onClick={() => {
                  bulkEmployeeBlock(selectedEmpIds, false);
                  setSelectedEmpIds([]);
                }}
                className="px-2.5 py-1 rounded-md bg-emerald-600 text-white text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
              >
                Unblock selected
              </button>
            </div>
          }
        >
          <div className="space-y-1.5 max-h-[300px] overflow-y-auto slim-scroll">
            {employees.map((e) => (
              <label
                key={e.id}
                className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-50 cursor-pointer text-[12px]"
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={selectedEmpIds.includes(e.id)}
                    onChange={() => toggleEmp(e.id)}
                    className="rounded border-slate-300"
                  />
                  <div>
                    <p className="font-semibold text-ink-900">{e.name}</p>
                    <p className="text-[10.5px] text-ink-400 font-mono">
                      {e.id} · {e.pcId || 'No PC'}
                    </p>
                  </div>
                </div>
                <StatusText label={e.status} tone={statusTone(e.status)} />
              </label>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          title="Bulk Workstation Control"
          sub={`${selectedDevIds.length} selected`}
          right={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={selectedDevIds.length === 0}
                onClick={() => {
                  setDeviceStatus(selectedDevIds, 'Blocked');
                  setSelectedDevIds([]);
                }}
                className="px-2.5 py-1 rounded-md bg-red-600 text-white text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
              >
                Block
              </button>
              <button
                type="button"
                disabled={selectedDevIds.length === 0}
                onClick={() => {
                  setDeviceStatus(selectedDevIds, 'Approved');
                  setSelectedDevIds([]);
                }}
                className="px-2.5 py-1 rounded-md bg-emerald-600 text-white text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
              >
                Unblock
              </button>
              <button
                type="button"
                disabled={selectedDevIds.length === 0}
                onClick={() => {
                  setDeviceStatus(selectedDevIds, 'Revoked');
                  setSelectedDevIds([]);
                }}
                className="px-2.5 py-1 rounded-md bg-slate-200 text-ink-900 text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
              >
                Revoke
              </button>
            </div>
          }
        >
          <div className="space-y-1.5 max-h-[300px] overflow-y-auto slim-scroll">
            {devices.map((d) => (
              <label
                key={d.id}
                className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-50 cursor-pointer text-[12px]"
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={selectedDevIds.includes(d.id)}
                    onChange={() => toggleDev(d.id)}
                    className="rounded border-slate-300"
                  />
                  <div>
                    <p className="font-semibold text-ink-900 font-mono">
                      {d.id} · {d.assignedTo}
                    </p>
                    <p className="text-[10.5px] text-ink-400 font-mono">
                      {d.ip} · {d.gpu}
                    </p>
                  </div>
                </div>
                <StatusText label={d.status} tone={statusTone(d.status)} />
              </label>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
