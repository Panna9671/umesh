import React, { useState } from 'react';
import { FileSpreadsheet, FolderKanban, Plus } from 'lucide-react';
import { formatINR, useVideolab } from '../../lib/videolabStore';
import type { PriorityLevel, Project } from '../../lib/videolabTypes';
import { Modal, SearchField, SectionCard, StatusText, statusTone } from '../../components/videolab/ui';

export default function Projects() {
  const { projects, clients, addProject, updateProjectProgress, syncSingleTabNow, toast } = useVideolab();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    clientId: clients[0]?.id || '',
    event: 'Wedding Film + Photos',
    eventDate: new Date().toISOString().slice(0, 10),
    deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 20).toISOString().slice(0, 10),
    priority: 'High' as PriorityLevel,
    budget: '750000',
    category: 'Wedding Film',
    team: '4',
  });

  const filtered = projects.filter((p) => {
    if (statusFilter !== 'All' && p.status !== statusFilter) return false;
    if (!search.trim()) return true;
    return (
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.client.toLowerCase().includes(search.toLowerCase()) ||
      p.id.toLowerCase().includes(search.toLowerCase())
    );
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const client = clients.find((c) => c.id === form.clientId) || clients[0];
    const newProj: Project = {
      id: `PRJ-2026-${String(19 + projects.length).padStart(3, '0')}`,
      name: form.name.trim(),
      clientId: client?.id || 'CL-0001',
      client: client?.name || 'Direct Studio Client',
      event: form.event,
      eventDate: form.eventDate,
      deadline: form.deadline,
      priority: form.priority,
      status: 'In Progress',
      progress: 10,
      budget: Number(form.budget) || 0,
      category: form.category,
      team: Number(form.team) || 3,
      tasksTotal: 10,
      tasksDone: 1,
    };
    addProject(newProj);
    toast('ok', 'Project created', `${newProj.name} (${newProj.id}) added.`);
    setAddOpen(false);
    setForm({ ...form, name: '' });
  };

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
            <FolderKanban size={20} className="text-gold-600" /> Project Management
          </h1>
          <p className="text-[12px] text-ink-600">
            {projects.length} studio deliverables ·{' '}
            {projects.filter((p) => p.status === 'In Progress').length} in production
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => syncSingleTabNow('Projects', 'Sync Projects tab to Google Sheets.')}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-ink-900 cursor-pointer"
          >
            <FileSpreadsheet size={13} className="text-emerald-700" /> Sync to Sheet
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-gold-300 text-[11.5px] font-bold cursor-pointer"
          >
            <Plus size={14} /> New Project
          </button>
        </div>
      </div>

      <SectionCard
        title="Production Pipeline"
        sub="Update % completion to auto-sync deliverable status"
        right={
          <div className="flex items-center gap-2">
            <SearchField value={search} onChange={setSearch} placeholder="Search project..." className="w-48" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded-lg border border-line bg-white px-2.5 text-[11.5px]"
            >
              <option value="All">All Status</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
              <option value="On Hold">On Hold</option>
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-[10.5px] font-bold text-ink-400">
                <th className="py-2 pr-3">Project</th>
                <th className="py-2 px-3">Client</th>
                <th className="py-2 px-3">Deadline</th>
                <th className="py-2 px-3">Priority</th>
                <th className="py-2 px-3">Progress</th>
                <th className="py-2 px-3 text-right">Budget</th>
                <th className="py-2 pl-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 text-[12px]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3">
                    <p className="font-bold text-ink-900">{p.name}</p>
                    <p className="text-[10.5px] text-ink-400 font-mono">
                      {p.id} · {p.category} · {p.team} editors
                    </p>
                  </td>
                  <td className="py-2.5 px-3 text-ink-600">{p.client}</td>
                  <td className="py-2.5 px-3 font-mono text-[11.5px] text-ink-900 tnum">{p.deadline}</td>
                  <td className="py-2.5 px-3">
                    <StatusText label={p.priority} tone={statusTone(p.priority)} />
                  </td>
                  <td className="py-2.5 px-3 min-w-[160px]">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${p.progress >= 100 ? 'bg-emerald-600' : 'bg-gold-500'}`}
                          style={{ width: `${p.progress}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] font-bold tnum w-9 text-right">{p.progress}%</span>
                      {p.progress < 100 && (
                        <button
                          type="button"
                          onClick={() => updateProjectProgress(p.id, Math.min(100, p.progress + 10))}
                          className="text-[10px] font-bold px-1.5 py-0.5 rounded border border-line hover:bg-slate-100 cursor-pointer"
                        >
                          +10%
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-ink-900 tnum">
                    {formatINR(p.budget)}
                  </td>
                  <td className="py-2.5 pl-3">
                    <StatusText label={p.status} tone={statusTone(p.status)} />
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
        title="Create New Project"
        subtitle="Automatically added to the Google Sheets Projects tab when synced."
      >
        <form onSubmit={handleCreate} className="space-y-3 text-[12px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-ink-600 mb-1">Project Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Rohan & Kavya Destination Wedding"
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Client</label>
              <select
                value={form.clientId}
                onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 bg-white outline-none focus:border-gold-500"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 bg-white outline-none focus:border-gold-500"
              >
                <option>Wedding Film</option>
                <option>Cinematic Film</option>
                <option>Pre-Wedding</option>
                <option>Reception Film</option>
                <option>Album + Photos</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value as PriorityLevel })}
                className="w-full rounded-lg border border-line px-3 py-2 bg-white outline-none focus:border-gold-500"
              >
                <option>Critical</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Delivery Deadline</label>
              <input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Budget (₹)</label>
              <input
                type="number"
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Team Size</label>
              <input
                type="number"
                value={form.team}
                onChange={(e) => setForm({ ...form, team: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 font-mono outline-none focus:border-gold-500"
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
              Create Project
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
