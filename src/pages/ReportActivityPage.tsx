import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  EyeOff,
  MapPin,
  ShieldAlert,
  UploadCloud,
  X,
} from 'lucide-react';
import { DEMO_DISTRICTS } from '../data/demoData';
import { useSafeTrace } from '../context/SafeTraceContext';
import { CommunityReport, DistrictId, ReportCategory } from '../types/safetrace';
import { screenAndRedactText } from '../utils/privacyScreening';
import {
  MAX_EVIDENCE_PHOTOS,
  type PreparedEvidence,
  prepareEvidencePhoto,
} from '../utils/evidenceImage';

export function ReportActivityPage() {
  const { submitReport, currentUser } = useSafeTrace();

  const today = new Date().toISOString().split('T')[0];

  const [category, setCategory] = useState<ReportCategory | ''>('');
  const [districtId, setDistrictId] = useState<DistrictId | ''>('');
  const [observedDate, setObservedDate] = useState<string>(today);
  const [description, setDescription] = useState<string>('');
  const [privacyConsent, setPrivacyConsent] = useState<boolean>(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submittedReport, setSubmittedReport] = useState<CommunityReport | null>(null);

  const [evidence, setEvidence] = useState<PreparedEvidence[]>([]);
  const [evidenceError, setEvidenceError] = useState('');
  const [isProcessingEvidence, setIsProcessingEvidence] = useState(false);

  const liveScreening = useMemo(() => screenAndRedactText(description), [description]);

  const clearEvidence = () => {
    evidence.forEach((e) => URL.revokeObjectURL(e.previewUrl));
    setEvidence([]);
    setEvidenceError('');
  };

  const handleEvidenceSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setEvidenceError('');

    const remaining = MAX_EVIDENCE_PHOTOS - evidence.length;
    if (files.length > remaining) {
      setEvidenceError(`You can attach up to ${MAX_EVIDENCE_PHOTOS} photos.`);
    }

    setIsProcessingEvidence(true);
    const prepared: PreparedEvidence[] = [];
    for (const file of files.slice(0, Math.max(remaining, 0))) {
      try {
        prepared.push(await prepareEvidencePhoto(file));
      } catch (err) {
        setEvidenceError(err instanceof Error ? err.message : 'Could not process photo.');
      }
    }
    setEvidence((prev) => [...prev, ...prepared]);
    setIsProcessingEvidence(false);
  };

  const removeEvidence = (id: string) => {
    setEvidence((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const validate = () => {
    const nextErrors: Record<string, string> = {};
    if (!category) nextErrors.category = 'Select a category.';
    if (!districtId) nextErrors.districtId = 'Select a general area.';
    if (!observedDate) {
      nextErrors.observedDate = 'Select an approximate date.';
    } else if (observedDate > today) {
      nextErrors.observedDate = 'Date cannot be in the future.';
    }
    if (description.trim().length < 20) {
      nextErrors.description = 'Enter at least 20 characters.';
    }
    if (!privacyConsent) {
      nextErrors.privacyConsent = 'Confirm no identifying details are included.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const created = await submitReport({
        category: category as ReportCategory,
        districtId: districtId as DistrictId,
        observedDate,
        description,
        evidence: evidence.map((ev) => ({ dataBase64: ev.dataBase64 })),
      });
      clearEvidence();
      setSubmittedReport(created);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setCategory('');
    setDistrictId('');
    setObservedDate(today);
    setDescription('');
    setPrivacyConsent(false);
    setErrors({});
    setSubmitError('');
    clearEvidence();
    setSubmittedReport(null);
  };

  if (submittedReport) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-8 sm:p-10">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F2ECE1] text-[#1F4E46]">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>

          <h1 className="mt-6 font-serif text-3xl font-bold text-[#1B1A17]">
            Report Submitted
          </h1>
          <p className="mt-2 text-sm text-[#5C584F] sm:text-base">
            Your anonymous report has been saved for moderator review.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl border border-[#E2DACB] bg-[#F2ECE1]/70 p-5 sm:grid-cols-2">
            <div>
              <p className="text-xs text-[#5C584F]">Reference ID</p>
              <p className="mt-1 font-mono text-lg font-semibold text-[#1F4E46] tabular-nums">
                {submittedReport.id}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5C584F]">Status</p>
              <p className="mt-1 text-sm font-medium text-[#1B1A17]">
                {submittedReport.status}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5C584F]">Area</p>
              <p className="mt-1 text-sm text-[#1B1A17]">{submittedReport.districtName}</p>
            </div>
            <div>
              <p className="text-xs text-[#5C584F]">AI Suggestion</p>
              <p className="mt-1 text-sm font-medium text-[#1F4E46]">
                {submittedReport.aiSuggestedCategory}
              </p>
            </div>
            {(submittedReport.evidence?.length ?? 0) > 0 && (
              <div>
                <p className="text-xs text-[#5C584F]">Evidence</p>
                <p className="mt-1 text-sm text-[#1B1A17]">
                  {submittedReport.evidence!.length} photo(s), encrypted, metadata removed
                </p>
              </div>
            )}
          </div>

          {submittedReport.privacyFlagged && (
            <div className="mt-5 rounded-xl border border-[#B85D43]/40 bg-[#FBF4F1] p-4 text-sm">
              <p className="font-semibold text-[#B85D43]">
                Privacy Redaction Applied ({submittedReport.privacyFlagTypes.join(', ')})
              </p>
              <p className="mt-2 rounded-lg border border-[#E2DACB] bg-[#FFFFFF] p-3 font-mono text-xs text-[#1B1A17]">
                {submittedReport.redactedDescription}
              </p>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/analytics"
              className="inline-flex items-center gap-2 rounded-full bg-[#1F4E46] px-6 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#163A34] transition-colors whitespace-nowrap"
            >
              <span>View Analytics</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            {currentUser?.role === 'admin' && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 rounded-full border border-[#D6CEBD] bg-[#F2ECE1] px-6 py-3 text-sm font-semibold text-[#1B1A17] hover:border-[#1F4E46] transition-colors whitespace-nowrap"
              >
                <span>Review in Admin</span>
              </Link>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="text-sm font-medium text-[#5C584F] hover:text-[#1B1A17] px-2 py-2"
            >
              Submit Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-xl">
        <h1 className="font-serif text-3xl font-bold text-[#1B1A17] text-balance sm:text-4xl">
          Anonymous Activity Report
        </h1>
        <p className="mt-2 text-base text-[#5C584F]">
          No login required. Reports remain anonymous until reviewed.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-8"
        >
          <div className="mb-6 rounded-xl border border-[#DDD2BE] bg-[#F2ECE1] p-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#B85D43]" aria-hidden="true" />
              <p className="text-sm leading-relaxed text-[#1B1A17]">
                <strong>Privacy Rule:</strong> Never submit names, faces, phone numbers, private
                addresses or identifying information.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label htmlFor="report-category" className="block text-sm font-medium text-[#1B1A17]">
                Report Category <span className="text-[#B85D43]">*</span>
              </label>
              <select
                id="report-category"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value as ReportCategory);
                  if (errors.category) setErrors((prev) => ({ ...prev, category: '' }));
                }}
                className="mt-2 w-full rounded-xl border border-[#D6CEBD] bg-[#FBF9F5] px-4 py-3 text-sm text-[#1B1A17] focus:border-[#1F4E46] focus:outline-none"
              >
                <option value="">Select category...</option>
                {Object.values(ReportCategory).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1.5 text-xs text-[#B85D43] font-medium">{errors.category}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="report-district" className="block text-sm font-medium text-[#1B1A17]">
                  General Neighborhood <span className="text-[#B85D43]">*</span>
                </label>
                <div className="relative mt-2">
                  <MapPin
                    className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#5C584F]"
                    aria-hidden="true"
                  />
                  <select
                    id="report-district"
                    value={districtId}
                    onChange={(e) => {
                      setDistrictId(e.target.value as DistrictId);
                      if (errors.districtId) setErrors((prev) => ({ ...prev, districtId: '' }));
                    }}
                    className="w-full rounded-xl border border-[#D6CEBD] bg-[#FBF9F5] py-3 pl-10 pr-4 text-sm text-[#1B1A17] focus:border-[#1F4E46] focus:outline-none"
                  >
                    <option value="">Select area...</option>
                    {DEMO_DISTRICTS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                {errors.districtId && (
                  <p className="mt-1.5 text-xs text-[#B85D43] font-medium">{errors.districtId}</p>
                )}
              </div>

              <div>
                <label htmlFor="report-date" className="block text-sm font-medium text-[#1B1A17]">
                  Approximate Date <span className="text-[#B85D43]">*</span>
                </label>
                <div className="relative mt-2">
                  <Calendar
                    className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#5C584F]"
                    aria-hidden="true"
                  />
                  <input
                    id="report-date"
                    type="date"
                    max={today}
                    value={observedDate}
                    onChange={(e) => {
                      setObservedDate(e.target.value);
                      if (errors.observedDate) setErrors((prev) => ({ ...prev, observedDate: '' }));
                    }}
                    className="w-full rounded-xl border border-[#D6CEBD] bg-[#FBF9F5] py-3 pl-10 pr-4 text-sm text-[#1B1A17] tabular-nums focus:border-[#1F4E46] focus:outline-none"
                  />
                </div>
                {errors.observedDate && (
                  <p className="mt-1.5 text-xs text-[#B85D43] font-medium">{errors.observedDate}</p>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="report-description"
                  className="block text-sm font-medium text-[#1B1A17]"
                >
                  Description <span className="text-[#B85D43]">*</span>
                </label>
                <span className="text-xs text-[#5C584F] tabular-nums">
                  {description.trim().length} / 20 min
                </span>
              </div>
              <textarea
                id="report-description"
                rows={4}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (errors.description) setErrors((prev) => ({ ...prev, description: '' }));
                }}
                placeholder="Describe the general public observation without naming individuals..."
                className="mt-2 w-full rounded-xl border border-[#D6CEBD] bg-[#FBF9F5] p-4 text-sm leading-relaxed text-[#1B1A17] placeholder:text-[#5C584F]/60 focus:border-[#1F4E46] focus:outline-none"
              />
              {errors.description && (
                <p className="mt-1.5 text-xs text-[#B85D43] font-medium">{errors.description}</p>
              )}

              {liveScreening.hasFlags && (
                <div className="mt-3 rounded-xl border border-[#B85D43]/40 bg-[#FBF4F1] p-3 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[#B85D43]">
                    <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Auto-redacting: {liveScreening.detectedTypes.join(', ')}</span>
                  </div>
                  <p className="mt-1.5 rounded border border-[#E2DACB] bg-[#FFFFFF] p-2 font-mono text-[#1B1A17]">
                    {liveScreening.redactedText}
                  </p>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <span className="block text-sm font-medium text-[#1B1A17]">
                  Evidence Photos <span className="font-normal text-[#5C584F]">(optional)</span>
                </span>
                <span className="text-xs text-[#5C584F] tabular-nums">
                  {evidence.length} / {MAX_EVIDENCE_PHOTOS}
                </span>
              </div>

              {evidence.length < MAX_EVIDENCE_PHOTOS && (
                <label
                  htmlFor="report-evidence"
                  className={`mt-2 flex items-center justify-center gap-3 rounded-xl border border-dashed border-[#D6CEBD] bg-[#F2ECE1]/60 px-4 py-4 text-center transition-colors ${
                    isProcessingEvidence
                      ? 'cursor-wait opacity-70'
                      : 'cursor-pointer hover:border-[#1F4E46] hover:bg-[#F2ECE1]'
                  }`}
                >
                  <UploadCloud className="h-5 w-5 text-[#1F4E46]" aria-hidden="true" />
                  <span className="text-xs font-medium text-[#1B1A17]">
                    {isProcessingEvidence
                      ? 'Removing location data...'
                      : 'Add photos of the place or items, not people'}
                  </span>
                  <input
                    id="report-evidence"
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={isProcessingEvidence}
                    onChange={handleEvidenceSelect}
                    className="sr-only"
                  />
                </label>
              )}

              <p className="mt-1.5 text-xs text-[#5C584F]">
                GPS location and camera details are removed on your device before upload. Do not
                include faces, license plates, or house numbers.
              </p>

              {evidenceError && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-[#B85D43]">
                  {evidenceError}
                </p>
              )}

              {evidence.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-3">
                  {evidence.map((ev, idx) => (
                    <li key={ev.id} className="relative">
                      <img
                        src={ev.previewUrl}
                        alt={`Evidence photo ${idx + 1} preview`}
                        width={88}
                        height={88}
                        className="h-22 w-22 rounded-lg border border-[#E2DACB] object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeEvidence(ev.id)}
                        aria-label={`Remove evidence photo ${idx + 1}`}
                        className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-[#D6CEBD] bg-[#FFFFFF] text-[#5C584F] hover:text-[#B85D43]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-[#E2DACB] bg-[#F2ECE1]/60 p-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={privacyConsent}
                  onChange={(e) => {
                    setPrivacyConsent(e.target.checked);
                    if (errors.privacyConsent) {
                      setErrors((prev) => ({ ...prev, privacyConsent: '' }));
                    }
                  }}
                  className="mt-1 h-4 w-4 rounded border-[#D6CEBD] bg-[#FFFFFF] text-[#1F4E46] focus:ring-[#1F4E46]"
                />
                <span className="text-sm text-[#5C584F]">
                  I confirm this report contains <strong className="text-[#1B1A17]">no identifying details</strong>.
                </span>
              </label>
              {errors.privacyConsent && (
                <p className="mt-2 text-xs text-[#B85D43] font-medium">{errors.privacyConsent}</p>
              )}
            </div>

            {submitError && (
              <p role="alert" className="text-xs font-medium text-[#B85D43]">
                {submitError}
              </p>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={isSubmitting || isProcessingEvidence}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1F4E46] px-7 py-3.5 text-sm font-semibold text-[#FFFFFF] transition-all duration-150 hover:bg-[#163A34] disabled:opacity-60 whitespace-nowrap"
              >
                <span>{isSubmitting ? 'Submitting...' : 'Submit Anonymously'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </form>

        <aside className="space-y-5 lg:col-span-4">
          <div className="rounded-2xl border border-[#DDD2BE] bg-[#F2ECE1] p-6">
            <div className="flex items-center gap-2 text-[#B85D43]">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <h2 className="font-serif text-lg font-semibold text-[#1B1A17]">
                Urgent Help
              </h2>
            </div>
            <p className="mt-2 text-sm text-[#5C584F]">
              For emergencies, contact local emergency services directly.
            </p>
            <Link
              to="/recovery"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F4E46] hover:underline"
            >
              <span>Recovery Resources</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
