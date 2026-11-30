import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEMO_DISTRICTS, HISTORICAL_MONTHLY_BASELINE } from '../data/demoData';
import {
  CommunityReport,
  DistrictId,
  ReportCategory,
  ReportStatus,
  ReviewHistoryEntry,
} from '../types/safetrace';

export interface AuthUser {
  id: string;
  email: string;
  role: 'citizen' | 'admin';
}

export interface AuthSystemStatus {
  hasAdmin: boolean;
  storageProvider: 'supabase' | 'encrypted-memory';
  adminInviteEnabled?: boolean;
}

interface NewReportInput {
  category: ReportCategory;
  districtId: DistrictId;
  observedDate: string;
  description: string;
  /** Base64 JPEG data (already re-encoded in the browser to drop EXIF/GPS) */
  evidence?: Array<{ dataBase64: string }>;
}

interface NewSupportInquiryInput {
  supportTopic: string;
  districtName: string;
  preferredChannel: string;
  notes: string;
}

interface OverviewStats {
  totalReports: number;
  analyzedCount: number;
  processedRate: number;
  pendingCount: number;
  duplicateCount: number;
  aiCategorizedCount: number;
}

interface DistrictAggregate {
  id: DistrictId;
  name: string;
  zoneCode: string;
  description: string;
  count: number;
  intensity: 'High' | 'Medium' | 'Low';
  topCategory: string;
  coordinates: { cx: number; cy: number };
  polygonPath: string;
}

interface SafeTraceContextValue {
  currentUser: AuthUser | null;
  /** True until the saved session cookie has been checked on page load */
  isRestoringSession: boolean;
  authStatus: AuthSystemStatus;
  refreshAuthStatus: () => Promise<void>;
  signUp: (input: {
    email: string;
    password: string;
    role: 'citizen' | 'admin';
    adminCode?: string;
  }) => Promise<AuthUser>;
  login: (input: {
    email: string;
    password: string;
    expectedRole?: 'citizen' | 'admin';
  }) => Promise<AuthUser>;
  logout: () => Promise<void>;

  reports: CommunityReport[];
  adminReports: CommunityReport[];
  reviewHistory: ReviewHistoryEntry[];
  isLoadingData: boolean;
  dataError: string | null;

  submitReport: (input: NewReportInput) => Promise<CommunityReport>;
  submitSupportInquiry: (input: NewSupportInquiryInput) => Promise<{ id: string }>;
  updateReportStatus: (
    reportId: string,
    status: ReportStatus,
    note?: string,
    overrideCategory?: ReportCategory
  ) => Promise<void>;
  applyAiCategory: (reportId: string) => Promise<void>;

  overviewStats: OverviewStats;
  monthlyTrendData: Array<{ month: string; reports: number; analyzed: number }>;
  districtAggregates: DistrictAggregate[];
}

const SafeTraceContext = createContext<SafeTraceContextValue | undefined>(undefined);

const EMPTY_OVERVIEW: OverviewStats = {
  totalReports: HISTORICAL_MONTHLY_BASELINE.reduce((a, b) => a + b.baselineCount, 0),
  analyzedCount: HISTORICAL_MONTHLY_BASELINE.reduce((a, b) => a + b.analyzedBaseline, 0),
  processedRate: 100,
  pendingCount: 0,
  duplicateCount: 0,
  aiCategorizedCount: 0,
};

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(
      res.ok
        ? 'Unexpected server response.'
        : `Server unavailable (${res.status}). Please try again.`
    );
  }
}

export function SafeTraceProvider({ children }: { children: React.ReactNode }) {
  // The session token lives in an httpOnly cookie set by the server, so page scripts
  // never see it. The browser sends it automatically on same-origin requests.
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isRestoringSession, setIsRestoringSession] = useState(true);
  const [authStatus, setAuthStatus] = useState<AuthSystemStatus>({
    hasAdmin: false,
    storageProvider: 'encrypted-memory',
  });

  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [adminReports, setAdminReports] = useState<CommunityReport[]>([]);
  const [reviewHistory, setReviewHistory] = useState<ReviewHistoryEntry[]>([]);
  const [overviewStats, setOverviewStats] = useState<OverviewStats>(EMPTY_OVERVIEW);
  const [monthlyTrendData, setMonthlyTrendData] = useState<
    Array<{ month: string; reports: number; analyzed: number }>
  >(
    HISTORICAL_MONTHLY_BASELINE.map((m) => ({
      month: m.month,
      reports: m.baselineCount,
      analyzed: m.analyzedBaseline,
    }))
  );
  const [districtAggregates, setDistrictAggregates] = useState<DistrictAggregate[]>(
    DEMO_DISTRICTS.map((d) => ({
      ...d,
      count: 0,
      intensity: 'Low',
      topCategory: 'Need for Outreach',
    }))
  );

  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status');
      if (res.ok) {
        const data = await parseJsonResponse<AuthSystemStatus>(res);
        setAuthStatus(data);
      }
    } catch {
      // ignore initial status fetch error
    }
  }, []);

  const fetchAnalytics = useCallback(async () => {
    setIsLoadingData(true);
    setDataError(null);
    try {
      const res = await fetch('/api/analytics');
      const data = await parseJsonResponse<{
        error?: string;
        overviewStats: OverviewStats;
        monthlyTrendData: Array<{ month: string; reports: number; analyzed: number }>;
        districtAggregates: DistrictAggregate[];
        reports?: CommunityReport[];
      }>(res);
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load community analytics.');
      }
      setOverviewStats(data.overviewStats);
      setMonthlyTrendData(data.monthlyTrendData);
      setDistrictAggregates(data.districtAggregates);
      setReports(
        (data.reports ?? []).map((r: CommunityReport) => ({
          ...r,
          redactedDescription: r.summary,
          aiRationale: '',
        }))
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to fetch analytics.');
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  const fetchAdminQueue = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/reports', { credentials: 'same-origin' });
      if (res.ok) {
        const data = await parseJsonResponse<{
          reports?: CommunityReport[];
          reviewHistory?: ReviewHistoryEntry[];
        }>(res);
        setAdminReports(data.reports ?? []);
        setReviewHistory(data.reviewHistory ?? []);
      }
    } catch {
      // handled in UI if admin fetch fails
    }
  }, []);

  // Restore the session from the httpOnly cookie on page load
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
        if (res.ok) {
          const data = await parseJsonResponse<{ user: AuthUser }>(res);
          if (!cancelled) setCurrentUser(data.user);
        }
      } catch {
        // not signed in
      } finally {
        if (!cancelled) setIsRestoringSession(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    refreshAuthStatus();
    fetchAnalytics();
  }, [refreshAuthStatus, fetchAnalytics]);

  useEffect(() => {
    if (currentUser?.role !== 'admin') {
      setAdminReports([]);
      setReviewHistory([]);
      return;
    }
    fetchAdminQueue();
    // New citizen reports arrive from other devices, so refresh the queue periodically
    // and whenever the moderator returns to the tab.
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') fetchAdminQueue();
    }, 20_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') fetchAdminQueue();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [currentUser, fetchAdminQueue]);

  const signUp = async (input: {
    email: string;
    password: string;
    role: 'citizen' | 'admin';
    adminCode?: string;
  }): Promise<AuthUser> => {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = await parseJsonResponse<{ error?: string; user: AuthUser }>(res);
    if (!res.ok) {
      throw new Error(data.error || 'Signup failed.');
    }
    setCurrentUser(data.user);
    await refreshAuthStatus();
    return data.user;
  };

  const login = async (input: {
    email: string;
    password: string;
    expectedRole?: 'citizen' | 'admin';
  }): Promise<AuthUser> => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = await parseJsonResponse<{ error?: string; user: AuthUser }>(res);
    if (!res.ok) {
      throw new Error(data.error || 'Login failed.');
    }
    setCurrentUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    } catch {
      // clear local state regardless
    }
    setCurrentUser(null);
    setAdminReports([]);
    setReviewHistory([]);
  };

  const submitReport = async (input: NewReportInput): Promise<CommunityReport> => {
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = await parseJsonResponse<{ error?: string; report: CommunityReport }>(res);
    if (!res.ok) {
      throw new Error(data.error || 'Failed to submit report.');
    }
    await fetchAnalytics();
    if (currentUser?.role === 'admin') {
      await fetchAdminQueue();
    }
    return data.report;
  };

  const submitSupportInquiry = async (
    input: NewSupportInquiryInput
  ): Promise<{ id: string }> => {
    const res = await fetch('/api/support-inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = await parseJsonResponse<{ error?: string; inquiry: { id: string } }>(res);
    if (!res.ok) {
      throw new Error(data.error || 'Failed to submit support request.');
    }
    return data.inquiry;
  };

  const patchReport = async (reportId: string, body: Record<string, unknown>) => {
    const res = await fetch(`/api/admin/reports/${encodeURIComponent(reportId)}`, {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await parseJsonResponse<{
      error?: string;
      reports?: CommunityReport[];
      reviewHistory?: ReviewHistoryEntry[];
    }>(res);
    if (res.status === 401) {
      setCurrentUser(null);
      throw new Error('Your session expired. Please sign in again.');
    }
    if (!res.ok) {
      throw new Error(data.error || 'Failed to update report.');
    }
    setAdminReports(data.reports ?? []);
    setReviewHistory(data.reviewHistory ?? []);
    await fetchAnalytics();
  };

  const updateReportStatus = async (
    reportId: string,
    status: ReportStatus,
    note?: string,
    overrideCategory?: ReportCategory
  ) => {
    if (currentUser?.role !== 'admin') throw new Error('Admin authentication required.');
    await patchReport(reportId, { status, note, category: overrideCategory });
  };

  const applyAiCategory = async (reportId: string) => {
    const target = adminReports.find((r) => r.id === reportId);
    if (!target || currentUser?.role !== 'admin') return;
    await patchReport(reportId, {
      category: target.aiSuggestedCategory,
      note: `Applied AI suggestion: ${target.aiSuggestedCategory}.`,
    });
  };

  return (
    <SafeTraceContext.Provider
      value={{
        currentUser,
        isRestoringSession,
        authStatus,
        refreshAuthStatus,
        signUp,
        login,
        logout,
        reports,
        adminReports,
        reviewHistory,
        isLoadingData,
        dataError,
        submitReport,
        submitSupportInquiry,
        updateReportStatus,
        applyAiCategory,
        overviewStats,
        monthlyTrendData,
        districtAggregates,
      }}
    >
      {children}
    </SafeTraceContext.Provider>
  );
}

export function useSafeTrace() {
  const ctx = useContext(SafeTraceContext);
  if (!ctx) {
    throw new Error('useSafeTrace must be used within a SafeTraceProvider');
  }
  return ctx;
}
