import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ImageIcon,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  EyeOff,
  History,
  Lock,
  LogIn,
  LogOut,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useSafeTrace } from '../context/SafeTraceContext';
import { ReportStatus } from '../types/safetrace';

type StatusTab = 'All' | ReportStatus;

export function AdminPanelPage({ initialMode = 'login' }: { initialMode?: 'login' | 'signup' }) {
  const {
    currentUser,
    isRestoringSession,
    authStatus,
    adminReports,
    reviewHistory,
    login,
    signUp,
    logout,
    updateReportStatus,
    applyAiCategory,
  } = useSafeTrace();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  useEffect(() => setMode(initialMode), [initialMode]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [adminCode, setAdminCode] = useState('');

  const signupNeedsCode = Boolean(authStatus.adminInviteEnabled);
  const [authError, setAuthError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const [statusTab, setStatusTab] = useState<StatusTab>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReportId, setSelectedReportId] = useState<string>('');
  const [reviewerNote, setReviewerNote] = useState('');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const isAdmin = currentUser?.role === 'admin';

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setAuthError('Enter a valid email address.');
      return;
    }
    if (mode === 'signup') {
      if (password.length < 8) {
        setAuthError('Password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
      if (signupNeedsCode && !adminCode.trim()) {
        setAuthError('Enter the moderator invite code.');
        return;
      }
    } else if (!password) {
      setAuthError('Enter your password.');
      return;
    }

    setIsAuthenticating(true);
    try {
      if (mode === 'signup') {
        await signUp({
          email: email.trim(),
          password,
          role: 'admin',
          adminCode: adminCode.trim() || undefined,
        });
      } else {
        await login({
          email: email.trim(),
          password,
          expectedRole: 'admin',
        });
      }
      setPassword('');
      setConfirmPassword('');
      setAdminCode('');
      navigate('/admin', { replace: true });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const filteredReports = useMemo(() => {
    return adminReports.filter((r) => {
      if (statusTab !== 'All' && r.status !== statusTab) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${r.id} ${r.districtName} ${r.category} ${r.redactedDescription}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [adminReports, statusTab, searchQuery]);

  const activeReport =
    adminReports.find((r) => r.id === selectedReportId) ?? filteredReports[0] ?? adminReports[0];

  const queueCounts = useMemo(
    () => ({
      pending: adminReports.filter((r) => r.status === ReportStatus.PENDING).length,
      privacyFlagged: adminReports.filter((r) => r.privacyFlagged).length,
      duplicateFlagged: adminReports.filter(
        (r) => r.duplicateFlag.isDuplicate || r.status === ReportStatus.DUPLICATE
      ).length,
      reviewed: adminReports.filter((r) => r.status !== ReportStatus.PENDING).length,
    }),
    [adminReports]
  );

  const triggerStatusAction = async (status: ReportStatus) => {
    if (!activeReport) return;
    setActionError(null);
    try {
      await updateReportStatus(activeReport.id, status, reviewerNote);
      setReviewerNote('');
      setActionFeedback(`Updated ${activeReport.id} to ${status}.`);
      setTimeout(() => setActionFeedback(null), 3500);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update report.');
    }
  };

  const handleApplySuggestion = async () => {
    if (!activeReport) return;
    setActionError(null);
    try {
      await applyAiCategory(activeReport.id);
      setActionFeedback(`Applied ${activeReport.aiSuggestedCategory} to ${activeReport.id}.`);
      setTimeout(() => setActionFeedback(null), 3500);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to apply AI suggestion.');
    }
  };

  if (isRestoringSession) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-[#5C584F]" role="status">
        <h1 className="sr-only">Admin Portal</h1>
        Checking your session...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-7 sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F2ECE1] text-[#1F4E46]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>

          <h1 className="mt-5 font-serif text-3xl font-bold text-[#1B1A17]">
            Admin Portal
          </h1>
          <p className="mt-1.5 text-sm text-[#5C584F]">
            Restricted access for community moderators. Sign in or create an admin account.
          </p>

          <nav className="mt-5 flex items-center gap-6 border-b border-[#E5DFD3]" aria-label="Sign in or sign up">
            {(
              [
                { id: 'login', label: 'Sign In', to: '/login' },
                { id: 'signup', label: 'Sign Up', to: '/signup' },
              ] as const
            ).map((tab) => (
              <Link
                key={tab.id}
                to={tab.to}
                replace
                onClick={() => {
                  setMode(tab.id);
                  setAuthError('');
                }}
                aria-current={mode === tab.id ? 'page' : undefined}
                className={`relative pb-2.5 text-sm font-semibold ${
                  mode === tab.id ? 'text-[#1B1A17]' : 'text-[#5C584F]'
                }`}
              >
                <span>{tab.label}</span>
                {mode === tab.id && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#1F4E46]" />
                )}
              </Link>
            ))}
          </nav>

          {mode === 'signup' && signupNeedsCode && (
            <div className="mt-5 rounded-xl border border-[#DDD2BE] bg-[#F2ECE1] p-3.5 text-sm text-[#5C584F]">
              <p>
                <strong className="text-[#1B1A17]">Invite required:</strong> Enter the invite
                code you received from an existing moderator.
              </p>
            </div>
          )}

          <form onSubmit={handleAdminAuth} noValidate className="mt-5 space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium text-[#1B1A17]">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@safetrace.org"
                className="mt-1.5 w-full rounded-xl border border-[#D6CEBD] bg-[#FBF9F5] px-4 py-2.5 text-sm text-[#1B1A17] focus:border-[#1F4E46] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-[#1B1A17]">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'Minimum 8 characters' : 'Enter password'}
                className="mt-1.5 w-full rounded-xl border border-[#D6CEBD] bg-[#FBF9F5] px-4 py-2.5 text-sm text-[#1B1A17] focus:border-[#1F4E46] focus:outline-none"
              />
            </div>

            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="admin-confirm-password"
                  className="block text-sm font-medium text-[#1B1A17]"
                >
                  Confirm Password
                </label>
                <input
                  id="admin-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1.5 w-full rounded-xl border border-[#D6CEBD] bg-[#FBF9F5] px-4 py-2.5 text-sm text-[#1B1A17] focus:border-[#1F4E46] focus:outline-none"
                />
              </div>
            )}

            {mode === 'signup' && signupNeedsCode && (
              <div>
                <label htmlFor="admin-invite-code" className="block text-sm font-medium text-[#1B1A17]">
                  Moderator Invite Code
                </label>
                <input
                  id="admin-invite-code"
                  type="password"
                  autoComplete="off"
                  value={adminCode}
                  onChange={(e) => setAdminCode(e.target.value)}
                  placeholder="Provided by an existing moderator"
                  className="mt-1.5 w-full rounded-xl border border-[#D6CEBD] bg-[#FBF9F5] px-4 py-2.5 text-sm text-[#1B1A17] focus:border-[#1F4E46] focus:outline-none"
                />
              </div>
            )}

            {authError && (
              <p role="alert" className="text-xs font-medium text-[#B85D43]">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={isAuthenticating}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1F4E46] px-6 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#163A34] disabled:opacity-60 transition-colors"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>
                {isAuthenticating
                  ? 'Please wait...'
                  : mode === 'signup'
                    ? 'Create Admin Account'
                    : 'Sign In as Admin'}
              </span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-[#E2DACB] pb-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold text-[#1B1A17]">
            Admin Review Panel
          </h1>
          <p className="mt-1 text-xs text-[#5C584F]">
            Signed in as {currentUser.email}
          </p>
        </div>

        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/login', { replace: true });
          }}
          className="inline-flex items-center gap-2 self-start rounded-full border border-[#D6CEBD] bg-[#F2ECE1] px-5 py-2.5 text-xs font-semibold text-[#1B1A17] hover:border-[#1F4E46] transition-colors whitespace-nowrap"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Queue Stats */}
      <section className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Pending Reports', value: queueCounts.pending },
          { label: 'Privacy Flags', value: queueCounts.privacyFlagged },
          { label: 'Duplicate Flags', value: queueCounts.duplicateFlagged },
          { label: 'Reviewed', value: queueCounts.reviewed },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-4 sm:p-5"
          >
            <p className="text-xs text-[#5C584F]">{stat.label}</p>
            <p className="mt-2 font-serif text-2xl font-bold text-[#1B1A17] tabular-nums sm:text-3xl">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      {actionFeedback && (
        <div
          role="status"
          className="mt-5 flex items-center gap-2 rounded-xl border border-[#1F4E46]/40 bg-[#EDF3F1] px-4 py-3 text-sm text-[#1B1A17]"
        >
          <CheckCircle2 className="h-4 w-4 text-[#1F4E46] shrink-0" aria-hidden="true" />
          <span>{actionFeedback}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-[#B85D43]/40 bg-[#FBF4F1] px-4 py-3 text-sm text-[#B85D43]"
        >
          {actionError}
        </div>
      )}

      {/* Filter Tabs + Search */}
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(['All', ...Object.values(ReportStatus)] as StatusTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusTab(tab)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                statusTab === tab
                  ? 'bg-[#1F4E46] text-[#FFFFFF] font-semibold'
                  : 'border border-[#D6CEBD] bg-[#FFFFFF] text-[#5C584F] hover:text-[#1B1A17] hover:bg-[#F2ECE1]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-[#5C584F]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by ID or area..."
            aria-label="Search moderation queue"
            className="w-full rounded-xl border border-[#D6CEBD] bg-[#FFFFFF] py-2 pl-10 pr-4 text-sm text-[#1B1A17] placeholder:text-[#5C584F]/60 focus:border-[#1F4E46] focus:outline-none"
          />
        </div>
      </div>

      {/* Master-Detail Review Workspace */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-4 lg:col-span-5">
          <h2 className="px-2 pb-3 font-serif text-lg font-semibold text-[#1B1A17]">
            Reports ({filteredReports.length})
          </h2>

          {filteredReports.length === 0 ? (
            <p className="px-2 py-8 text-center text-sm text-[#5C584F]">
              No matching reports.
            </p>
          ) : (
            <div className="max-h-[540px] divide-y divide-[#EAE2D3] overflow-y-auto pr-1">
              {filteredReports.map((report) => {
                const isSelected = activeReport?.id === report.id;
                return (
                  <button
                    key={report.id}
                    type="button"
                    onClick={() => setSelectedReportId(report.id)}
                    className={`w-full rounded-xl px-3.5 py-3.5 text-left transition-colors ${
                      isSelected ? 'bg-[#F2ECE1]' : 'hover:bg-[#FBF9F5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#1F4E46] tabular-nums">
                        {report.id}
                      </span>
                      <span
                        className={
                          report.status === ReportStatus.PENDING
                            ? 'text-[#B85D43] font-semibold'
                            : report.status === ReportStatus.APPROVED
                              ? 'text-[#1F4E46] font-semibold'
                              : 'text-[#5C584F]'
                        }
                      >
                        {report.status}
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm font-medium text-[#1B1A17] line-clamp-1">
                      {report.summary}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5C584F]">
                      <span>{report.districtName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{report.observedDate}</span>
                      {report.privacyFlagged && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#B85D43] font-medium">PII Screened</span>
                        </>
                      )}
                      {report.duplicateFlag.isDuplicate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#1F4E46] font-medium">Duplicate</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Detail Review Inspector */}
        <div className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6 lg:col-span-7">
          {!activeReport ? (
            <div className="py-16 text-center text-sm text-[#5C584F]">
              Select a report to review.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5DFD3] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C584F]">
                    <span className="font-mono font-semibold text-[#1F4E46] tabular-nums">
                      {activeReport.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeReport.districtName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{activeReport.observedDate}</span>
                  </div>
                  <h2 className="mt-1.5 font-serif text-2xl font-bold text-[#1B1A17]">
                    {activeReport.category}
                  </h2>
                </div>

                <span className="text-sm font-semibold text-[#1B1A17]">
                  {activeReport.status}
                </span>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#5C584F]">
                  Observation Text
                </h3>
                <p className="mt-2 rounded-xl border border-[#E2DACB] bg-[#FBF9F5] p-4 text-sm leading-relaxed text-[#1B1A17]">
                  {activeReport.redactedDescription}
                </p>
              </div>

              {activeReport.evidence && activeReport.evidence.length > 0 && (
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#5C584F]">
                    <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Evidence Photos ({activeReport.evidence.length})</span>
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-3">
                    {activeReport.evidence.map((ev, idx) => (
                      <a
                        key={ev.id}
                        href={`/api/admin/evidence/${ev.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block overflow-hidden rounded-lg border border-[#E2DACB] hover:border-[#1F4E46]"
                      >
                        <img
                          src={`/api/admin/evidence/${ev.id}`}
                          alt={`Evidence photo ${idx + 1} for report ${activeReport.id}`}
                          loading="lazy"
                          width={112}
                          height={112}
                          className="h-28 w-28 object-cover"
                        />
                      </a>
                    ))}
                  </div>
                  <p className="mt-1.5 text-xs text-[#5C584F]">
                    Location and camera metadata were removed. Check for faces or plates before
                    approving.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#E2DACB] bg-[#F2ECE1]/60 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1B1A17]">
                    <EyeOff
                      className={`h-4 w-4 ${activeReport.privacyFlagged ? 'text-[#B85D43]' : 'text-[#5C584F]'}`}
                      aria-hidden="true"
                    />
                    <span>Privacy Screening</span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#5C584F]">
                    {activeReport.privacyFlagged
                      ? `Redacted: ${activeReport.privacyFlagTypes.join(', ')}`
                      : 'No identifying patterns detected.'}
                  </p>
                </div>

                <div className="rounded-xl border border-[#E2DACB] bg-[#F2ECE1]/60 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1B1A17]">
                    <Copy
                      className={`h-4 w-4 ${activeReport.duplicateFlag.isDuplicate ? 'text-[#1F4E46]' : 'text-[#5C584F]'}`}
                      aria-hidden="true"
                    />
                    <span>Duplicate Check</span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#5C584F]">
                    {activeReport.duplicateFlag.isDuplicate
                      ? `Similar to ${activeReport.duplicateFlag.similarToId}`
                      : 'No nearby duplicates found.'}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#E2DACB] bg-[#F2ECE1]/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#1F4E46]">
                    <Cpu className="h-4 w-4" aria-hidden="true" />
                    <span>
                      AI Suggestion · {activeReport.aiConfidenceLabel}
                    </span>
                  </div>
                  {activeReport.category !== activeReport.aiSuggestedCategory && (
                    <button
                      type="button"
                      onClick={handleApplySuggestion}
                      className="text-xs font-semibold text-[#1F4E46] hover:underline"
                    >
                      Apply Suggestion
                    </button>
                  )}
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#1B1A17]">
                  {activeReport.aiSuggestedCategory}
                </p>
                <p className="mt-1 text-xs text-[#5C584F]">{activeReport.aiRationale}</p>
              </div>

              <div className="border-t border-[#E5DFD3] pt-4">
                <label htmlFor="reviewer-note" className="block text-xs font-medium text-[#5C584F]">
                  Review Note (Optional)
                </label>
                <input
                  id="reviewer-note"
                  type="text"
                  value={reviewerNote}
                  onChange={(e) => setReviewerNote(e.target.value)}
                  placeholder="Optional note..."
                  className="mt-1.5 w-full rounded-xl border border-[#D6CEBD] bg-[#FBF9F5] px-4 py-2.5 text-sm text-[#1B1A17] placeholder:text-[#5C584F]/60 focus:border-[#1F4E46] focus:outline-none"
                />

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => triggerStatusAction(ReportStatus.APPROVED)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1F4E46] px-5 py-2.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#163A34] transition-colors whitespace-nowrap"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Approve</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerStatusAction(ReportStatus.DUPLICATE)}
                    className="inline-flex items-center gap-2 rounded-full border border-[#1F4E46] bg-[#FFFFFF] px-5 py-2.5 text-xs font-semibold text-[#1F4E46] hover:bg-[#F2ECE1] transition-colors whitespace-nowrap"
                  >
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Mark Duplicate</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => triggerStatusAction(ReportStatus.REJECTED)}
                    className="inline-flex items-center gap-2 rounded-full border border-[#D6CEBD] bg-[#F2ECE1] px-5 py-2.5 text-xs font-semibold text-[#5C584F] hover:border-[#B85D43] hover:text-[#B85D43] transition-colors whitespace-nowrap"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    <span>Reject</span>
                  </button>
                </div>

                {activeReport.reviewerNote && (
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-[#5C584F]">
                    <ShieldAlert className="h-3.5 w-3.5 text-[#1F4E46] shrink-0" aria-hidden="true" />
                    <span>{activeReport.reviewerNote}</span>
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Review History Log */}
      <section className="mt-8 rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6">
        <div className="flex items-center gap-2.5">
          <History className="h-5 w-5 text-[#1F4E46]" aria-hidden="true" />
          <h2 className="font-serif text-xl font-semibold text-[#1B1A17]">Review History</h2>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5DFD3] text-xs font-semibold text-[#5C584F]">
                <th className="py-2.5 pr-4">Timestamp</th>
                <th className="py-2.5 px-4">Report ID</th>
                <th className="py-2.5 px-4">Action</th>
                <th className="py-2.5 px-4">Moderator</th>
                <th className="py-2.5 pl-4">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAE2D3] text-xs">
              {reviewHistory.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#FBF9F5]">
                  <td className="py-3 pr-4 font-mono text-[#5C584F] tabular-nums whitespace-nowrap">
                    {entry.timestamp}
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-[#1F4E46] tabular-nums whitespace-nowrap">
                    {entry.reportId}
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#1B1A17] whitespace-nowrap">
                    {entry.action}
                  </td>
                  <td className="py-3 px-4 text-[#5C584F] whitespace-nowrap">{entry.reviewer}</td>
                  <td className="py-3 pl-4 text-[#5C584F]">{entry.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
