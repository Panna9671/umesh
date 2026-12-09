import { ArrowUpRight, Download, FileSpreadsheet } from 'lucide-react';
import { UILanguage } from '../types';
import { exportRowsToExcel, TEMPLATE_PRESETS, TemplatePreset } from '../utils/excelParser';
import { getT } from '../utils/i18n';

interface TemplatesViewProps {
  lang: UILanguage;
  onLoadTemplate: (preset: TemplatePreset) => void;
}

export function TemplatesView({ lang, onLoadTemplate }: TemplatesViewProps) {
  const t = getT(lang);

  const columnGuide = [
    {
      fieldHi: 'तारीख (Date)',
      fieldEn: 'Date (Daily Filter)',
      headersHi: 'Date, Report Date, Attendance Date, तारीख (या 1-Dec, 2-Dec कॉलम)',
      headersEn: 'Date, Report Date, Attendance Date (or calendar columns 1-Dec, 2-Dec...)',
      exampleHi: '09-12-2026 / 09-Dec-2026',
      exampleEn: '09-12-2026 / 09-Dec-2026',
    },
    {
      fieldHi: 'नाम (Name)',
      fieldEn: 'Staff Name',
      headersHi: 'Employee Name, Name, Staff, Worker, नाम',
      headersEn: 'Employee Name, Name, Staff, Worker',
      exampleHi: 'अमित वर्मा',
      exampleEn: 'Amit Verma',
    },
    {
      fieldHi: 'विभाग (Department)',
      fieldEn: 'Department / Site',
      headersHi: 'Department, Dept, Team, Site, Section, विभाग',
      headersEn: 'Department, Dept, Team, Site, Section',
      exampleHi: 'Accounts / Sales / Plant A',
      exampleEn: 'Accounts / Sales / Plant A',
    },
    {
      fieldHi: 'स्थिति (Status)',
      fieldEn: 'Attendance Status',
      headersHi: 'Status, Attendance, P/A, हाजिरी',
      headersEn: 'Status, Attendance, P/A',
      exampleHi: 'P, Present, A, Absent, HD, Half Day, Leave, Late',
      exampleEn: 'P, Present, A, Absent, HD, Half Day, Leave, Late',
    },
    {
      fieldHi: 'समय (Timings)',
      fieldEn: 'In / Out Time',
      headersHi: 'In Time, Check In, Out Time, Check Out',
      headersEn: 'In Time, Check In, Out Time, Check Out',
      exampleHi: '09:30 AM / 06:30 PM',
      exampleEn: '09:30 AM / 06:30 PM',
    },
    {
      fieldHi: 'डेली वर्क रिपोर्ट',
      fieldEn: 'Daily Work Report',
      headersHi: 'Daily Work Report, Work Done, Task, Remarks, काम की रिपोर्ट',
      headersEn: 'Daily Work Report, Work Done, Task, Remarks',
      exampleHi: '14 बिल क्लियर किए, 3 क्लाइंट विज़िट पूरी',
      exampleEn: 'Cleared 14 invoices, completed 3 client visits',
    },
    {
      fieldHi: 'WhatsApp नंबर (वैकल्पिक)',
      fieldEn: 'WhatsApp Number (Optional)',
      headersHi: 'WhatsApp, Mobile, Phone, Contact, मोबाइल',
      headersEn: 'WhatsApp, Mobile, Phone, Contact',
      exampleHi: '9876543210 / 919876543210',
      exampleEn: '9876543210 / 919876543210',
    },
  ];

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{t.templatesTitle}</h1>
        <p className="text-sm text-slate-500 mt-1">{t.templatesSubtitle}</p>
      </div>

      {/* Template Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {TEMPLATE_PRESETS.map((preset) => (
          <div
            key={preset.id}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                  <FileSpreadsheet className="h-4 w-4" />
                  .xlsx
                </span>
                <span className="font-mono tabular-nums">{preset.rows.length} rows</span>
              </div>
              <h2 className="text-base font-semibold text-slate-900 leading-snug">
                {lang === 'hi' ? preset.titleHi : preset.titleEn}
              </h2>
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                {lang === 'hi' ? preset.descHi : preset.descEn}
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2">
              <button
                type="button"
                onClick={() => exportRowsToExcel(preset.rows, preset.fileName)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                {t.downloadTemplateBtn}
              </button>
              <button
                type="button"
                onClick={() => onLoadTemplate(preset)}
                className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                {t.useInAppBtn}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Auto-Detected Column Reference Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            {lang === 'hi'
              ? 'ऑटो-डिटेक्ट होने वाले एक्सेल कॉलम'
              : 'Auto-Detected Excel Columns'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'hi'
              ? 'आपकी एक्सेल शीट में इनमें से कोई भी हेडिंग होने पर ऐप अपने-आप डेटा पढ़ लेता है। अलग नाम होने पर आप "कॉलम मैपिंग" से बदल सकते हैं।'
              : 'Any of these column names are automatically recognized when you upload an Excel or CSV file. You can also remap custom headers manually.'}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-5">{lang === 'hi' ? 'फ़ील्ड' : 'Field'}</th>
                <th className="py-2.5 px-5">
                  {lang === 'hi' ? 'मान्य कॉलम हेडिंग' : 'Recognized Headers'}
                </th>
                <th className="py-2.5 px-5">{lang === 'hi' ? 'उदाहरण' : 'Example'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {columnGuide.map((item) => (
                <tr key={item.fieldEn} className="hover:bg-slate-50/60">
                  <td className="py-3 px-5 font-medium text-slate-900 whitespace-nowrap">
                    {lang === 'hi' ? item.fieldHi : item.fieldEn}
                  </td>
                  <td className="py-3 px-5 font-mono text-slate-600">
                    {lang === 'hi' ? item.headersHi : item.headersEn}
                  </td>
                  <td className="py-3 px-5 text-slate-600">
                    {lang === 'hi' ? item.exampleHi : item.exampleEn}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
