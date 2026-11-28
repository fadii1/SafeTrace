import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Heart,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { AreaActivityMap } from '../components/AreaActivityMap';
import { HeroBackdrop } from '../components/HeroBackdrop';
import { useSafeTrace } from '../context/SafeTraceContext';

const FEATURE_CARDS = [
  {
    title: 'Anonymous Reporting',
    description: 'Report safely without revealing your identity.',
    icon: ShieldCheck,
    to: '/report',
  },
  {
    title: 'AI-Powered Insights',
    description: 'View area trends and detect patterns.',
    icon: BarChart3,
    to: '/analytics',
  },
  {
    title: 'Recovery Support',
    description: 'Find help for addiction and mental health.',
    icon: Heart,
    to: '/recovery',
  },
  {
    title: 'Stronger Community',
    description: 'Together we can build a safer society.',
    icon: Users,
    to: '/about',
  },
];

export function HomePage() {
  const { overviewStats, monthlyTrendData } = useSafeTrace();

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="flex flex-col justify-center lg:col-span-6 lg:py-6">
          <h1 className="font-serif text-4xl font-bold leading-[1.08] tracking-tight text-[#1B1A17] text-balance sm:text-5xl xl:text-[3.6rem]">
            Together for a{' '}
            <span className="text-[#1F4E46]">Drug-Free Community.</span>
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-[#5C584F] sm:text-lg">
            Report suspicious drug activities, access support, and help build a safer,
            healthier society.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Link
              to="/report"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1F4E46] px-7 py-3.5 text-sm font-semibold text-[#FFFFFF] shadow-sm transition-all duration-150 hover:bg-[#163A34] hover:-translate-y-0.5 whitespace-nowrap shrink-0"
            >
              <span>Report Activity</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              to="/about"
              className="inline-flex items-center justify-center rounded-full border border-[#D6CEBD] bg-[#F2ECE1] px-7 py-3.5 text-sm font-semibold text-[#1B1A17] transition-colors duration-150 hover:border-[#1F4E46] hover:bg-[#E8DFD0] whitespace-nowrap shrink-0"
            >
              Learn More
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <HeroBackdrop />
        </div>
      </section>

      {/* Four Feature Cards */}
      <section className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Core Platform Capabilities">
        {FEATURE_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              to={card.to}
              className="group flex items-start gap-4 rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-5 transition-all duration-150 hover:border-[#1F4E46]/60 hover:-translate-y-0.5"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F2ECE1] text-[#1F4E46] transition-transform duration-150 group-hover:scale-105 group-hover:bg-[#1F4E46] group-hover:text-[#FFFFFF]">
                <Icon className="h-5 w-5 stroke-[2]" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-serif text-lg font-semibold text-[#1B1A17] group-hover:text-[#1F4E46] transition-colors">
                  {card.title}
                </h2>
                <p className="mt-1 text-sm leading-snug text-[#5C584F]">
                  {card.description}
                </p>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Community Overview, Aggregated Activity Map, and Recovery Support Promo */}
      <section className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12" aria-label="Community Overview and Support">
        {/* Community Overview + Monthly Trend Chart */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#1B1A17]">
                  Community Overview
                </h2>
                <div className="mt-1.5 h-0.5 w-8 rounded-full bg-[#1F4E46]" aria-hidden="true" />
              </div>
              <Link
                to="/analytics"
                className="text-xs font-semibold text-[#1F4E46] hover:underline whitespace-nowrap shrink-0"
              >
                Dashboard
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-3 divide-x divide-[#E5DFD3] text-center">
              <div className="px-2">
                <p className="font-serif text-2xl font-bold text-[#1B1A17] tabular-nums sm:text-3xl">
                  {overviewStats.totalReports.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-[#5C584F]">Total Reports</p>
              </div>
              <div className="px-2">
                <p className="font-serif text-2xl font-bold text-[#1B1A17] tabular-nums sm:text-3xl">
                  {overviewStats.analyzedCount.toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-[#5C584F]">Analyzed</p>
              </div>
              <div className="px-2">
                <p className="font-serif text-2xl font-bold text-[#1B1A17] tabular-nums sm:text-3xl">
                  {overviewStats.processedRate}%
                </p>
                <p className="mt-1 text-xs text-[#5C584F]">Processed</p>
              </div>
            </div>
          </div>

          <div className="mt-6 h-36 w-full" aria-label="Six-month reporting trend chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrendData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="homeTrendFillLight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1F4E46" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#1F4E46" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#5C584F', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2DACB',
                    borderRadius: '10px',
                    color: '#1B1A17',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="reports"
                  name="Reports"
                  stroke="#1F4E46"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#homeTrendFillLight)"
                  dot={{ r: 3.5, fill: '#1F4E46', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#FFFFFF', stroke: '#1F4E46', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Aggregated Community Activity Map */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6 lg:col-span-4">
          <div className="mb-2">
            <h2 className="font-serif text-xl font-semibold text-[#1B1A17]">
              Hotspot Areas
            </h2>
            <div className="mt-1.5 h-0.5 w-8 rounded-full bg-[#1F4E46]" aria-hidden="true" />
          </div>

          <AreaActivityMap compact />
        </div>

        {/* Recovery Support Promotional Card */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#DDD2BE] bg-[#EDE5D5] p-6 text-[#1B1A17] lg:col-span-4">
          <svg
            viewBox="0 0 180 180"
            className="pointer-events-none absolute -bottom-3 -right-3 h-44 w-44 opacity-20"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M95 170 C95 110 115 65 155 25"
              stroke="#1F4E46"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path d="M108 130 C75 115 65 85 88 72 C108 82 115 108 108 130 Z" fill="#1F4E46" />
            <path d="M122 92 C148 92 168 72 158 50 C138 52 122 72 122 92 Z" fill="#1F4E46" />
            <path d="M124 148 C154 148 172 128 164 106 C142 108 126 128 124 148 Z" fill="#1F4E46" />
            <path d="M98 86 C72 72 64 44 84 32 C102 42 108 68 98 86 Z" fill="#1F4E46" />
          </svg>

          <div className="relative z-10 max-w-xs">
            <h2 className="font-serif text-3xl font-bold tracking-tight text-[#1B1A17]">
              Need Help?
            </h2>
            <p className="mt-2.5 text-sm font-medium leading-relaxed text-[#4E4A41] sm:text-base">
              Access rehabilitation resources, counselling, and support services.
            </p>
          </div>

          <div className="relative z-10 mt-8">
            <Link
              to="/recovery"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1F4E46] px-6 py-3 text-sm font-semibold text-[#FFFFFF] transition-all duration-150 hover:bg-[#163A34] hover:-translate-y-0.5 whitespace-nowrap shrink-0"
            >
              <span>Find Support</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
