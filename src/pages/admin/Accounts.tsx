import React, { useState } from 'react';
import { KeyRound, RefreshCcw, ShieldBan, ShieldCheck } from 'lucide-react';
import { useVideolab } from '../../lib/videolabStore';
import { Avatar, SearchField, SectionCard, StatusText, statusTone } from '../../components/videolab/ui';

export default function Accounts() {
  const { employees, toggleEmployeeBlock, toast } = useVideolab();
  const [search, setSearch] = useState('');

  const filtered = employees.filter(
    (e) =>
      !search.trim() ||
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.email.toLowerCase().includes(search.toLowerCase()) ||
      e.id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      <div>
        <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
          <KeyRound size={20} className="text-gold-600" /> Employee Accounts
        </h1>
        <p className="text-[12px] text-ink-600">
          Desktop login credentials, bound workstation locks, and instant access suspension
        </p>
      </div>

      <SectionCard
        title="Studio Login Accounts"
        sub="Each account is bound to an approved VIDEOLAB desktop PC"
        right={<SearchField value={search} onChange={setSearch} placeholder="Search account..." className="w-56" />}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-[10.5px] font-bold text-ink-400">
                <th className="py-2 pr-3">Account</th>
                <th className="py-2 px-3">Login Email</th>
                <th className="py-2 px-3">Bound PC</th>
                <th className="py-2 px-3">Session</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 pl-3 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 text-[12px]">
              {filtered.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar initials={emp.initials} hue={emp.hue} size={26} />
                      <div>
                        <p className="font-bold text-ink-900">{emp.name}</p>
                        <p className="text-[10.5px] text-ink-400 font-mono">{emp.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11.5px] text-ink-600">{emp.email}</td>
                  <td className="py-2.5 px-3 font-mono text-[11.5px] text-ink-900">{emp.pcId || 'Unbound'}</td>
                  <td className="py-2.5 px-3 text-ink-600">
                    {emp.checkedIn ? 'Active on Desktop' : 'Signed out'}
                  </td>
                  <td className="py-2.5 px-3">
                    <StatusText label={emp.status} tone={statusTone(emp.status)} />
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          toast('info', 'Password reset dispatched', `Reset link sent to ${emp.email}`)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-line bg-white hover:bg-slate-50 text-[11px] font-semibold text-ink-600 cursor-pointer"
                      >
                        <RefreshCcw size={11} /> Reset PIN
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleEmployeeBlock(emp.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                          emp.status === 'Blocked'
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-red-50 text-red-700 hover:bg-red-100'
                        }`}
                      >
                        {emp.status === 'Blocked' ? (
                          <>
                            <ShieldCheck size={12} /> Restore
                          </>
                        ) : (
                          <>
                            <ShieldBan size={12} /> Suspend
                          </>
                        )}
                      </button>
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
