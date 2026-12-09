import React, { useState } from 'react';
import { Briefcase, FileSpreadsheet, MapPin, Phone, Plus } from 'lucide-react';
import { formatINR, useVideolab } from '../../lib/videolabStore';
import type { Client } from '../../lib/videolabTypes';
import { Modal, SearchField, SectionCard } from '../../components/videolab/ui';

export default function Clients() {
  const { clients, addClient, syncSingleTabNow, toast } = useVideolab();
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    contact: '',
    phone: '+91 ',
    email: '',
    event: 'Wedding',
    eventDate: new Date().toISOString().slice(0, 10),
    city: 'Surat',
    budget: '650000',
    source: 'Instagram',
  });

  const filtered = clients.filter(
    (c) =>
      !search.trim() ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.city.toLowerCase().includes(search.toLowerCase()) ||
      c.event.toLowerCase().includes(search.toLowerCase())
  );

  const totalBookValue = clients.reduce((s, c) => s + c.budget, 0);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const newClient: Client = {
      id: `CL-${String(43 + clients.length).padStart(4, '0')}`,
      name: form.name.trim(),
      contact: form.contact.trim() || form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      event: form.event,
      eventDate: form.eventDate,
      city: form.city,
      budget: Number(form.budget) || 0,
      projects: 1,
      since: new Date().toISOString().slice(0, 10),
      source: form.source,
    };
    addClient(newClient);
    toast('ok', 'Client onboarded', `${newClient.name} (${formatINR(newClient.budget)}) added.`);
    setForm({
      name: '',
      contact: '',
      phone: '+91 ',
      email: '',
      event: 'Wedding',
      eventDate: new Date().toISOString().slice(0, 10),
      city: 'Surat',
      budget: '650000',
      source: 'Instagram',
    });
    setAddOpen(false);
  };

  return (
    <div className="space-y-4 max-w-[1440px] mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
            <Briefcase size={20} className="text-gold-600" /> Client Management
          </h1>
          <p className="text-[12px] text-ink-600">
            {clients.length} active studio clients · Total booked value{' '}
            <strong className="font-mono text-ink-900 tnum">{formatINR(totalBookValue)}</strong>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => syncSingleTabNow('Clients', 'Sync Clients tab to Google Sheets.')}
            className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-ink-900 cursor-pointer"
          >
            <FileSpreadsheet size={13} className="text-emerald-700" /> Sync to Sheet
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-gold-300 text-[11.5px] font-bold cursor-pointer"
          >
            <Plus size={14} /> Add Client
          </button>
        </div>
      </div>

      <SectionCard
        title="Client Roster"
        sub="Wedding, Pre-Wedding & Commercial cinematography clients"
        right={<SearchField value={search} onChange={setSearch} placeholder="Search client, city..." className="w-56" />}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {filtered.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-line p-4 bg-white hover:border-gold-400 transition space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[13.5px] font-bold text-ink-900">{c.name}</p>
                  <p className="text-[11px] text-ink-400 font-mono">
                    {c.id} · {c.event} · {c.source}
                  </p>
                </div>
                <span className="font-mono text-[13px] font-bold text-navy-900 tnum">
                  {formatINR(c.budget)}
                </span>
              </div>
              <div className="text-[11.5px] text-ink-600 space-y-1">
                <p className="flex items-center gap-1.5">
                  <Phone size={12} className="text-ink-400" /> {c.phone} · {c.contact}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin size={12} className="text-ink-400" /> {c.city} · Event Date: {c.eventDate}
                </p>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Onboard New Client"
        subtitle="New clients auto-fill into the Google Sheets Clients tab when synced."
      >
        <form onSubmit={handleCreate} className="space-y-3 text-[12px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Client / Couple Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Aarav & Diya Mehta"
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Primary Contact</label>
              <input
                value={form.contact}
                onChange={(e) => setForm({ ...form, contact: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500"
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
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Event Type</label>
              <input
                value={form.event}
                onChange={(e) => setForm({ ...form, event: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Event Date</label>
              <input
                type="date"
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">City</label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full rounded-lg border border-line px-3 py-2 outline-none focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-ink-600 mb-1">Package Budget (₹)</label>
              <input
                type="number"
                value={form.budget}
                onChange={(e) => setForm({ ...form, budget: e.target.value })}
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
              Save Client
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
