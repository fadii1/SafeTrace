import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  HeartHandshake,
  MapPin,
  Search,
  Send,
  Shield,
  Users,
  X,
} from 'lucide-react';
import {
  DEMO_DISTRICTS,
  DEMO_PREVENTION_ARTICLES,
  DEMO_RECOVERY_RESOURCES,
} from '../data/demoData';
import { useSafeTrace } from '../context/SafeTraceContext';
import { PreventionArticle } from '../types/safetrace';

type ResourceFilter =
  | 'All'
  | 'Rehabilitation Center'
  | 'Counselling Service'
  | 'Peer Support Group'
  | 'Family Guidance';

export function RecoverySupportPage() {
  const { submitSupportInquiry } = useSafeTrace();

  const [resourceFilter, setResourceFilter] = useState<ResourceFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeArticle, setActiveArticle] = useState<PreventionArticle | null>(null);

  const [supportTopic, setSupportTopic] = useState('Individual Recovery Guidance');
  const [districtName, setDistrictName] = useState(DEMO_DISTRICTS[0].name);
  const [preferredChannel, setPreferredChannel] = useState('Confidential Community Desk Callback');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [submittedConfirmationId, setSubmittedConfirmationId] = useState<string | null>(null);

  const filteredResources = useMemo(() => {
    return DEMO_RECOVERY_RESOURCES.filter((res) => {
      if (resourceFilter !== 'All' && res.type !== resourceFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const text = `${res.name} ${res.districtName} ${res.summary} ${res.services.join(' ')}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [resourceFilter, searchQuery]);

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (notes.trim().length < 15) {
      setFormError('Enter at least 15 characters (no names required).');
      return;
    }
    setFormError('');
    setIsSending(true);
    try {
      const created = await submitSupportInquiry({
        supportTopic,
        districtName,
        preferredChannel,
        notes,
      });
      setSubmittedConfirmationId(created.id);
      setNotes('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit support request.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-xl">
          <h1 className="font-serif text-3xl font-bold text-[#1B1A17] text-balance sm:text-4xl">
            Recovery Support
          </h1>
          <p className="mt-1.5 text-base text-[#5C584F]">
            Counselling resources, family guidance, and prevention articles.
          </p>
        </div>

        <span className="text-xs text-[#5C584F] shrink-0">
          Demo directory
        </span>
      </div>

      {/* 3 Pillars of Care */}
      <section className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3" aria-label="Support Foundations">
        <div className="rounded-2xl border border-[#E2DACB] bg-[#F2ECE1] p-6">
          <HeartHandshake className="h-6 w-6 text-[#1F4E46]" aria-hidden="true" />
          <h2 className="mt-3 font-serif text-xl font-semibold text-[#1B1A17]">
            Addiction Awareness
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#5C584F]">
            Recognizing substance dependency as a health condition encourages early support without stigma.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6">
          <Shield className="h-6 w-6 text-[#1F4E46]" aria-hidden="true" />
          <h2 className="mt-3 font-serif text-xl font-semibold text-[#1B1A17]">
            Counselling Information
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#5C584F]">
            Outpatient counselling and peer mentorship offer structured recovery routines.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2DACB] bg-[#F2ECE1] p-6">
          <Users className="h-6 w-6 text-[#1F4E46]" aria-hidden="true" />
          <h2 className="mt-3 font-serif text-xl font-semibold text-[#1B1A17]">
            Family Guidance
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#5C584F]">
            Supportive conversation tools, healthy boundaries, and caregiver circles.
          </p>
        </div>
      </section>

      {/* Rehabilitation Resource Directory */}
      <section className="mt-10" aria-label="Rehabilitation Resource Directory">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <h2 className="font-serif text-2xl font-bold text-[#1B1A17]">
            Resource Directory
          </h2>

          <div className="relative w-full md:w-72">
            <Search
              className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#5C584F]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search district or service..."
              aria-label="Search recovery resources"
              className="w-full rounded-xl border border-[#D6CEBD] bg-[#FFFFFF] py-2.5 pl-10 pr-4 text-sm text-[#1B1A17] placeholder:text-[#5C584F]/60 focus:border-[#1F4E46] focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              'All',
              'Rehabilitation Center',
              'Counselling Service',
              'Peer Support Group',
              'Family Guidance',
            ] as ResourceFilter[]
          ).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setResourceFilter(tab)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                resourceFilter === tab
                  ? 'bg-[#1F4E46] text-[#FFFFFF] font-semibold'
                  : 'border border-[#D6CEBD] bg-[#FFFFFF] text-[#5C584F] hover:text-[#1B1A17] hover:bg-[#F2ECE1]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {filteredResources.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-10 text-center text-sm text-[#5C584F]">
            No resources match your search.
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredResources.map((res) => (
              <article
                key={res.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6 transition-colors hover:border-[#1F4E46]/60"
              >
                <div>
                  <p className="text-xs font-semibold text-[#1F4E46]">
                    {res.type}
                  </p>
                  <h3 className="mt-2 font-serif text-xl font-semibold text-[#1B1A17]">
                    {res.name}
                  </h3>
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-[#5C584F]">
                    <MapPin className="h-3.5 w-3.5 text-[#1F4E46] shrink-0" aria-hidden="true" />
                    <span>{res.districtName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{res.schedule}</span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#5C584F]">{res.summary}</p>
                </div>

                <div className="mt-4 border-t border-[#EAE2D3] pt-3.5 text-xs font-medium text-[#1B1A17]">
                  {res.services.join(' · ')}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Prevention Articles & Support Request Split */}
      <section className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-[#1F4E46]" aria-hidden="true" />
            <h2 className="font-serif text-2xl font-bold text-[#1B1A17]">
              Prevention Articles
            </h2>
          </div>

          <div className="mt-5 space-y-4">
            {DEMO_PREVENTION_ARTICLES.map((article) => (
              <article
                key={article.id}
                className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-5 transition-colors hover:border-[#1F4E46]/60"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C584F]">
                  <span className="text-[#1F4E46] font-semibold">{article.topic}</span>
                  <span aria-hidden="true">·</span>
                  <span>{article.readTime}</span>
                </div>
                <h3 className="mt-1.5 font-serif text-xl font-semibold text-[#1B1A17]">
                  {article.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#5C584F]">{article.excerpt}</p>
                <button
                  type="button"
                  onClick={() => setActiveArticle(article)}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F4E46] hover:underline"
                >
                  <span>Read Article</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[#DDD2BE] bg-[#F2ECE1] p-6 sm:p-7">
            <h2 className="font-serif text-2xl font-bold text-[#1B1A17]">
              Request Support
            </h2>
            <p className="mt-1.5 text-sm text-[#5C584F]">
              No names required.
            </p>

            {submittedConfirmationId ? (
              <div className="mt-6 rounded-xl border border-[#E2DACB] bg-[#FFFFFF] p-5">
                <div className="flex items-center gap-2.5 text-[#1F4E46]">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  <h3 className="font-serif text-lg font-semibold text-[#1B1A17]">
                    Request Submitted
                  </h3>
                </div>
                <p className="mt-2 text-sm text-[#5C584F]">
                  Reference ID:{' '}
                  <span className="font-mono font-semibold text-[#1F4E46] tabular-nums">
                    {submittedConfirmationId}
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedConfirmationId(null)}
                  className="mt-4 text-xs font-semibold text-[#1F4E46] hover:underline"
                >
                  Submit Another
                </button>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="support-topic" className="block text-sm font-medium text-[#1B1A17]">
                    Support Area
                  </label>
                  <select
                    id="support-topic"
                    value={supportTopic}
                    onChange={(e) => setSupportTopic(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#D6CEBD] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#1B1A17] focus:border-[#1F4E46] focus:outline-none"
                  >
                    <option>Individual Recovery Guidance</option>
                    <option>Family &amp; Caregiver Support</option>
                    <option>Youth Prevention Resources</option>
                    <option>Peer Support Group Schedule</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="support-district" className="block text-sm font-medium text-[#1B1A17]">
                    District
                  </label>
                  <select
                    id="support-district"
                    value={districtName}
                    onChange={(e) => setDistrictName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#D6CEBD] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#1B1A17] focus:border-[#1F4E46] focus:outline-none"
                  >
                    {DEMO_DISTRICTS.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="support-channel" className="block text-sm font-medium text-[#1B1A17]">
                    Resource Format
                  </label>
                  <select
                    id="support-channel"
                    value={preferredChannel}
                    onChange={(e) => setPreferredChannel(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#D6CEBD] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#1B1A17] focus:border-[#1F4E46] focus:outline-none"
                  >
                    <option>Confidential Community Desk Callback</option>
                    <option>In-Person Walk-In Orientation</option>
                    <option>Evening Peer Group Information</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="support-notes" className="block text-sm font-medium text-[#1B1A17]">
                    Notes
                  </label>
                  <textarea
                    id="support-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => {
                      setNotes(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder="Type of support needed (no personal names)..."
                    className="mt-1.5 w-full rounded-xl border border-[#D6CEBD] bg-[#FFFFFF] p-3.5 text-sm text-[#1B1A17] placeholder:text-[#5C584F]/60 focus:border-[#1F4E46] focus:outline-none"
                  />
                  {formError && <p className="mt-1.5 text-xs font-medium text-[#B85D43]">{formError}</p>}
                </div>

                <button
                  type="submit"
                  disabled={isSending}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1F4E46] px-6 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#163A34] disabled:opacity-60 transition-colors"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>{isSending ? 'Submitting...' : 'Submit Support Request'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {activeArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1A17]/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="article-modal-title"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6 sm:p-8 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#1F4E46]">
                  {activeArticle.topic} <span aria-hidden="true">·</span> {activeArticle.readTime}
                </p>
                <h3
                  id="article-modal-title"
                  className="mt-2 font-serif text-2xl font-bold text-[#1B1A17]"
                >
                  {activeArticle.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                className="rounded-lg border border-[#E2DACB] bg-[#F2ECE1] p-2 text-[#5C584F] hover:text-[#1B1A17]"
                aria-label="Close article"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#5C584F] sm:text-base">
              {activeArticle.body.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-8 flex justify-end border-t border-[#E5DFD3] pt-4">
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                className="rounded-full bg-[#1F4E46] px-6 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#163A34] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
