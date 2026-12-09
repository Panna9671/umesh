import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  Briefcase,
  CalendarCheck,
  CalendarOff,
  CheckCheck,
  CheckSquare,
  Coffee,
  FileSpreadsheet,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  Lock,
  Monitor,
  MonitorSmartphone,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  Search,
  Settings,
  ShieldAlert,
  Smartphone,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useVideolab } from '../../lib/videolabStore';
import { VideolabLogo } from './Brand';
import { Avatar } from './ui';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  badgeKey?: 'leave' | 'devices' | 'notifications';
}

const NAV_SECTIONS: Array<{ section: string; items: NavItem[] }> = [
  {
    section: 'OVERVIEW',
    items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    section: 'STUDIO',
    items: [
      { to: '/admin/employees', label: 'Employee Management', icon: Users },
      { to: '/admin/accounts', label: 'Employee Accounts', icon: KeyRound },
      { to: '/admin/clients', label: 'Client Management', icon: Briefcase },
      { to: '/admin/projects', label: 'Project Management', icon: FolderKanban },
      { to: '/admin/tasks', label: 'Task Management', icon: CheckSquare },
      { to: '/admin/task-monitor', label: 'Task Monitoring', icon: Activity },
    ],
  },
  {
    section: 'OPERATIONS',
    items: [
      { to: '/admin/productivity', label: 'Productivity', icon: TrendingUp },
      { to: '/admin/attendance', label: 'Attendance', icon: CalendarCheck },
      { to: '/admin/breaks', label: 'Break Management', icon: Coffee },
      { to: '/admin/leave', label: 'Leave Management', icon: CalendarOff, badgeKey: 'leave' },
    ],
  },
  {
    section: 'FINANCE & FLEET',
    items: [
      { to: '/admin/payroll', label: 'Salary & Payroll', icon: Wallet },
      { to: '/admin/devices', label: 'Device Management', icon: Monitor, badgeKey: 'devices' },
      { to: '/admin/system-control', label: 'System Control', icon: ShieldAlert },
    ],
  },
  {
    section: 'INTELLIGENCE',
    items: [
      { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
      { to: '/admin/notifications', label: 'Notifications', icon: Bell, badgeKey: 'notifications' },
      { to: '/admin/audit', label: 'Audit Logs', icon: ScrollText },
    ],
  },
  {
    section: 'CONFIGURE',
    items: [{ to: '/admin/settings', label: 'Settings & Sheets DB', icon: Settings }],
  },
];

const ALL_NAV_ITEMS = NAV_SECTIONS.flatMap((s) => s.items);

function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { employees, tasks, projects } = useVideolab();

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const pages = ALL_NAV_ITEMS.filter((item) => !q || item.label.toLowerCase().includes(q));
  const empMatches = q
    ? employees.filter((e) => e.name.toLowerCase().includes(q) || e.id.toLowerCase().includes(q)).slice(0, 4)
    : [];
  const taskMatches = q
    ? tasks.filter((t) => t.title.toLowerCase().includes(q) || t.id.toLowerCase().includes(q)).slice(0, 4)
    : [];
  const projectMatches = q
    ? projects.filter((p) => p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)).slice(0, 3)
    : [];

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  return (
    <div className="fixed inset-0 z-[85] bg-navy-950/55 backdrop-blur-[2px] flex items-start justify-center pt-[12vh] px-4" onClick={onClose}>
      <div
        className="w-full max-w-xl bg-white rounded-2xl shadow-pop border border-line overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 border-b border-line">
          <Search size={16} className="text-ink-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, employees, tasks, projects..."
            className="w-full h-12 text-[13px] outline-none placeholder-ink-400 bg-transparent text-ink-900"
          />
          <kbd className="text-[10px] font-mono border border-line rounded px-1.5 py-0.5 text-ink-400">
            ESC
          </kbd>
        </div>
        <div className="max-h-[56vh] overflow-y-auto slim-scroll py-2">
          {pages.length > 0 && (
            <>
              <p className="px-4 pt-2 pb-1 text-[10px] font-bold tracking-[0.14em] text-ink-400">PAGES</p>
              {pages.map((p) => (
                <button
                  key={p.to}
                  onClick={() => go(p.to)}
                  className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50 text-left cursor-pointer"
                >
                  <p.icon size={15} className="text-navy-700" />
                  <span className="text-[12px] font-medium text-ink-900">{p.label}</span>
                </button>
              ))}
            </>
          )}
          {empMatches.length > 0 && (
            <>
              <p className="px-4 pt-2 pb-1 text-[10px] font-bold tracking-[0.14em] text-ink-400">EMPLOYEES</p>
              {empMatches.map((e) => (
                <button
                  key={e.id}
                  onClick={() => go('/admin/employees')}
                  className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50 text-left cursor-pointer"
                >
                  <Avatar initials={e.initials} hue={e.hue} size={22} />
                  <span className="text-[12px] font-medium text-ink-900">{e.name}</span>
                  <span className="text-[10px] text-ink-400 font-mono ml-auto">{e.id}</span>
                </button>
              ))}
            </>
          )}
          {taskMatches.length > 0 && (
            <>
              <p className="px-4 pt-2 pb-1 text-[10px] font-bold tracking-[0.14em] text-ink-400">TASKS</p>
              {taskMatches.map((t) => (
                <button
                  key={t.id}
                  onClick={() => go('/admin/tasks')}
                  className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50 text-left cursor-pointer"
                >
                  <CheckSquare size={15} className="text-violet-700" />
                  <span className="text-[12px] font-medium text-ink-900 truncate">{t.title}</span>
                  <span className="text-[10px] text-ink-400 font-mono ml-auto">{t.id}</span>
                </button>
              ))}
            </>
          )}
          {projectMatches.length > 0 && (
            <>
              <p className="px-4 pt-2 pb-1 text-[10px] font-bold tracking-[0.14em] text-ink-400">PROJECTS</p>
              {projectMatches.map((p) => (
                <button
                  key={p.id}
                  onClick={() => go('/admin/projects')}
                  className="w-full flex items-center gap-2.5 px-4 py-2 hover:bg-slate-50 text-left cursor-pointer"
                >
                  <FolderKanban size={15} className="text-amber-700" />
                  <span className="text-[12px] font-medium text-ink-900 truncate">{p.name}</span>
                  <span className="text-[10px] text-ink-400 font-mono ml-auto">{p.id}</span>
                </button>
              ))}
            </>
          )}
          {q && pages.length + empMatches.length + taskMatches.length + projectMatches.length === 0 && (
            <p className="px-4 py-6 text-center text-[12px] text-ink-400">No results for “{query}”</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  const {
    leaves,
    devices,
    notifications,
    markAllRead,
    markRead,
    globalLocked,
    sheets,
    googleAuthenticated,
  } = useVideolab();

  const pendingLeaves = leaves.filter((l) => l.status === 'Pending').length;
  const pendingDevices = devices.filter((d) => d.status === 'Pending' || d.status === 'Blocked').length;
  const unreadNotifs = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    window.addEventListener('mousedown', onClick);
    return () => window.removeEventListener('mousedown', onClick);
  }, []);

  const currentNav =
    ALL_NAV_ITEMS.find((n) => n.to === location.pathname) ||
    ALL_NAV_ITEMS.find((n) => n.to !== '/admin' && location.pathname.startsWith(n.to)) ||
    ALL_NAV_ITEMS[0];

  const getBadgeCount = (key?: NavItem['badgeKey']) => {
    if (key === 'leave') return pendingLeaves;
    if (key === 'devices') return pendingDevices;
    if (key === 'notifications') return unreadNotifs;
    return 0;
  };

  const sheetsConnected = Boolean(sheets.spreadsheetId && googleAuthenticated);

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

      {/* Royal Navy Sidebar */}
      <aside
        className={`${collapsed ? 'w-[64px]' : 'w-[232px]'} shrink-0 h-full bg-navy-900 flex flex-col transition-[width] duration-200 relative z-30 border-r border-navy-950`}
      >
        <div
          className={`h-14 flex items-center ${collapsed ? 'justify-center px-0' : 'px-4'} border-b border-white/[.07] shrink-0`}
        >
          <Link to="/portal" title="Switch portal (Admin / Editor / Owner)">
            <VideolabLogo compact={collapsed} />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden slim-scroll slim-scroll-dark py-2">
          {NAV_SECTIONS.map((sec) => (
            <div key={sec.section} className="mb-1">
              {!collapsed && (
                <p className="px-4 pt-3 pb-1 text-[9px] font-bold tracking-[0.2em] text-white/35">
                  {sec.section}
                </p>
              )}
              {sec.items.map((item) => {
                const active =
                  location.pathname === item.to ||
                  (item.to !== '/admin' && location.pathname.startsWith(item.to));
                const Icon = item.icon;
                const badge = getBadgeCount(item.badgeKey);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={collapsed ? item.label : undefined}
                    className={`relative flex items-center ${
                      collapsed ? 'justify-center mx-2 px-0' : 'gap-2.5 mx-2 px-2.5'
                    } h-8 rounded-lg text-[11.5px] font-medium transition-colors ${
                      active
                        ? 'text-gold-300 bg-gold-500/15 border border-gold-500/30'
                        : 'text-white/65 hover:text-white hover:bg-white/[.05] border border-transparent'
                    }`}
                  >
                    <Icon size={collapsed ? 17 : 15} strokeWidth={active ? 2.1 : 1.7} className="shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                    {!collapsed && badge > 0 && (
                      <span className="ml-auto min-w-[18px] h-4 px-1 rounded-full bg-red-600/90 text-white text-[9px] font-bold flex items-center justify-center tnum">
                        {badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/[.07] p-2">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="w-full flex items-center justify-center gap-2 h-8 rounded-lg text-white/50 hover:text-white hover:bg-white/[.06] text-[10.5px] font-semibold transition cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen size={15} />
            ) : (
              <>
                <PanelLeftClose size={15} /> Collapse sidebar
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {globalLocked && (
          <div className="bg-red-700 text-white px-5 py-2 flex items-center justify-between text-[11.5px] font-semibold shrink-0">
            <span className="flex items-center gap-2">
              <Lock size={14} /> Global Emergency PC Lock is active · Owner access unaffected · Lift from System Control
            </span>
            <button
              type="button"
              onClick={() => navigate('/admin/system-control')}
              className="underline font-bold cursor-pointer whitespace-nowrap"
            >
              Open System Control →
            </button>
          </div>
        )}

        {/* Top Bar */}
        <header className="h-14 bg-white border-b border-line px-5 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[12px] text-ink-400 font-medium whitespace-nowrap hidden sm:inline">
              VIDEOLAB Admin
            </span>
            <span className="text-ink-400/60 hidden sm:inline">/</span>
            <span className="text-[13px] font-bold text-ink-900 truncate">{currentNav.label}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden md:flex items-center gap-2 h-8 px-3 rounded-lg border border-line bg-slate-50 hover:bg-slate-100 text-[11.5px] text-ink-400 transition cursor-pointer whitespace-nowrap"
            >
              <Search size={13} />
              <span>Quick search...</span>
              <kbd className="text-[9.5px] font-mono border border-line bg-white rounded px-1 text-ink-400">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin/settings')}
              className={`flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[11.5px] font-semibold transition cursor-pointer whitespace-nowrap ${
                sheetsConnected
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                  : 'border-gold-400/60 bg-amber-50 text-gold-700 hover:bg-amber-100'
              }`}
            >
              <FileSpreadsheet size={14} />
              <span className="hidden sm:inline">
                {sheets.syncing
                  ? 'Syncing Sheet...'
                  : sheetsConnected
                    ? 'Google Sheets Live'
                    : 'Connect Google Sheets'}
              </span>
            </button>

            {/* Suite App Switcher */}
            <div className="hidden lg:flex items-center gap-1 border border-line rounded-lg p-0.5 bg-slate-50">
              <button
                type="button"
                onClick={() => navigate('/portal')}
                className="px-2 py-1 text-[11px] font-semibold text-ink-600 hover:text-ink-900 rounded-md hover:bg-white transition cursor-pointer whitespace-nowrap"
              >
                Hub
              </button>
              <button
                type="button"
                onClick={() => navigate('/editor')}
                className="flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-ink-600 hover:text-ink-900 rounded-md hover:bg-white transition cursor-pointer whitespace-nowrap"
              >
                <MonitorSmartphone size={12} /> Editor PC
              </button>
              <button
                type="button"
                onClick={() => navigate('/owner')}
                className="flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-ink-600 hover:text-ink-900 rounded-md hover:bg-white transition cursor-pointer whitespace-nowrap"
              >
                <Smartphone size={12} /> Owner iOS
              </button>
            </div>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-lg hover:bg-slate-100 text-ink-600 hover:text-ink-900 transition cursor-pointer"
                aria-label="Notifications"
              >
                <Bell size={18} strokeWidth={1.8} />
                {unreadNotifs > 0 && (
                  <span className="absolute top-1 right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center tnum">
                    {unreadNotifs}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-[calc(100%+8px)] w-[360px] max-w-[90vw] bg-white rounded-xl border border-line shadow-pop z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-line bg-slate-50">
                    <p className="text-[11.5px] font-bold text-ink-900">
                      Notifications <span className="text-ink-400 font-normal">· {unreadNotifs} unread</span>
                    </p>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="flex items-center gap-1 text-[11px] font-semibold text-info hover:underline cursor-pointer"
                    >
                      <CheckCheck size={12} /> Mark all read
                    </button>
                  </div>
                  <div className="max-h-[340px] overflow-y-auto slim-scroll">
                    {notifications.slice(0, 6).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markRead(n.id);
                          setNotifOpen(false);
                          if (n.screen) navigate(n.screen);
                        }}
                        className={`w-full text-left px-4 py-2.5 border-b border-line/60 last:border-0 hover:bg-slate-50 transition cursor-pointer ${
                          n.unread ? 'bg-amber-50/40' : ''
                        }`}
                      >
                        <p className="text-[11.5px] font-semibold text-ink-900 leading-snug">{n.title}</p>
                        <p className="text-[10.5px] text-ink-400 mt-0.5">{n.time}</p>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate('/admin/notifications');
                    }}
                    className="w-full py-2.5 text-[11px] font-bold text-navy-800 hover:bg-slate-50 border-t border-line cursor-pointer"
                  >
                    View all notifications →
                  </button>
                </div>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-line">
              <Avatar initials="UB" hue={42} size={28} />
              <div className="leading-tight">
                <p className="text-[11.5px] font-bold text-ink-900 whitespace-nowrap">Umesh Bhai</p>
                <p className="text-[10px] text-ink-400 whitespace-nowrap">Studio Owner</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 overflow-y-auto slim-scroll p-5">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
