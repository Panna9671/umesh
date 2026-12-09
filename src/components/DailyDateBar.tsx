import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { UILanguage } from '../types';
import { formatReadableDate } from '../utils/whatsappFormatter';

interface DailyDateBarProps {
  lang: UILanguage;
  selectedDate: string;
  availableDates: string[]; // sorted descending (newest first)
  filterByDate: boolean;
  dailyCount: number;
  totalSheetCount: number;
  sheetMode: 'rows' | 'matrix' | 'combined-staff-tabs';
  onSelectDate: (isoDate: string) => void;
  onToggleFilterByDate: (filterOnlyDay: boolean) => void;
}

export function DailyDateBar({
  lang,
  selectedDate,
  availableDates,
  filterByDate,
  dailyCount,
  totalSheetCount,
  sheetMode,
  onSelectDate,
  onToggleFilterByDate,
}: DailyDateBarProps) {
  const isHi = lang === 'hi';
  const hasDetectedDates = availableDates.length > 0;

  // Chronological index (availableDates is newest-first: index 0 is newest)
  const currentIdx = availableDates.indexOf(selectedDate);
  const canGoOlder = hasDetectedDates && currentIdx >= 0 && currentIdx < availableDates.length - 1;
  const canGoNewer = hasDetectedDates && currentIdx > 0;
  const latestDate = availableDates[0] || '';

  const handleOlder = () => {
    if (canGoOlder) {
      onSelectDate(availableDates[currentIdx + 1]);
      onToggleFilterByDate(true);
    }
  };

  const handleNewer = () => {
    if (canGoNewer) {
      onSelectDate(availableDates[currentIdx - 1]);
      onToggleFilterByDate(true);
    }
  };

  const formattedSelected = formatReadableDate(selectedDate, isHi ? 'hi' : 'en');

  return (
    <section
      aria-label={isHi ? 'डेली रिपोर्ट तारीख फ़िल्टर' : 'Daily report date filter'}
      className="bg-white border border-slate-200 rounded-xl px-4 py-3.5 sm:px-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Left: Active Day Finder */}
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 whitespace-nowrap">
            <Calendar className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>{isHi ? 'डेली रिपोर्ट तारीख' : 'Daily Report Date'}</span>
          </div>

          <div className="inline-flex items-center gap-1">
            {hasDetectedDates && (
              <button
                type="button"
                onClick={handleOlder}
                disabled={!canGoOlder}
                title={isHi ? 'पिछली तारीख' : 'Previous available day'}
                aria-label="Previous available date"
                className="p-1.5 text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}

            {hasDetectedDates ? (
              <select
                value={availableDates.includes(selectedDate) ? selectedDate : '__custom__'}
                onChange={(e) => {
                  if (e.target.value !== '__custom__') {
                    onSelectDate(e.target.value);
                    onToggleFilterByDate(true);
                  }
                }}
                aria-label={isHi ? 'शीट से तारीख चुनें' : 'Select date from Excel sheet'}
                className="text-sm font-mono tabular-nums font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:bg-white focus:outline-none focus:border-emerald-600"
              >
                {!availableDates.includes(selectedDate) && (
                  <option value="__custom__">{selectedDate}</option>
                )}
                {availableDates.map((iso) => (
                  <option key={iso} value={iso}>
                    {iso} ({formatReadableDate(iso, isHi ? 'hi' : 'en')})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => onSelectDate(e.target.value)}
                aria-label={isHi ? 'रिपोर्ट तारीख' : 'Report date'}
                className="text-sm font-mono tabular-nums font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:bg-white focus:outline-none focus:border-emerald-600"
              />
            )}

            {hasDetectedDates && (
              <button
                type="button"
                onClick={handleNewer}
                disabled={!canGoNewer}
                title={isHi ? 'अगली तारीख' : 'Next available day'}
                aria-label="Next available date"
                className="p-1.5 text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>

          {hasDetectedDates && selectedDate !== latestDate && (
            <button
              type="button"
              onClick={() => {
                onSelectDate(latestDate);
                onToggleFilterByDate(true);
              }}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              {isHi ? `नवीनतम (${latestDate})` : `Latest (${latestDate})`}
            </button>
          )}
        </div>

        {/* Right: Unboxed Metadata Summary + Selected Day vs All Toggle */}
        <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {hasDetectedDates ? (
              <>
                <span className="font-mono tabular-nums font-medium text-slate-800">
                  {filterByDate ? dailyCount : totalSheetCount}{' '}
                  {isHi ? 'एंट्री दिख रही हैं' : 'shown'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {totalSheetCount} {isHi ? 'कुल शीट में' : 'total in sheet'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {availableDates.length} {isHi ? 'दिन' : availableDates.length === 1 ? 'day' : 'days'}
                </span>
                {sheetMode === 'matrix' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 font-medium">
                      {isHi ? 'कैलेंडर शीट' : 'Calendar sheet'}
                    </span>
                  </>
                )}
                {sheetMode === 'combined-staff-tabs' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-700 font-medium">
                      {isHi ? 'सभी स्टाफ टैब संयुक्त' : 'All staff tabs combined'}
                    </span>
                  </>
                )}
              </>
            ) : (
              <span>
                {isHi
                  ? 'शीट में तारीख कॉलम नहीं मिला — सभी एंट्री डेली रिपोर्ट में दिख रही हैं'
                  : 'No Date column in sheet — showing all entries as daily report'}
              </span>
            )}
          </div>

          {hasDetectedDates && availableDates.length > 1 && (
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => onToggleFilterByDate(true)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filterByDate
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isHi ? 'सिर्फ़ इस दिन की रिपोर्ट' : 'Daily Only'}
              </button>
              <button
                type="button"
                onClick={() => onToggleFilterByDate(false)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  !filterByDate
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isHi ? 'पूरी शीट' : 'All Dates'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Inline alert when selected date has 0 matching rows */}
      {hasDetectedDates && filterByDate && dailyCount === 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800">
          <span>
            {isHi
              ? `${formattedSelected} के लिए इस शीट में कोई डेटा नहीं मिला।`
              : `No attendance records found for ${formattedSelected} in this Excel file.`}
          </span>
          <button
            type="button"
            onClick={() => onSelectDate(latestDate)}
            className="font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
          >
            {isHi
              ? `नवीनतम तारीख (${latestDate}) की रिपोर्ट खोलें`
              : `Open latest available day (${latestDate})`}
          </button>
        </div>
      )}
    </section>
  );
}
