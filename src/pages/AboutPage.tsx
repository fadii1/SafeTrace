import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  EyeOff,
  Heart,
  Scale,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';

const PILLARS = [
  {
    number: '01',
    title: 'Safe Reporting',
    icon: ShieldCheck,
    description:
      'Submit public-space observations without exposing names, phone numbers, or private addresses.',
  },
  {
    number: '02',
    title: 'AI Insights',
    icon: BarChart3,
    description:
      'Automated PII screening assists moderators with categorization and duplicate detection.',
  },
  {
    number: '03',
    title: 'Recovery Support',
    icon: Heart,
    description:
      'Connect residents and families with rehabilitation directories, counselling, and guidance.',
  },
];

const RESPONSIBLE_AI_PRINCIPLES = [
  {
    icon: EyeOff,
    title: 'Automated PII Redaction',
    detail: 'Phone numbers, emails, handles, and addresses are redacted before AI processing.',
  },
  {
    icon: Scale,
    title: 'No Guilt or Diagnosis',
    detail: 'AI never declares anyone guilty or diagnoses addiction—suggestions assist moderators only.',
  },
  {
    icon: UserCheck,
    title: 'Human Verification',
    detail: 'All reports remain unverified until reviewed by trained community moderators.',
  },
  {
    icon: CheckCircle2,
    title: 'Aggregated Data Only',
    detail: 'Public dashboards display district-level trends without personal identities or photos.',
  },
];

export function AboutPage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
      <section className="max-w-2xl">
        <h1 className="font-serif text-3xl font-bold text-[#1B1A17] text-balance sm:text-5xl">
          Our Mission
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#5C584F] sm:text-lg">
          SafeTrace empowers communities to prevent substance-related harm through
          privacy-first reporting, aggregated insights, and compassionate recovery support.
        </p>
      </section>

      {/* Problem vs Solution */}
      <section className="mt-9 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-[#E2DACB] bg-[#F2ECE1] p-7">
          <p className="text-xs font-semibold text-[#B85D43]">The Community Problem</p>
          <h2 className="mt-2 font-serif text-2xl font-semibold text-[#1B1A17]">
            Fragmented Reporting &amp; Stigma
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#5C584F]">
            Residents often hesitate to flag neighborhood safety concerns, while families seeking
            recovery resources face scattered information and stigma.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-7">
          <p className="text-xs font-semibold text-[#1F4E46]">Our Solution</p>
          <h2 className="mt-2 font-serif text-2xl font-semibold text-[#1B1A17]">
            Aggregated Prevention &amp; Care
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-[#5C584F]">
            SafeTrace strips identifying details, surfaces neighborhood patterns for outreach
            teams, and pairs trend visibility with recovery pathways.
          </p>
        </div>
      </section>

      {/* Three Core Pillars */}
      <section className="mt-10">
        <h2 className="font-serif text-2xl font-bold text-[#1B1A17] sm:text-3xl">
          Core Pillars
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.number}
                className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-semibold text-[#1F4E46]">
                    {pillar.number}.
                  </span>
                  <Icon className="h-5 w-5 text-[#1F4E46]" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-serif text-xl font-semibold text-[#1B1A17]">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5C584F]">
                  {pillar.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Privacy & Responsible AI Principles */}
      <section className="mt-10 rounded-2xl border border-[#DDD2BE] bg-[#F2ECE1] p-7 sm:p-9">
        <h2 className="font-serif text-2xl font-bold text-[#1B1A17] sm:text-3xl">
          Privacy &amp; Responsible AI
        </h2>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          {RESPONSIBLE_AI_PRINCIPLES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D6CEBD] bg-[#FFFFFF] text-[#1F4E46]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#1B1A17]">{item.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#5C584F]">{item.detail}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 border-t border-[#DED5C3] pt-6 flex flex-wrap gap-3">
          <Link
            to="/report"
            className="inline-flex items-center gap-2 rounded-full bg-[#1F4E46] px-5 py-2.5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#163A34] transition-colors whitespace-nowrap"
          >
            <span>Report Activity</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/recovery"
            className="inline-flex items-center gap-2 rounded-full border border-[#D6CEBD] bg-[#FFFFFF] px-5 py-2.5 text-sm font-semibold text-[#1B1A17] hover:border-[#1F4E46] transition-colors whitespace-nowrap"
          >
            <span>Recovery Support</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
