import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  INITIAL_DEMO_REPORTS,
  INITIAL_REVIEW_HISTORY,
} from '../data/demoData.ts';
import {
  type CommunityReport,
  type DuplicateFlag,
  type EvidenceAttachment,
  type ReportCategory,
  ReportStatus,
  type ReviewHistoryEntry,
} from '../types/safetrace.ts';
import { decryptBuffer, decryptText, encryptBuffer, encryptText } from './crypto.ts';

export interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  role: 'citizen' | 'admin';
  createdAt: string;
}

interface EncryptedReportRecord {
  id: string;
  category: ReportCategory;
  aiSuggestedCategory: ReportCategory;
  aiConfidenceLabel: 'High Match' | 'Moderate Match' | 'Review Recommended';
  aiRationale: string;
  districtId: CommunityReport['districtId'];
  districtName: string;
  observedDate: string;
  submittedAt: string;
  summary: string;
  encryptedDescription: string;
  encryptionIv: string;
  encryptionTag: string;
  status: ReportStatus;
  verified: boolean;
  privacyFlagged: boolean;
  privacyFlagTypes: string[];
  duplicateFlag: DuplicateFlag;
  reviewerNote?: string;
}

interface EncryptedSupportRecord {
  id: string;
  supportTopic: string;
  districtName: string;
  preferredChannel: string;
  encryptedNotes: string;
  encryptionIv: string;
  encryptionTag: string;
  submittedAt: string;
}

export class StorageError extends Error {}

let cachedClient: { url: string; key: string; client: SupabaseClient } | null = null;

/**
 * Returns a Supabase client when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set,
 * otherwise null (local demo mode with the encrypted in-memory store).
 */
/** Removes surrounding quotes/whitespace that often sneak in when pasting into dashboards. */
function cleanEnv(value: string | undefined): string {
  return (value ?? '').trim().replace(/^["']+|["']+$/g, '').trim();
}

/**
 * Accepts "https://ref.supabase.co", "ref.supabase.co", or just the project ref.
 * Throws a StorageError describing the problem (never the value itself).
 */
function normalizeSupabaseUrl(raw: string): string {
  let value = raw.replace(/\/+$/, '');
  if (/^(sb_|eyJ)/.test(value)) {
    throw new StorageError(
      'SUPABASE_URL contains an API key. Put the Project URL (https://<ref>.supabase.co) here and the secret key in SUPABASE_SERVICE_ROLE_KEY.'
    );
  }
  if (/^[a-z0-9]{15,30}$/.test(value)) value = `${value}.supabase.co`;
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new StorageError(
      `SUPABASE_URL is not a valid URL (length ${raw.length}${/\s/.test(raw) ? ', contains spaces' : ''}). Expected https://<ref>.supabase.co`
    );
  }
  return parsed.origin;
}

function getSupabaseClient(): SupabaseClient | null {
  const rawUrl = cleanEnv(process.env.SUPABASE_URL);
  const key = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!rawUrl || !key) return null;

  if (cachedClient && cachedClient.url === rawUrl && cachedClient.key === key) {
    return cachedClient.client;
  }

  if (/^https?:\/\//i.test(key) || !/^(sb_secret_|eyJ)/.test(key)) {
    throw new StorageError(
      /^sb_publishable_/.test(key)
        ? 'SUPABASE_SERVICE_ROLE_KEY is the publishable key. Use the secret key (sb_secret_...) instead.'
        : 'SUPABASE_SERVICE_ROLE_KEY does not look like a Supabase secret key (expected sb_secret_... or eyJ...).'
    );
  }

  const url = normalizeSupabaseUrl(rawUrl);
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  cachedClient = { url: rawUrl, key, client };
  return client;
}

/**
 * Called when a Supabase request fails. When Supabase is configured we never fall back to
 * memory: on serverless hosts every instance has its own memory, so a silent fallback makes
 * reports "disappear" between the reporter and the moderator. Fail loudly instead.
 */
function markSupabaseUnavailable(err: unknown): never {
  if (err instanceof StorageError) throw err;
  const message =
    err && typeof err === 'object' && 'message' in err
      ? String((err as { message: unknown }).message)
      : String(err);
  console.error(`[SafeTrace] Supabase request failed: ${message}`);
  throw new StorageError(`Database error: ${message || 'Supabase unavailable'}`);
}

// In-memory encrypted fallback store when Supabase is not configured or schema is not initialized
const memoryUsers: StoredUser[] = [];
const memoryReports: EncryptedReportRecord[] = INITIAL_DEMO_REPORTS.map((r) => {
  const enc = encryptText(r.redactedDescription);
  return {
    id: r.id,
    category: r.category,
    aiSuggestedCategory: r.aiSuggestedCategory,
    aiConfidenceLabel: r.aiConfidenceLabel,
    aiRationale: r.aiRationale,
    districtId: r.districtId,
    districtName: r.districtName,
    observedDate: r.observedDate,
    submittedAt: r.submittedAt,
    summary: r.summary,
    encryptedDescription: enc.ciphertext,
    encryptionIv: enc.iv,
    encryptionTag: enc.authTag,
    status: r.status,
    verified: r.verified,
    privacyFlagged: r.privacyFlagged,
    privacyFlagTypes: r.privacyFlagTypes,
    duplicateFlag: r.duplicateFlag,
    reviewerNote: r.reviewerNote,
  };
});
const memoryHistory: ReviewHistoryEntry[] = [...INITIAL_REVIEW_HISTORY];
const memoryInquiries: EncryptedSupportRecord[] = [];

interface EncryptedEvidenceRecord extends EvidenceAttachment {
  encryptedData: string;
  encryptionIv: string;
  encryptionTag: string;
  createdAt: string;
}
const memoryEvidence: EncryptedEvidenceRecord[] = [];

export function isSupabaseConfigured(): boolean {
  return Boolean(cleanEnv(process.env.SUPABASE_URL) && cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY));
}

export async function getAuthSystemStatus(): Promise<{
  hasAdmin: boolean;
  storageProvider: 'supabase' | 'encrypted-memory';
}> {
  const supabase = getSupabaseClient();

  if (supabase) {
    try {
      const { count, error } = await supabase
        .from('safetrace_users')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'admin');
      if (error) {
        markSupabaseUnavailable(error);
      } else {
        return {
          hasAdmin: (count ?? 0) > 0,
          storageProvider: 'supabase',
        };
      }
    } catch (err) {
      markSupabaseUnavailable(err);
    }
  }

  return {
    hasAdmin: memoryUsers.some((u) => u.role === 'admin'),
    storageProvider: 'encrypted-memory',
  };
}

export async function findUserByEmail(email: string): Promise<StoredUser | null> {
  const normalized = email.trim().toLowerCase();
  const supabase = getSupabaseClient();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('safetrace_users')
        .select('id, email, password_hash, role, created_at')
        .eq('email', normalized)
        .maybeSingle();

      if (error) {
        markSupabaseUnavailable(error);
      } else {
        if (!data) return null;
        return {
          id: data.id,
          email: data.email,
          passwordHash: data.password_hash,
          role: data.role as 'citizen' | 'admin',
          createdAt: data.created_at,
        };
      }
    } catch (err) {
      markSupabaseUnavailable(err);
    }
  }

  return memoryUsers.find((u) => u.email === normalized) ?? null;
}

export async function createUserAccount(input: {
  email: string;
  passwordHash: string;
  role: 'citizen' | 'admin';
}): Promise<StoredUser> {
  const normalized = input.email.trim().toLowerCase();
  const supabase = getSupabaseClient();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('safetrace_users')
        .insert({
          email: normalized,
          password_hash: input.passwordHash,
          role: input.role,
        })
        .select('id, email, password_hash, role, created_at')
        .single();

      if (error) {
        markSupabaseUnavailable(error);
      } else {
        return {
          id: data.id,
          email: data.email,
          passwordHash: data.password_hash,
          role: data.role as 'citizen' | 'admin',
          createdAt: data.created_at,
        };
      }
    } catch (err) {
      markSupabaseUnavailable(err);
    }
  }

  const user: StoredUser = {
    id: crypto.randomUUID(),
    email: normalized,
    passwordHash: input.passwordHash,
    role: input.role,
    createdAt: new Date().toISOString(),
  };
  memoryUsers.push(user);
  return user;
}

function mapSupabaseReport(row: Record<string, unknown>): EncryptedReportRecord {
  return {
    id: String(row.id),
    category: row.category as ReportCategory,
    aiSuggestedCategory: row.ai_suggested_category as ReportCategory,
    aiConfidenceLabel: row.ai_confidence_label as CommunityReport['aiConfidenceLabel'],
    aiRationale: String(row.ai_rationale),
    districtId: row.district_id as CommunityReport['districtId'],
    districtName: String(row.district_name),
    observedDate: String(row.observed_date),
    submittedAt: String(row.submitted_at),
    summary: String(row.summary),
    encryptedDescription: String(row.encrypted_description),
    encryptionIv: String(row.encryption_iv),
    encryptionTag: String(row.encryption_tag),
    status: row.status as ReportStatus,
    verified: Boolean(row.verified),
    privacyFlagged: Boolean(row.privacy_flagged),
    privacyFlagTypes: Array.isArray(row.privacy_flag_types)
      ? (row.privacy_flag_types as string[])
      : [],
    duplicateFlag: (row.duplicate_flag as DuplicateFlag) ?? { isDuplicate: false },
    reviewerNote: row.reviewer_note ? String(row.reviewer_note) : undefined,
  };
}

export async function listReportsForAdmin(): Promise<CommunityReport[]> {
  const supabase = getSupabaseClient();
  let records: EncryptedReportRecord[] | null = null;

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('safetrace_reports')
        .select('*')
        .order('submitted_at', { ascending: false });
      if (error) {
        markSupabaseUnavailable(error);
      } else {
        records = (data ?? []).map((row) => mapSupabaseReport(row as Record<string, unknown>));
      }
    } catch (err) {
      markSupabaseUnavailable(err);
    }
  }

  const activeRecords = records ?? memoryReports;
  const evidenceByReport = await listEvidenceByReport();

  const safeDecrypt = (rec: EncryptedReportRecord) => {
    try {
      return decryptText({
        ciphertext: rec.encryptedDescription,
        iv: rec.encryptionIv,
        authTag: rec.encryptionTag,
      });
    } catch {
      // Encrypted with a different ENCRYPTION_KEY. Show a placeholder instead of
      // failing the whole moderation queue.
      return '[Unable to decrypt: this report was saved with a different ENCRYPTION_KEY.]';
    }
  };

  return activeRecords.map((rec) => ({
    evidence: evidenceByReport.get(rec.id) ?? [],
    id: rec.id,
    category: rec.category,
    aiSuggestedCategory: rec.aiSuggestedCategory,
    aiConfidenceLabel: rec.aiConfidenceLabel,
    aiRationale: rec.aiRationale,
    districtId: rec.districtId,
    districtName: rec.districtName,
    observedDate: rec.observedDate,
    submittedAt: rec.submittedAt,
    summary: rec.summary,
    redactedDescription: safeDecrypt(rec),
    status: rec.status,
    verified: rec.verified,
    privacyFlagged: rec.privacyFlagged,
    privacyFlagTypes: rec.privacyFlagTypes,
    duplicateFlag: rec.duplicateFlag,
    reviewerNote: rec.reviewerNote,
  }));
}

export async function listSanitizedReportsForPublicAnalytics(): Promise<
  Array<Omit<CommunityReport, 'redactedDescription' | 'reviewerNote' | 'aiRationale'>>
> {
  const supabase = getSupabaseClient();
  let records: EncryptedReportRecord[] | null = null;

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('safetrace_reports')
        .select(
          'id, category, ai_suggested_category, ai_confidence_label, district_id, district_name, observed_date, submitted_at, summary, status, verified, privacy_flagged, privacy_flag_types, duplicate_flag'
        )
        .order('submitted_at', { ascending: false });

      if (error) {
        markSupabaseUnavailable(error);
      } else {
        records = (data ?? []).map((row) =>
          mapSupabaseReport({
            ...row,
            ai_rationale: '',
            encrypted_description: '',
            encryption_iv: '',
            encryption_tag: '',
          })
        );
      }
    } catch (err) {
      markSupabaseUnavailable(err);
    }
  }

  const activeRecords = records ?? memoryReports;

  return activeRecords.map((rec) => ({
    id: rec.id,
    category: rec.category,
    aiSuggestedCategory: rec.aiSuggestedCategory,
    aiConfidenceLabel: rec.aiConfidenceLabel,
    districtId: rec.districtId,
    districtName: rec.districtName,
    observedDate: rec.observedDate,
    submittedAt: rec.submittedAt,
    summary: rec.summary,
    status: rec.status,
    verified: rec.verified,
    privacyFlagged: rec.privacyFlagged,
    privacyFlagTypes: rec.privacyFlagTypes,
    duplicateFlag: rec.duplicateFlag,
  }));
}

export async function insertAnonymousReport(report: CommunityReport): Promise<void> {
  const enc = encryptText(report.redactedDescription);
  const supabase = getSupabaseClient();

  if (supabase) {
    try {
      const { error } = await supabase.from('safetrace_reports').insert({
        id: report.id,
        category: report.category,
        ai_suggested_category: report.aiSuggestedCategory,
        ai_confidence_label: report.aiConfidenceLabel,
        ai_rationale: report.aiRationale,
        district_id: report.districtId,
        district_name: report.districtName,
        observed_date: report.observedDate,
        submitted_at: report.submittedAt,
        summary: report.summary,
        encrypted_description: enc.ciphertext,
        encryption_iv: enc.iv,
        encryption_tag: enc.authTag,
        status: report.status,
        verified: report.verified,
        privacy_flagged: report.privacyFlagged,
        privacy_flag_types: report.privacyFlagTypes,
        duplicate_flag: report.duplicateFlag,
      });
      if (!error) return;
      markSupabaseUnavailable(error);
    } catch (err) {
      markSupabaseUnavailable(err);
    }
  }

  memoryReports.unshift({
    id: report.id,
    category: report.category,
    aiSuggestedCategory: report.aiSuggestedCategory,
    aiConfidenceLabel: report.aiConfidenceLabel,
    aiRationale: report.aiRationale,
    districtId: report.districtId,
    districtName: report.districtName,
    observedDate: report.observedDate,
    submittedAt: report.submittedAt,
    summary: report.summary,
    encryptedDescription: enc.ciphertext,
    encryptionIv: enc.iv,
    encryptionTag: enc.authTag,
    status: report.status,
    verified: report.verified,
    privacyFlagged: report.privacyFlagged,
    privacyFlagTypes: report.privacyFlagTypes,
    duplicateFlag: report.duplicateFlag,
    reviewerNote: report.reviewerNote,
  });
}

export async function updateReportDecision(input: {
  reportId: string;
  status?: ReportStatus;
  category?: ReportCategory;
  reviewerNote?: string;
  historyEntry: ReviewHistoryEntry;
}): Promise<boolean> {
  const supabase = getSupabaseClient();

  if (supabase) {
    try {
      const updatePayload: Record<string, unknown> = {};
      if (input.status) {
        updatePayload.status = input.status;
        updatePayload.verified =
          input.status === ReportStatus.APPROVED || input.status === ReportStatus.DUPLICATE;
      }
      if (input.category) {
        updatePayload.category = input.category;
      }
      if (input.reviewerNote !== undefined) {
        updatePayload.reviewer_note = input.reviewerNote;
      }

      const { error: updateErr, data } = await supabase
        .from('safetrace_reports')
        .update(updatePayload)
        .eq('id', input.reportId)
        .select('id');

      if (updateErr) {
        markSupabaseUnavailable(updateErr);
      } else {
        if (!data || data.length === 0) return false;

        const { error: histErr } = await supabase.from('safetrace_review_history').insert({
          id: input.historyEntry.id,
          report_id: input.historyEntry.reportId,
          action: input.historyEntry.action,
          reviewer: input.historyEntry.reviewer,
          timestamp: input.historyEntry.timestamp,
          note: input.historyEntry.note,
        });
        if (histErr) {
          markSupabaseUnavailable(histErr);
        }
        return true;
      }
    } catch (err) {
      markSupabaseUnavailable(err);
    }
  }

  const target = memoryReports.find((r) => r.id === input.reportId);
  if (!target) return false;

  if (input.status) {
    target.status = input.status;
    target.verified =
      input.status === ReportStatus.APPROVED || input.status === ReportStatus.DUPLICATE;
  }
  if (input.category) {
    target.category = input.category;
  }
  if (input.reviewerNote !== undefined && input.reviewerNote.trim()) {
    target.reviewerNote = input.reviewerNote.trim();
  }
  memoryHistory.unshift(input.historyEntry);
  return true;
}

export async function listReviewHistory(): Promise<ReviewHistoryEntry[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('safetrace_review_history')
        .select('*')
        .order('timestamp', { ascending: false });
      if (error) {
        markSupabaseUnavailable(error);
      } else {
        return (data ?? []).map((row) => ({
          id: String(row.id),
          reportId: String(row.report_id),
          action: row.action as ReviewHistoryEntry['action'],
          reviewer: String(row.reviewer),
          timestamp: String(row.timestamp),
          note: String(row.note),
        }));
      }
    } catch (err) {
      markSupabaseUnavailable(err);
    }
  }

  return memoryHistory;
}

export async function insertEncryptedSupportInquiry(input: {
  id: string;
  supportTopic: string;
  districtName: string;
  preferredChannel: string;
  notes: string;
  submittedAt: string;
}): Promise<void> {
  const enc = encryptText(input.notes);
  const supabase = getSupabaseClient();

  if (supabase) {
    try {
      const { error } = await supabase.from('safetrace_support_inquiries').insert({
        id: input.id,
        support_topic: input.supportTopic,
        district_name: input.districtName,
        preferred_channel: input.preferredChannel,
        encrypted_notes: enc.ciphertext,
        encryption_iv: enc.iv,
        encryption_tag: enc.authTag,
        submitted_at: input.submittedAt,
      });
      if (!error) return;
      markSupabaseUnavailable(error);
    } catch (err) {
      markSupabaseUnavailable(err);
    }
  }

  memoryInquiries.unshift({
    id: input.id,
    supportTopic: input.supportTopic,
    districtName: input.districtName,
    preferredChannel: input.preferredChannel,
    encryptedNotes: enc.ciphertext,
    encryptionIv: enc.iv,
    encryptionTag: enc.authTag,
    submittedAt: input.submittedAt,
  });
}

export async function getNextReportSequenceNumber(): Promise<number> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { count, error } = await supabase
        .from('safetrace_reports')
        .select('id', { count: 'exact', head: true });
      if (!error) {
        return 842 + (count ?? 0);
      }
      markSupabaseUnavailable(error);
    } catch (err) {
      markSupabaseUnavailable(err);
    }
  }
  return 842 + (memoryReports.length - INITIAL_DEMO_REPORTS.length);
}

// ---------------------------------------------------------------------------
// Evidence photos (AES-256-GCM encrypted, moderator-only access)
// ---------------------------------------------------------------------------

export async function insertReportEvidence(
  reportId: string,
  photos: Buffer[]
): Promise<EvidenceAttachment[]> {
  if (photos.length === 0) return [];

  const records: EncryptedEvidenceRecord[] = photos.map((data) => {
    const enc = encryptBuffer(data);
    return {
      id: `EV-${crypto.randomUUID()}`,
      reportId,
      mimeType: 'image/jpeg',
      sizeBytes: data.length,
      encryptedData: enc.ciphertext,
      encryptionIv: enc.iv,
      encryptionTag: enc.authTag,
      createdAt: new Date().toISOString(),
    };
  });

  const supabase = getSupabaseClient();
  let stored = false;
  if (supabase) {
    try {
      const { error } = await supabase.from('safetrace_report_evidence').insert(
        records.map((r) => ({
          id: r.id,
          report_id: r.reportId,
          mime_type: r.mimeType,
          size_bytes: r.sizeBytes,
          encrypted_data: r.encryptedData,
          encryption_iv: r.encryptionIv,
          encryption_tag: r.encryptionTag,
          created_at: r.createdAt,
        }))
      );
      if (error) markSupabaseUnavailable(error);
      else stored = true;
    } catch (err) {
      markSupabaseUnavailable(err);
    }
  }
  if (!stored) memoryEvidence.push(...records);

  return records.map(({ id, reportId: rid, mimeType, sizeBytes }) => ({
    id,
    reportId: rid,
    mimeType,
    sizeBytes,
  }));
}

async function listEvidenceByReport(): Promise<Map<string, EvidenceAttachment[]>> {
  let items: EvidenceAttachment[] | null = null;
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('safetrace_report_evidence')
        .select('id, report_id, mime_type, size_bytes')
        .order('created_at', { ascending: true });
      if (error) {
        markSupabaseUnavailable(error);
      } else {
        items = (data ?? []).map((row) => ({
          id: String(row.id),
          reportId: String(row.report_id),
          mimeType: 'image/jpeg' as const,
          sizeBytes: Number(row.size_bytes),
        }));
      }
    } catch (err) {
      markSupabaseUnavailable(err);
    }
  }

  const source =
    items ??
    memoryEvidence.map(({ id, reportId, mimeType, sizeBytes }) => ({
      id,
      reportId,
      mimeType,
      sizeBytes,
    }));

  const grouped = new Map<string, EvidenceAttachment[]>();
  for (const item of source) {
    const list = grouped.get(item.reportId) ?? [];
    list.push(item);
    grouped.set(item.reportId, list);
  }
  return grouped;
}

export async function getEvidenceFile(
  evidenceId: string
): Promise<{ mimeType: 'image/jpeg'; data: Buffer } | null> {
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('safetrace_report_evidence')
        .select('encrypted_data, encryption_iv, encryption_tag')
        .eq('id', evidenceId)
        .maybeSingle();
      if (error) {
        markSupabaseUnavailable(error);
      } else {
        if (!data) return null;
        return {
          mimeType: 'image/jpeg',
          data: decryptBuffer({
            ciphertext: String(data.encrypted_data),
            iv: String(data.encryption_iv),
            authTag: String(data.encryption_tag),
          }),
        };
      }
    } catch (err) {
      markSupabaseUnavailable(err);
    }
  }

  const rec = memoryEvidence.find((e) => e.id === evidenceId);
  if (!rec) return null;
  return {
    mimeType: rec.mimeType,
    data: decryptBuffer({
      ciphertext: rec.encryptedData,
      iv: rec.encryptionIv,
      authTag: rec.encryptionTag,
    }),
  };
}
