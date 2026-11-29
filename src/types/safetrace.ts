export const ReportCategory = {
  PUBLIC_CONSUMPTION: 'Public Consumption',
  ABANDONED_PARAPHERNALIA: 'Abandoned Paraphernalia',
  SUSPECTED_DISTRIBUTION: 'Suspected Distribution',
  SCHOOL_ZONE_CONCERN: 'School Zone Concern',
  NEED_FOR_OUTREACH: 'Need for Outreach',
} as const;

export type ReportCategory = (typeof ReportCategory)[keyof typeof ReportCategory];

export const ReportStatus = {
  PENDING: 'Pending Review',
  APPROVED: 'Approved',
  DUPLICATE: 'Duplicate',
  REJECTED: 'Rejected',
} as const;

export type ReportStatus = (typeof ReportStatus)[keyof typeof ReportStatus];

export type DistrictId =
  | 'north-harbor'
  | 'oakridge-commons'
  | 'eastgate-transit'
  | 'riverbend-parklands'
  | 'central-market'
  | 'westview-industrial';

export interface DistrictInfo {
  id: DistrictId;
  name: string;
  zoneCode: string;
  description: string;
  coordinates: { cx: number; cy: number };
  polygonPath: string;
}

export interface PrivacyScreeningResult {
  redactedText: string;
  hasFlags: boolean;
  detectedTypes: string[];
}

export interface DuplicateFlag {
  isDuplicate: boolean;
  similarToId?: string;
  reason?: string;
}

export interface EvidenceAttachment {
  id: string;
  reportId: string;
  mimeType: 'image/jpeg';
  sizeBytes: number;
}

export interface CommunityReport {
  id: string;
  category: ReportCategory;
  aiSuggestedCategory: ReportCategory;
  aiConfidenceLabel: 'High Match' | 'Moderate Match' | 'Review Recommended';
  aiRationale: string;
  districtId: DistrictId;
  districtName: string;
  observedDate: string;
  submittedAt: string;
  summary: string;
  redactedDescription: string;
  status: ReportStatus;
  verified: boolean;
  privacyFlagged: boolean;
  privacyFlagTypes: string[];
  duplicateFlag: DuplicateFlag;
  reviewerNote?: string;
  /** Only populated for moderators. Never included in public analytics. */
  evidence?: EvidenceAttachment[];
}

export interface ReviewHistoryEntry {
  id: string;
  reportId: string;
  action: 'Approved' | 'Rejected' | 'Marked Duplicate' | 'Category Updated';
  reviewer: string;
  timestamp: string;
  note: string;
}

export interface RecoveryResource {
  id: string;
  name: string;
  type: 'Rehabilitation Center' | 'Counselling Service' | 'Peer Support Group' | 'Family Guidance';
  districtName: string;
  schedule: string;
  summary: string;
  services: string[];
  accessNote: string;
  isDemoResource: true;
}

export interface PreventionArticle {
  id: string;
  title: string;
  topic: 'Addiction Awareness' | 'Family Guidance' | 'Youth Prevention' | 'Community Outreach';
  readTime: string;
  publishedDate: string;
  excerpt: string;
  body: string[];
}

export interface SupportInquiry {
  id: string;
  supportTopic: string;
  districtName: string;
  preferredChannel: string;
  notes: string;
  submittedAt: string;
}
