import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  EyeOff,
  FileText,
  Heart,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { HeroBackdrop } from '../components/HeroBackdrop';

const STEPS = [
  {
    icon: FileText,
    title: 'Describe what you saw',
    text: 'Pick a category, a general area and a date. No account, name or phone number needed.',
  },
  {
    icon: EyeOff,
    title: 'Personal details are removed',
    text: 'Phone numbers, names and addresses are hidden automatically. Photo location data is deleted.',
  },
  {
    icon: UserCheck,
    title: 'A moderator reviews it',
    text: 'Trained moderators check every report. Only area-level trends are ever made public.',
  },
];

const PROMISES = [
  { icon: Lock, text: 'No login, email or IP address stored with your report' },
  { icon: ShieldCheck, text: 'Reports and photos are encrypted' },
  { icon: EyeOff, text: 'Individuals are never named or shown publicly' },
];

export function HomePage() {
  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
      {/* Hero */}
      <section className="grid grid-cols-1 items-center gap-10 py-12 lg:grid-cols-2 lg:py-16">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-[#1F4E46]">
            Alert · Support · Prevent
          </p>
          <h1 className="mt-3 text-4xl font-bold leading-tight tracking-tight text-[#1B1A17] text-balance sm:text-5xl">
            Report drug activity in your area.{' '}
            <span className="text-[#1F4E46]">Safely and anonymously.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#5C584F]">
            SafeTrace helps you share what you've noticed without revealing who you are, and
            connects people who are struggling with recovery support.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/report"
              className="inline-flex items-center gap-2 rounded-full bg-[#1F4E46] px-7 py-3.5 text-base font-semibold text-[#FFFFFF] shadow-sm transition-colors hover:bg-[#163A34]"
            >
              <span>Report Anonymously</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/recovery"
              className="inline-flex items-center gap-2 rounded-full border border-[#D6CEBD] bg-[#FFFFFF] px-7 py-3.5 text-base font-semibold text-[#1B1A17] transition-colors hover:border-[#1F4E46]"
            >
              <Heart className="h-4 w-4 text-[#1F4E46]" aria-hidden="true" />
              <span>I Need Help</span>
            </Link>
          </div>

          <p className="mt-4 text-sm text-[#5C584F]">Takes about 2 minutes. No sign-up.</p>
        </div>

        <div className="hidden lg:block">
          <HeroBackdrop />
        </div>
      </section>

      {/* How it works */}
      <section aria-labelledby="how-heading" className="border-t border-[#E2DACB] py-14">
        <h2 id="how-heading" className="text-2xl font-bold text-[#1B1A17] sm:text-3xl">
          How it works
        </h2>
        <ol className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <li key={step.title} className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F2ECE1] text-[#1F4E46]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-[#5C584F]">Step {i + 1}</span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#1B1A17]">{step.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-[#5C584F]">{step.text}</p>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Privacy promise + next steps */}
      <section className="grid grid-cols-1 gap-5 pb-16 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-7">
          <h2 className="text-xl font-bold text-[#1B1A17]">Your privacy comes first</h2>
          <ul className="mt-5 space-y-3.5">
            {PROMISES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-base text-[#1B1A17]">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#1F4E46]" aria-hidden="true" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm leading-relaxed text-[#5C584F]">
            Reports are observations, not accusations. SafeTrace never decides guilt.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5">
          <Link
            to="/recovery"
            className="group flex items-start gap-4 rounded-2xl border border-[#DDD2BE] bg-[#EDE5D5] p-6 transition-colors hover:border-[#1F4E46]"
          >
            <Heart className="mt-1 h-6 w-6 shrink-0 text-[#1F4E46]" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold text-[#1B1A17]">Looking for help?</h2>
              <p className="mt-1.5 text-base text-[#4E4A41]">
                Counselling, rehabilitation and family support. Ask confidentially.
              </p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-base font-semibold text-[#1F4E46] group-hover:underline">
                Find support <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </Link>

          <Link
            to="/analytics"
            className="group flex items-start gap-4 rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6 transition-colors hover:border-[#1F4E46]"
          >
            <BarChart3 className="mt-1 h-6 w-6 shrink-0 text-[#1F4E46]" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold text-[#1B1A17]">See community trends</h2>
              <p className="mt-1.5 text-base text-[#5C584F]">
                Area-level patterns that help plan outreach, lighting and youth programs.
              </p>
              <span className="mt-3 inline-flex items-center gap-1.5 text-base font-semibold text-[#1F4E46] group-hover:underline">
                View trends <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </Link>
        </div>
      </section>
    </div>
  );
}
