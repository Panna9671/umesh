import { ArrowLeft, Calendar, Clock, User } from 'lucide-react';
import { AttendanceRow, UILanguage } from '../types';
import { computeDurationLabel } from '../utils/excelParser';
import { STATUS_LABELS } from '../utils/i18n';
import { formatReadableDate } from '../utils/whatsappFormatter';

interface StaffSpotlightBarProps {
  lang: UILanguage;
  allStaffNames: string[];
  selectedStaff: string; // 'ALL' or staff name
  selectedDate: string;
  selectedStaffDayRows: AttendanceRow[];
  selectedStaffAvailableDates: string[];
  onSelectStaff: (name: string) => void;
  onSelectDate: (isoDate: string) => void;
}

function statusColor(status: AttendanceRow['status']): string {
  switch (status) {
    case 'present':
      return 'text-emerald-700';
    case 'absent':
      return 'text-red-600';
    case 'half-day':
    case 'late':
      return 'text-amber-700';
    case 'leave':
      return 'text-slate-600';
  }
}

export function StaffSpotlightBar({
  lang,
  allStaffNames,
  selectedStaff,
  selectedDate,
  selectedStaffDayRows,
  selectedStaffAvailableDates,
  onSelectStaff,
  onSelectDate,
}: StaffSpotlightBarProps) {
  const isHi = lang === 'hi';
  const isSingleStaff = selectedStaff !== 'ALL';
  const primaryRow = selectedStaffDayRows[0] || null;

  // Combine work quantities across multiple entries on the same day if present
  const workCounts = selectedStaffDayRows
    .map((r) => r.workCount.trim())
    .filter(Boolean);
  const combinedWorkCount = workCounts.join(' · ');

  const duration = primaryRow
    ? computeDurationLabel(primaryRow.inTime, primaryRow.outTime)
    : '';

  if (allStaffNames.length === 0) return null;

  return (
    <section
      aria-label={isHi ? 'स्टाफ नेम-वाइज चयन' : 'Name-wise staff selector'}
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      {/* Top Staff Name Selector Strip */}
      <div className="px-4 py-3 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <User className="h-4 w-4 text-emerald-700 shrink-0" />
          <span className="text-sm font-semibold text-slate-900 whitespace-nowrap">
            {isHi ? 'स्टाफ चुनें (नेम वाइज)' : 'Select Staff (Name-Wise)'}
          </span>
          <span className="text-xs font-mono tabular-nums text-slate-400 whitespace-nowrap">
            · {allStaffNames.length} {isHi ? 'स्टाफ' : 'staff'}
          </span>
        </div>

        {/* Fast dropdown for large teams */}
        <div className="flex items-center gap-2 shrink-0">
          <select
            value={selectedStaff}
            onChange={(e) => onSelectStaff(e.target.value)}
            aria-label={isHi ? 'स्टाफ का नाम चुनें' : 'Select staff member'}
            className="text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 min-w-[200px] focus:bg-white focus:outline-none focus:border-emerald-600"
          >
            <option value="ALL">
              {isHi
                ? `सभी स्टाफ एक साथ (${allStaffNames.length})`
                : `All Staff Together (${allStaffNames.length})`}
            </option>
            {allStaffNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          {isSingleStaff && (
            <button
              type="button"
              onClick={() => onSelectStaff('ALL')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {isHi ? 'सभी स्टाफ' : 'All Staff'}
            </button>
          )}
        </div>
      </div>

      {/* Quick-click Staff Name Tabs */}
      <div className="px-4 pb-3 sm:px-5 flex items-center gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={() => onSelectStaff('ALL')}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 border ${
            selectedStaff === 'ALL'
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          {isHi ? `सभी स्टाफ (${allStaffNames.length})` : `All Staff (${allStaffNames.length})`}
        </button>

        {allStaffNames.map((name) => {
          const active = selectedStaff === name;
          return (
            <button
              key={name}
              type="button"
              onClick={() => onSelectStaff(name)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 border ${
                active
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {name}
            </button>
          );
        })}
      </div>

      {/* Expanded Individual Staff Daily Report Card */}
      {isSingleStaff && (
        <div className="border-t border-slate-200 bg-slate-50/60">
          {selectedStaffDayRows.length === 0 ? (
            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-sm text-slate-600">
                {isHi
                  ? `${selectedStaff} का ${formatReadableDate(selectedDate, 'hi')} को कोई रिकॉर्ड नहीं मिला।`
                  : `No entry found for ${selectedStaff} on ${formatReadableDate(selectedDate, 'en')}.`}
              </div>
              {selectedStaffAvailableDates.length > 0 && (
                <button
                  type="button"
                  onClick={() => onSelectDate(selectedStaffAvailableDates[0])}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap self-start sm:self-auto"
                >
                  {isHi
                    ? `नवीनतम तारीख देखें (${selectedStaffAvailableDates[0]})`
                    : `View latest entry (${selectedStaffAvailableDates[0]})`}
                </button>
              )}
            </div>
          ) : (
            <div>
              {/* Staff Header & 4-Stat Hairline Grid */}
              <div className="px-5 py-4 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{selectedStaff}</h3>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 mt-0.5">
                    {primaryRow?.department && (
                      <>
                        <span>{primaryRow.department}</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span className="font-mono tabular-nums">
                      {formatReadableDate(selectedDate, isHi ? 'hi' : 'en')}
                    </span>
                    {selectedStaffDayRows.length > 1 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {selectedStaffDayRows.length} {isHi ? 'टास्क एंट्री' : 'work entries'}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-white border-b border-slate-200">
                <div className="px-5 py-3.5">
                  <p className="text-xs text-slate-500">{isHi ? 'स्थिति' : 'Status'}</p>
                  <p
                    className={`mt-1 text-base font-bold ${
                      primaryRow ? statusColor(primaryRow.status) : 'text-slate-900'
                    }`}
                  >
                    {primaryRow ? STATUS_LABELS[primaryRow.status][lang] : '—'}
                  </p>
                </div>

                <div className="px-5 py-3.5">
                  <p className="text-xs text-slate-500">{isHi ? 'इन टाइम' : 'In Time'}</p>
                  <p className="mt-1 text-base font-bold font-mono tabular-nums text-slate-900">
                    {primaryRow?.inTime || '—'}
                  </p>
                </div>

                <div className="px-5 py-3.5">
                  <p className="text-xs text-slate-500">{isHi ? 'आउट टाइम' : 'Out Time'}</p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-base font-bold font-mono tabular-nums text-slate-900">
                      {primaryRow?.outTime || '—'}
                    </span>
                    {duration && (
                      <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-slate-500">
                        <Clock className="h-3 w-3" />
                        {duration}
                      </span>
                    )}
                  </div>
                </div>

                <div className="px-5 py-3.5">
                  <p className="text-xs text-slate-500">
                    {isHi ? 'कितना काम किया' : 'Work Output / Qty'}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900 truncate">
                    {combinedWorkCount || '—'}
                  </p>
                </div>
              </div>

              {/* Complete Daily Work Details & Extra Excel Columns */}
              <div className="px-5 py-4 space-y-3">
                <p className="text-xs font-semibold text-slate-600">
                  {isHi ? 'आज का पूरा काम और विवरण' : 'Daily Work Completed & Sheet Details'}
                </p>

                <div className="space-y-3 divide-y divide-slate-200">
                  {selectedStaffDayRows.map((entry, idx) => (
                    <div key={entry.id} className={idx > 0 ? 'pt-3' : ''}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm text-slate-900 leading-relaxed">
                          {selectedStaffDayRows.length > 1 && (
                            <span className="font-mono text-xs text-slate-400 mr-2">
                              {idx + 1}.
                            </span>
                          )}
                          {entry.workReport || (
                            <span className="text-slate-400 italic">
                              {isHi ? 'कोई वर्क विवरण दर्ज नहीं' : 'No work description entered'}
                            </span>
                          )}
                        </p>
                        {entry.workCount && (
                          <span className="text-xs font-mono font-medium text-emerald-700 whitespace-nowrap">
                            {entry.workCount}
                          </span>
                        )}
                      </div>

                      {entry.extraFields.length > 0 && (
                        <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1.5 text-xs">
                          {entry.extraFields.map((ef, efIdx) => (
                            <div key={`${ef.label}-${efIdx}`} className="flex items-baseline gap-1.5">
                              <span className="text-slate-500 shrink-0">{ef.label}:</span>
                              <span className="font-medium text-slate-800 break-words">
                                {ef.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Other Dates Available for This Employee */}
                {selectedStaffAvailableDates.length > 1 && (
                  <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <Calendar className="h-3.5 w-3.5" />
                      {isHi ? 'अन्य तारीखें:' : 'Other dates:'}
                    </span>
                    {selectedStaffAvailableDates.slice(0, 10).map((iso) => (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => onSelectDate(iso)}
                        className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md border transition-colors ${
                          iso === selectedDate
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                        }`}
                      >
                        {iso}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
