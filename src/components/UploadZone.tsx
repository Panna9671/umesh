import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Columns3,
  Download,
  FileSpreadsheet,
  Link2,
  Loader2,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { ColumnMapping, ParsedWorkbookMeta, UILanguage } from '../types';
import { ALL_STAFF_TABS_KEY } from '../utils/excelParser';
import { getT } from '../utils/i18n';

interface UploadZoneProps {
  lang: UILanguage;
  workbookMeta: ParsedWorkbookMeta | null;
  isDemoData: boolean;
  rowCount: number;
  uploadError: string | null;
  savedSheetUrl: string;
  isFetchingSheet: boolean;
  onFileSelected: (file: File) => void;
  onFetchGoogleSheet: (url: string) => void;
  onSheetChange: (sheetName: string) => void;
  onMappingChange: (mapping: ColumnMapping) => void;
  onDownloadSample: () => void;
  onExportCurrent: () => void;
  onDismissError: () => void;
}

export function UploadZone({
  lang,
  workbookMeta,
  isDemoData,
  rowCount,
  uploadError,
  savedSheetUrl,
  isFetchingSheet,
  onFileSelected,
  onFetchGoogleSheet,
  onSheetChange,
  onMappingChange,
  onDownloadSample,
  onExportCurrent,
  onDismissError,
}: UploadZoneProps) {
  const t = getT(lang);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [sourceMode, setSourceMode] = useState<'link' | 'file'>('link');
  const [sheetUrlInput, setSheetUrlInput] = useState(savedSheetUrl);
  const [isDragging, setIsDragging] = useState(false);
  const [mappingOpen, setMappingOpen] = useState(false);
  const [draftMapping, setDraftMapping] = useState<ColumnMapping | null>(null);

  useEffect(() => {
    if (savedSheetUrl && !sheetUrlInput) {
      setSheetUrlInput(savedSheetUrl);
    }
  }, [savedSheetUrl, sheetUrlInput]);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFileSelected(files[0]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    setSourceMode('file');
    handleFiles(e.dataTransfer.files);
  };

  const handleLinkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheetUrlInput.trim() || isFetchingSheet) return;
    onFetchGoogleSheet(sheetUrlInput.trim());
  };

  const openMapper = () => {
    if (!workbookMeta) return;
    setDraftMapping({ ...workbookMeta.mapping });
    setMappingOpen(true);
  };

  const applyMapper = () => {
    if (draftMapping) {
      onMappingChange(draftMapping);
    }
    setMappingOpen(false);
  };

  const mappingFields: { key: keyof ColumnMapping; labelHi: string; labelEn: string }[] = [
    { key: 'date', labelHi: 'तारीख कॉलम (डेली फ़िल्टर के लिए)', labelEn: 'Date Column (for Daily Filter)' },
    { key: 'name', labelHi: 'कर्मचारी / स्टाफ का नाम', labelEn: 'Employee / Staff Name' },
    { key: 'department', labelHi: 'विभाग / साइट / टीम', labelEn: 'Department / Site / Team' },
    { key: 'status', labelHi: 'हाजिरी स्थिति (P/A/HD/L)', labelEn: 'Attendance Status (P/A/HD/L)' },
    { key: 'inTime', labelHi: 'आने का समय (In Time)', labelEn: 'In Time' },
    { key: 'outTime', labelHi: 'जाने का समय (Out Time)', labelEn: 'Out Time' },
    { key: 'workCount', labelHi: 'कितना काम किया (Qty / Count)', labelEn: 'Work Output / Quantity' },
    { key: 'workReport', labelHi: 'डेली वर्क रिपोर्ट / रिमार्क', labelEn: 'Daily Work Report / Remarks' },
    { key: 'phone', labelHi: 'व्हाट्सएप / मोबाइल नंबर', labelEn: 'WhatsApp / Mobile Number' },
  ];

  return (
    <section className="bg-white border border-slate-200 rounded-xl">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`p-5 transition-colors rounded-xl ${
          isDragging ? 'bg-emerald-50/70 ring-2 ring-inset ring-emerald-500' : ''
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
          aria-label={t.uploadTitle}
        />

        {/* Source Switcher + Utility Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={sourceMode === 'link'}
              onClick={() => setSourceMode('link')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                sourceMode === 'link'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              {t.tabGoogleLink}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sourceMode === 'file'}
              onClick={() => setSourceMode('file')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                sourceMode === 'file'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              {t.tabUploadFile}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onDownloadSample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              {t.downloadSample}
            </button>
            {rowCount > 0 && (
              <button
                type="button"
                onClick={onExportCurrent}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5 text-slate-500" />
                {t.exportExcel}
              </button>
            )}
          </div>
        </div>

        {/* Mode 1: Paste Google Sheet Link */}
        {sourceMode === 'link' ? (
          <form onSubmit={handleLinkSubmit} className="space-y-2.5">
            <div>
              <h2 className="text-base font-semibold text-slate-900 leading-snug">
                {t.linkTitle}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">{t.linkSubtitle}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1 min-w-0">
                <Link2 className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="url"
                  value={sheetUrlInput}
                  onChange={(e) => setSheetUrlInput(e.target.value)}
                  placeholder={t.linkPlaceholder}
                  required
                  className="w-full pl-9 pr-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-emerald-600"
                />
              </div>
              <button
                type="submit"
                disabled={isFetchingSheet || !sheetUrlInput.trim()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-600"
              >
                {isFetchingSheet ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileSpreadsheet className="h-4 w-4" />
                )}
                {isFetchingSheet ? t.fetchingLinkBtn : t.fetchLinkBtn}
              </button>
            </div>
          </form>
        ) : (
          /* Mode 2: Local Excel / CSV File Upload */
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="h-10 w-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="h-5 w-5 text-emerald-700" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 leading-snug">
                  {t.uploadTitle}
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">{t.uploadSubtitle}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              <Upload className="h-4 w-4" />
              {t.chooseFile}
            </button>
          </div>
        )}

        {/* Active file / Google Sheet metadata bar */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          {workbookMeta ? (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 min-w-0">
              <span className="font-medium text-slate-800 truncate max-w-[260px]">
                {workbookMeta.fileName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{rowCount} rows</span>
              {workbookMeta.sheetNames.length > 1 && (
                <>
                  <span aria-hidden="true">·</span>
                  <label className="inline-flex items-center gap-1.5 text-slate-600">
                    <span>{t.sheetLabel}</span>
                      <select
                        value={workbookMeta.activeSheet}
                        onChange={(e) => onSheetChange(e.target.value)}
                        className="text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded px-2 py-1 focus:outline-none focus:border-emerald-600"
                      >
                        <option value={ALL_STAFF_TABS_KEY}>
                          {lang === 'hi'
                            ? 'सभी स्टाफ शीट एक साथ (All Tabs)'
                            : 'All Staff Combined (All Tabs)'}
                        </option>
                        {workbookMeta.sheetNames.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                  </label>
                </>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-slate-600">
              <span>
                {isDemoData
                  ? t.demoBanner
                  : `${rowCount} ${lang === 'hi' ? 'एंट्रीज़' : 'entries'}`}
              </span>
            </div>
          )}

          {workbookMeta && (
            <div className="flex items-center gap-3 shrink-0">
              {workbookMeta.sourceUrl && (
                <button
                  type="button"
                  disabled={isFetchingSheet}
                  onClick={() => onFetchGoogleSheet(workbookMeta.sourceUrl!)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isFetchingSheet ? 'animate-spin' : ''}`} />
                  {t.refreshLinkBtn}
                </button>
              )}
              <button
                type="button"
                onClick={openMapper}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
              >
                <Columns3 className="h-3.5 w-3.5" />
                {t.mapColumns}
              </button>
            </div>
          )}
        </div>

        {uploadError && (
          <div
            role="alert"
            className="mt-3 flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {uploadError}
            </span>
            <button
              type="button"
              onClick={onDismissError}
              aria-label="Dismiss error"
              className="p-1 hover:text-red-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Column Mapping Modal */}
      {mappingOpen && workbookMeta && draftMapping && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="column-mapping-title"
            className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h3 id="column-mapping-title" className="text-base font-semibold text-slate-900">
                  {t.columnMappingTitle}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{t.columnMappingDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => setMappingOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 max-h-[65vh] overflow-y-auto">
              {mappingFields.map((field) => (
                <div key={field.key} className="grid grid-cols-1 sm:grid-cols-2 items-center gap-2">
                  <label className="text-sm font-medium text-slate-700">
                    {lang === 'hi' ? field.labelHi : field.labelEn}
                  </label>
                  <select
                    value={draftMapping[field.key]}
                    onChange={(e) =>
                      setDraftMapping((prev) =>
                        prev ? { ...prev, [field.key]: e.target.value } : prev
                      )
                    }
                    className="w-full text-sm text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-600"
                  >
                    <option value="">{t.notMapped}</option>
                    {workbookMeta.headers.map((header) => (
                      <option key={header} value={header}>
                        {header}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3.5 bg-slate-50 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setMappingOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 rounded-lg"
              >
                {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={applyMapper}
                className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
              >
                {t.doneBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
