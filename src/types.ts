export type AttendanceStatus = 'present' | 'absent' | 'half-day' | 'leave' | 'late';

export type UILanguage = 'hi' | 'en';
export type MessageLanguage = 'hi' | 'hinglish' | 'en';
export type ReportFormat = 'full' | 'summary-absent' | 'work-only';
export type ActiveTab = 'workspace' | 'whatsapp-business' | 'recipients' | 'history' | 'templates';

export interface WhatsAppBusinessStatus {
  configured: boolean;
  apiVersion: string;
  phoneNumberIdMasked: string | null;
}

export interface WhatsAppBusinessSendResultItem {
  to: string;
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface WhatsAppBusinessAccountInfo {
  verifiedName: string;
  displayPhoneNumber: string;
  qualityRating: string;
}

export interface ExtraField {
  label: string;
  value: string;
}

export interface AttendanceRow {
  id: string;
  date: string; // YYYY-MM-DD or '' if undated
  name: string;
  department: string;
  status: AttendanceStatus;
  inTime: string;
  outTime: string;
  workCount: string; // e.g., quantity, units, tasks completed, videos edited
  workReport: string;
  extraFields: ExtraField[]; // any additional columns from the uploaded Excel
  phone: string;
}

export interface ColumnMapping {
  date: string;
  name: string;
  department: string;
  status: string;
  inTime: string;
  outTime: string;
  workCount: string;
  workReport: string;
  phone: string;
}

export interface ParsedWorkbookMeta {
  fileName: string;
  sourceUrl?: string;
  sheetMode: 'rows' | 'matrix' | 'combined-staff-tabs';
  sheetNames: string[];
  activeSheet: string; // '__ALL_STAFF__' when combining all staff tabs
  headers: string[];
  rawRows: Record<string, unknown>[];
  mapping: ColumnMapping;
  uploadedAt: string;
}

export interface ReportConfig {
  companyName: string;
  reportDate: string; // YYYY-MM-DD
  format: ReportFormat;
  messageLanguage: MessageLanguage;
  departmentFilter: string; // 'ALL' or specific department
  staffFilter: string; // 'ALL' or specific staff member name
  includeSummary: boolean;
  includePresentList: boolean;
  includeAbsentList: boolean;
  includeWorkDetails: boolean;
  includeTimings: boolean;
  includeEmojis: boolean;
  customNote: string;
  footerSignature: string;
}

export interface Recipient {
  id: string;
  name: string;
  role: string;
  phone: string; // digits with country code e.g. 919876543210
  isDefault?: boolean;
}

export interface SentReportHistory {
  id: string;
  sentAt: string;
  reportDate: string;
  companyName: string;
  recipientLabel: string;
  totalCount: number;
  presentCount: number;
  absentCount: number;
  halfDayCount: number;
  leaveCount: number;
  messageText: string;
  sourceFileName: string;
}
