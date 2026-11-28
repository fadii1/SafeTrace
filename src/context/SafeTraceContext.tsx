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
}

interface NewReportInput {
  category: ReportCategory;
  districtId: DistrictId;
  observedDate: string;
  description: string;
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
  authStatus: AuthSystemStatus;
  refreshAuthStatus: () => Promise<void>;
  signUp: (input: {
    email: string;
    password: string;
    role: 'citizen' | 'admin';
  }) => Promise<void>;
  login: (input: {
    email: string;
    password: string;
    expectedRole?: 'citizen' | 'admin';
  }) => Promise<void>;
  logout: () => void;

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
  // Admin Bearer token kept strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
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

  const fetchAdminQueue = useCallback(async (token: string) => {
    try {
      const res = await fetch('/api/admin/reports', {
        headers: { Authorization: `Bearer ${token}` },
      });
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

  useEffect(() => {
    refreshAuthStatus();
    fetchAnalytics();
  }, [refreshAuthStatus, fetchAnalytics]);

  useEffect(() => {
    if (authToken && currentUser?.role === 'admin') {
      fetchAdminQueue(authToken);
    } else {
      setAdminReports([]);
      setReviewHistory([]);
    }
  }, [authToken, currentUser, fetchAdminQueue]);

  const signUp = async (input: {
    email: string;
    password: string;
    role: 'citizen' | 'admin';
  }) => {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = await parseJsonResponse<{ error?: string; token: string; user: AuthUser }>(res);
    if (!res.ok) {
      throw new Error(data.error || 'Signup failed.');
    }
    setAuthToken(data.token);
    setCurrentUser(data.user);
    await refreshAuthStatus();
  };

  const login = async (input: {
    email: string;
    password: string;
    expectedRole?: 'citizen' | 'admin';
  }) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = await parseJsonResponse<{ error?: string; token: string; user: AuthUser }>(res);
    if (!res.ok) {
      throw new Error(data.error || 'Login failed.');
    }
    setAuthToken(data.token);
    setCurrentUser(data.user);
  };

  const logout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setAdminReports([]);
    setReviewHistory([]);
  };

  const submitReport = async (input: NewReportInput): Promise<CommunityReport> => {
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    });
    const data = await parseJsonResponse<{ error?: string; report: CommunityReport }>(res);
    if (!res.ok) {
      throw new Error(data.error || 'Failed to submit report.');
    }
    await fetchAnalytics();
    if (authToken && currentUser?.role === 'admin') {
      await fetchAdminQueue(authToken);
    }
    return data.report;
  };

  const submitSupportInquiry = async (
    input: NewSupportInquiryInput
  ): Promise<{ id: string }> => {
    const res = await fetch('/api/support-inquiries', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    });
    const data = await parseJsonResponse<{ error?: string; inquiry: { id: string } }>(res);
    if (!res.ok) {
      throw new Error(data.error || 'Failed to submit support request.');
    }
    return data.inquiry;
  };

  const updateReportStatus = async (
    reportId: string,
    status: ReportStatus,
    note?: string,
    overrideCategory?: ReportCategory
  ) => {
    if (!authToken) throw new Error('Admin authentication required.');
    const res = await fetch(`/api/admin/reports/${encodeURIComponent(reportId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        status,
        note,
        category: overrideCategory,
      }),
    });
    const data = await parseJsonResponse<{
      error?: string;
      reports?: CommunityReport[];
      reviewHistory?: ReviewHistoryEntry[];
    }>(res);
    if (!res.ok) {
      throw new Error(data.error || 'Failed to update report.');
    }
    setAdminReports(data.reports ?? []);
    setReviewHistory(data.reviewHistory ?? []);
    await fetchAnalytics();
  };

  const applyAiCategory = async (reportId: string) => {
    const target = adminReports.find((r) => r.id === reportId);
    if (!target || !authToken) return;

    const res = await fetch(`/api/admin/reports/${encodeURIComponent(reportId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        category: target.aiSuggestedCategory,
        note: `Applied AI suggestion: ${target.aiSuggestedCategory}.`,
      }),
    });
    const data = await parseJsonResponse<{
      error?: string;
      reports?: CommunityReport[];
      reviewHistory?: ReviewHistoryEntry[];
    }>(res);
    if (!res.ok) {
      throw new Error(data.error || 'Failed to apply AI suggestion.');
    }
    setAdminReports(data.reports ?? []);
    setReviewHistory(data.reviewHistory ?? []);
    await fetchAnalytics();
  };

  return (
    <SafeTraceContext.Provider
      value={{
        currentUser,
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
