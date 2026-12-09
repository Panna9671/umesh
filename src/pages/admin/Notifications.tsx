import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { useVideolab } from '../../lib/videolabStore';
import { SectionCard } from '../../components/videolab/ui';

export default function Notifications() {
  const { notifications, markAllRead, markRead } = useVideolab();
  const [onlyUnread, setOnlyUnread] = useState(false);
  const navigate = useNavigate();

  const list = onlyUnread ? notifications.filter((n) => n.unread) : notifications;

  return (
    <div className="space-y-4 max-w-[1100px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
            <Bell size={20} className="text-gold-600" /> Notifications
          </h1>
          <p className="text-[12px] text-ink-600">
            Studio alerts across tasks, leave approvals, workstation locks, and attendance
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyUnread((v) => !v)}
            className="h-8 px-3 rounded-lg border border-line bg-white text-[11.5px] font-semibold text-ink-900 cursor-pointer"
          >
            {onlyUnread ? 'Showing Unread Only' : 'Show Unread Only'}
          </button>
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-navy-900 text-gold-300 text-[11.5px] font-bold cursor-pointer"
          >
            <CheckCheck size={13} /> Mark all read
          </button>
        </div>
      </div>

      <SectionCard title="Alert Feed" sub={`${notifications.filter((n) => n.unread).length} unread`}>
        <div className="divide-y divide-line/70">
          {list.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                markRead(n.id);
                if (n.screen) navigate(n.screen);
              }}
              className={`py-3 px-2 rounded-lg hover:bg-slate-50 cursor-pointer flex items-start justify-between gap-4 ${
                n.unread ? 'bg-amber-50/40' : ''
              }`}
            >
              <div>
                <p className="text-[12.5px] font-bold text-ink-900">{n.title}</p>
                <p className="text-[11.5px] text-ink-600 mt-0.5">{n.detail}</p>
              </div>
              <span className="text-[11px] text-ink-400 whitespace-nowrap shrink-0">{n.time}</span>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
