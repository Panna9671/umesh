import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  LogOut,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Settings,
  Unlink,
  UploadCloud,
} from 'lucide-react';
import { STUDIO_SHEET_TABS } from '../../lib/googleSheetsDb';
import { useVideolab } from '../../lib/videolabStore';
import type { SheetTabName } from '../../lib/videolabTypes';
import { GoogleSignInButton, SectionCard } from '../../components/videolab/ui';

export default function SettingsPage() {
  const {
    googleUser,
    googleAuthenticated,
    isSigningInGoogle,
    signInWithGoogle,
    signOutGoogle,
    sheets,
    setAutoSync,
    createAndConnectGoogleSheet,
    connectExistingGoogleSheet,
    disconnectGoogleSheet,
    pushAllToGoogleSheets,
    pullFromGoogleSheets,
    syncSingleTabNow,
    snapshot,
    resetDemoData,
  } = useVideolab();

  const [sheetUrlInput, setSheetUrlInput] = useState(sheets.spreadsheetUrl || '');
  const [newSheetName, setNewSheetName] = useState('VIDEOLAB Studio Database');

  const rowCountForTab = (tab: SheetTabName): number => {
    switch (tab) {
      case 'Employees':
        return snapshot.employees.length;
      case 'Clients':
        return snapshot.clients.length;
      case 'Projects':
        return snapshot.projects.length;
      case 'Tasks':
        return snapshot.tasks.length;
      case 'Attendance':
        return snapshot.attendance.length;
      case 'Breaks':
        return snapshot.breaks.length;
      case 'Payroll':
        return snapshot.payroll.length;
      case 'Leave':
        return snapshot.leaves.length;
      case 'Devices':
        return snapshot.devices.length;
      case 'AuditLogs':
        return snapshot.audit.length;
    }
  };

  return (
    <div className="space-y-5 max-w-[1200px] mx-auto">
      <div>
        <h1 className="font-display text-[22px] font-bold text-ink-900 flex items-center gap-2">
          <Settings size={20} className="text-gold-600" /> Settings & Google Sheets Database
        </h1>
        <p className="text-[12px] text-ink-600">
          Connect your Google Account so every record you enter in VIDEOLAB automatically fills into Google Sheets and
          powers live reports
        </p>
      </div>

      {/* Step 1: Google Account Authentication */}
      <SectionCard
        title="1. Google Account Connection"
        sub="Sign in with Google to authorize direct read/write access to your Google Sheets"
        right={
          googleAuthenticated && googleUser ? (
            <button
              type="button"
              onClick={signOutGoogle}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-ink-600 cursor-pointer"
            >
              <LogOut size={13} /> Sign out
            </button>
          ) : null
        }
      >
        {googleAuthenticated && googleUser ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-[14px]">
                {(googleUser.displayName || googleUser.email || 'G').slice(0, 1).toUpperCase()}
              </div>
              <div>
                <p className="text-[13px] font-bold text-ink-900 flex items-center gap-1.5">
                  <CheckCircle2 size={15} className="text-emerald-600" />
                  Connected as {googleUser.displayName || 'Google User'}
                </p>
                <p className="text-[11.5px] text-ink-600 font-mono">{googleUser.email}</p>
              </div>
            </div>
            <span className="text-[11.5px] text-emerald-700 font-semibold">
              Google Sheets session active (in-memory secure token)
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <p className="text-[12.5px] font-semibold text-ink-900">
                Sign in with your Google account to create or link your VIDEOLAB Google Sheet.
              </p>
              <p className="text-[11.5px] text-ink-600">
                Your session token is kept strictly in memory and cleared automatically when you sign out. Every write to
                Google Sheets asks for your confirmation first.
              </p>
            </div>
            <GoogleSignInButton
              onClick={signInWithGoogle}
              disabled={isSigningInGoogle}
              label={isSigningInGoogle ? 'Signing in...' : 'Sign in with Google'}
            />
          </div>
        )}
      </SectionCard>

      {/* Step 2: Create or Link Google Spreadsheet */}
      <SectionCard
        title="2. Live Google Sheets Database"
        sub="Create a brand-new 10-tab VIDEOLAB Master Sheet in 1 click, or connect an existing Google Sheet URL"
      >
        {sheets.spreadsheetId ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <p className="text-[13.5px] font-bold text-ink-900 flex items-center gap-2">
                  <FileSpreadsheet size={16} className="text-emerald-700 shrink-0" />
                  <span className="truncate">{sheets.spreadsheetTitle}</span>
                </p>
                <p className="text-[11px] font-mono text-ink-600 truncate">ID: {sheets.spreadsheetId}</p>
                <p className="text-[11.5px] text-emerald-800">
                  {sheets.lastSyncSummary || 'Connected'}
                  {sheets.lastSyncedAt ? ` · Last synced at ${sheets.lastSyncedAt}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={sheets.spreadsheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white border border-line hover:bg-slate-50 text-[11.5px] font-semibold text-ink-900"
                >
                  Open in Google Sheets <ExternalLink size={12} />
                </a>
                <button
                  type="button"
                  disabled={!googleAuthenticated || sheets.syncing}
                  onClick={pullFromGoogleSheets}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white border border-line hover:bg-slate-50 text-[11.5px] font-semibold text-ink-900 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={13} className={sheets.syncing ? 'animate-spin' : ''} /> Pull from Sheet
                </button>
                <button
                  type="button"
                  disabled={!googleAuthenticated || sheets.syncing}
                  onClick={pushAllToGoogleSheets}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-gold-500 hover:bg-gold-600 text-navy-950 text-[11.5px] font-bold cursor-pointer disabled:opacity-50"
                >
                  <UploadCloud size={13} /> Push All 10 Tabs
                </button>
                <button
                  type="button"
                  onClick={disconnectGoogleSheet}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-[11px] font-semibold text-red-700 cursor-pointer"
                >
                  <Unlink size={12} /> Unlink
                </button>
              </div>
            </div>

            {sheets.syncError && (
              <div className="p-3 rounded-lg border border-red-200 bg-red-50 text-[12px] text-red-800">
                {sheets.syncError}
              </div>
            )}

            <label className="flex items-center justify-between p-3 rounded-lg border border-line bg-slate-50/70 cursor-pointer">
              <div>
                <p className="text-[12.5px] font-bold text-ink-900">Auto-Fill Google Sheet on Every Form Entry</p>
                <p className="text-[11px] text-ink-600">
                  When enabled, adding or updating any Employee, Client, Project, Task, Attendance, Break, Payroll, or
                  Leave record prompts to immediately auto-fill the matching Google Sheet tab.
                </p>
              </div>
              <input
                type="checkbox"
                checked={sheets.autoSync}
                onChange={(e) => setAutoSync(e.target.checked)}
                className="w-4 h-4 accent-navy-900 cursor-pointer"
              />
            </label>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Option A: Create Brand New Sheet */}
            <div className="p-4 rounded-xl border border-line bg-slate-50/60 space-y-3">
              <div>
                <p className="text-[13px] font-bold text-ink-900">Option A · Create New VIDEOLAB Master Sheet</p>
                <p className="text-[11.5px] text-ink-600 mt-0.5">
                  Creates a fresh Google Sheet in your Drive with all 10 pre-formatted studio tabs and headers.
                </p>
              </div>
              <input
                type="text"
                value={newSheetName}
                onChange={(e) => setNewSheetName(e.target.value)}
                placeholder="Spreadsheet title"
                className="w-full rounded-lg border border-line bg-white px-3 py-2 text-[12px] outline-none focus:border-gold-500"
              />
              <button
                type="button"
                disabled={!googleAuthenticated || sheets.syncing}
                onClick={() => createAndConnectGoogleSheet(newSheetName.trim() || 'VIDEOLAB Studio Database')}
                className="w-full inline-flex items-center justify-center gap-2 h-9 rounded-lg bg-navy-900 hover:bg-navy-800 text-gold-300 text-[12px] font-bold cursor-pointer disabled:opacity-45"
              >
                <PlusCircle size={14} /> Create & Populate Google Sheet
              </button>
            </div>

            {/* Option B: Connect Existing Sheet URL */}
            <div className="p-4 rounded-xl border border-line bg-slate-50/60 space-y-3">
              <div>
                <p className="text-[13px] font-bold text-ink-900">Option B · Connect Existing Google Sheet Link</p>
                <p className="text-[11.5px] text-ink-600 mt-0.5">
                  Paste your Google Sheets URL or Spreadsheet ID. Missing tabs will be created automatically.
                </p>
              </div>
              <input
                type="text"
                value={sheetUrlInput}
                onChange={(e) => setSheetUrlInput(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                className="w-full rounded-lg border border-line bg-white px-3 py-2 text-[12px] font-mono outline-none focus:border-gold-500"
              />
              <button
                type="button"
                disabled={!googleAuthenticated || sheets.syncing || !sheetUrlInput.trim()}
                onClick={() => connectExistingGoogleSheet(sheetUrlInput)}
                className="w-full inline-flex items-center justify-center gap-2 h-9 rounded-lg bg-gold-500 hover:bg-gold-600 text-navy-950 text-[12px] font-bold cursor-pointer disabled:opacity-45"
              >
                <Link2 size={14} /> Link Existing Google Sheet
              </button>
            </div>
          </div>
        )}
      </SectionCard>

      {/* Step 3: 10-Tab Database Map */}
      <SectionCard
        title="3. Synchronized Google Sheet Tabs (10 Tables)"
        sub="Each VIDEOLAB module maps to a dedicated worksheet tab in your Google Sheet"
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {STUDIO_SHEET_TABS.map((tab) => (
            <div
              key={tab}
              className="p-3 rounded-lg border border-line bg-white flex flex-col justify-between gap-2"
            >
              <div>
                <p className="text-[12px] font-bold text-ink-900">{tab}</p>
                <p className="text-[11px] font-mono text-ink-400 tnum">{rowCountForTab(tab)} rows</p>
              </div>
              <button
                type="button"
                disabled={!googleAuthenticated || !sheets.spreadsheetId || sheets.syncing}
                onClick={() => syncSingleTabNow(tab, `Sync ${tab} tab to Google Sheets.`)}
                className="text-[10.5px] font-semibold text-navy-800 hover:underline text-left cursor-pointer disabled:opacity-40"
              >
                Sync tab →
              </button>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Studio Policy & Reset */}
      <SectionCard
        title="Studio Profile & Local Data"
        sub="VIDEOLAB Surat HQ · Shift 10:00–19:00 · 15-min grace · 60-min paid daily break"
        right={
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-line bg-white hover:bg-slate-50 text-[11.5px] font-semibold text-ink-600 cursor-pointer"
          >
            <RotateCcw size={13} /> Reset Demo Data
          </button>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12px]">
          <div className="p-3 rounded-lg bg-slate-50 border border-line">
            <p className="text-[10.5px] text-ink-400">Studio Name</p>
            <p className="font-bold text-ink-900 mt-0.5">VIDEOLAB Cinematography</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-line">
            <p className="text-[10.5px] text-ink-400">Owner Account</p>
            <p className="font-bold text-ink-900 mt-0.5">Umesh Bhai (Surat HQ)</p>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-line">
            <p className="text-[10.5px] text-ink-400">Standard Shift</p>
            <p className="font-bold text-ink-900 mt-0.5 font-mono">10:00 – 19:00 (Grace 10:15)</p>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
