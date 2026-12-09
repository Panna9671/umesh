import React, { useMemo, useState } from 'react';
import { CheckSquare, FileSpreadsheet, Plus } from 'lucide-react';
import { useVideolab } from '../../lib/videolabStore';
import type { PriorityLevel, StudioTask, TaskStatus } from '../../lib/videolabTypes';
import { Modal, SearchField, SectionCard, StatusText, statusTone } from '../../components/videolab/ui';

const STATUS_OPTIONS: TaskStatus[] = [
  'Assigned',
  'In Progress',
  'In Review',
  'Completed',
  'Overdue',
  'On Hold',
];

export default function Tasks() {
  const { tasks, projects, employees, addTask, setTaskStatus, reassignTask, syncSingleTabNow, toast } =
    useVideolab();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selected, setSelected] = useState<StudioTask | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    projectId: projects[0]?.id || '',
    title: '',
    assigneeId: employees[0]?.id || '',
    category: 'Highlight Film',
    priority: 'High' as PriorityLevel,
    deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 4).toISOString().slice(0, 10),
    estHours: '8',
    instructions: '',
    reference: 'https://drive.videolab.in/brief',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.project.toLowerCase().includes(q) ||
        t.assignee.toLowerCase().includes(q)
      );
    });
  }, [tasks, search, statusFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const proj = projects.find((p) => p.id === form.projectId) || projects[0];
    const emp = employees.find((m) => m.id === form.assigneeId) || employees[0];
    const newTask: StudioTask = {
      id: `TSK-${1043 + tasks.length}`,
      projectId: proj?.id || 'PRJ-2026-018',
      project: proj?.name || 'Studio Deliverable',
      title: form.title.trim(),
      assigneeId: emp?.id || 'VL-2024-001',
      assignee: emp?.name || 'Divyesh Patel',
      category: form.category,
      priority: form.priority,
      deadline: form.deadline,
      estHours: Number(form.estHours) || 6,
      actualHours: 0,
      status: 'Assigned',
      instructions: form.instructions.trim() || 'Follow studio colour and audio standards.',
      reference: form.reference.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
      startedAt: null,
      completedAt: null,
    };
    addTask(newTask);
    toast('ok', 'Task assigned', `${newTask.id} assigned to ${newTask.assignee}.`);
    setAddOpen(false);
    setForm({ ...form, title: '', instructions: '' });
  };

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
            <CheckSquare size={20} className="text-gold-600" /> Task Management
          </h1>
          <p className="text-[12px] text-ink-600">
            {tasks.length} total tasks · {tasks.filter((t) => t.status === 'In Progress').length} active ·{' '}
            {tasks.filter((t) => t.status === 'Overdue').length} overdue
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => syncSingleTabNow('Tasks', 'Sync Tasks tab to Google Sheets.')}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-ink-900 cursor-pointer"
          >
            <FileSpreadsheet size={13} className="text-emerald-700" /> Sync to Sheet
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-gold-300 text-[11.5px] font-bold cursor-pointer"
          >
            <Plus size={14} /> Create Task
          </button>
        </div>
      </div>

      <SectionCard
        title="Studio Task Queue"
        sub="Click any task to inspect creative brief, or update status & assignee inline"
        right={
          <div className="flex flex-wrap items-center gap-2">
            <SearchField value={search} onChange={setSearch} placeholder="Search task, editor..." className="w-48" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded-lg border border-line bg-white px-2.5 text-[11.5px]"
            >
              <option value="All">All Status</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-[10.5px] font-bold text-ink-400">
                <th className="py-2 pr-3">Task & Project</th>
                <th className="py-2 px-3">Assigned Editor</th>
                <th className="py-2 px-3">Priority</th>
                <th className="py-2 px-3">Deadline</th>
                <th className="py-2 px-3 text-right">Hours (Act / Est)</th>
                <th className="py-2 pl-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 text-[12px]">
              {filtered.map((t) => (
                <tr
                  key={t.id}
                  onClick={() => setSelected(t)}
                  className="hover:bg-slate-50/75 cursor-pointer"
                >
                  <td className="py-2.5 pr-3 max-w-[300px]">
                    <p className="font-bold text-ink-900 truncate">{t.title}</p>
                    <p className="text-[10.5px] text-ink-400 font-mono truncate">
                      {t.id} · {t.project} · {t.category}
                    </p>
                  </td>
                  <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                    <select
                      value={t.assigneeId}
                      onChange={(e) => reassignTask(t.id, e.target.value)}
                      className="rounded-md border border-line bg-white px-2 py-1 text-[11.5px] text-ink-900 outline-none focus:border-gold-500"
                    >
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 px-3">
                    <StatusText label={t.priority} tone={statusTone(t.priority)} />
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11.5px] text-ink-900 tnum">{t.deadline}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-[11.5px] tnum text-ink-900">
                    {t.actualHours}h / {t.estHours}h
                  </td>
                  <td className="py-2.5 pl-3" onClick={(e) => e.stopPropagation()}>
                    <select
                      value={t.status}
                      onChange={(e) => setTaskStatus(t.id, e.target.value as TaskStatus)}
                      className="rounded-md border border-line bg-white px-2 py-1 text-[11.5px] font-semibold text-ink-900 outline-none focus:border-gold-500"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || ''}
        subtitle={selected ? `${selected.id} · ${selected.project} · Assigned to ${selected.assignee}` : ''}
      >
        {selected && (
          <div className="space-y-3 text-[12.5px] text-ink-600">
            <div className="p-3 rounded-lg bg-slate-50 border border-line">
              <p className="text-[11px] font-bold text-ink-900 mb-1">Creative Brief & Instructions</p>
              <p className="leading-relaxed">{selected.instructions}</p>
            </div>
            <p>
              <strong className="text-ink-900">Reference Assets:</strong>{' '}
              <span className="font-mono text-[11.5px] text-info">{selected.reference || '—'}</span>
            </p>
            <p>
              <strong className="text-ink-900">Time Logged:</strong>{' '}
              <span className="font-mono tnum">
                {selected.actualHours}h logged / {selected.estHours}h estimated
              </span>
            </p>
          </div>
        )}
      </Modal>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Create & Assign New Task"
        subtitle="Auto-fills into the Google Sheets Tasks tab when connected."
      >
        <form onSubmit={handleCreate} className="space-y-3 text-[12px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-ink-600 mb-1">Task Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Haldi & Sangeet Highlight Reel"
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Project</label>
              <select
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 bg-white"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Assign Editor</label>
              <select
                value={form.assigneeId}
                onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 bg-white"
              >
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} ({e.role})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 bg-white"
              >
                <option>Highlight Film</option>
                <option>Full Film</option>
                <option>Teaser</option>
                <option>Colour Grading</option>
                <option>Reels</option>
                <option>Album Design</option>
                <option>Photo Culling</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}
                className="w-full rounded-lg border border-line px-3 py-2 bg-white"
              >
                <option>Critical</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Deadline</label>
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Estimated Hours</label>
              <input
                type="number"
                step="0.5"
                value={form.estHours}
                onChange={(e) => setForm({ ...form, estHours: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-ink-600 mb-1">Instructions / Brief</label>
              <textarea
                rows={3}
                value={form.instructions}
                onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                placeholder="Shot list, music cues, grade notes, export specs..."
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
              Assign Task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
