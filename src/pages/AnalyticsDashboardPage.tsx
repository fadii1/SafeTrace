import { useMemo, useState } from 'react';
import {
  Activity,
  Clock,
  Copy,
  FileText,
  Filter,
  RotateCcw,
  Search,
} from 'lucide-react';
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AreaActivityMap } from '../components/AreaActivityMap';
import { DEMO_DISTRICTS } from '../data/demoData';
import { useSafeTrace } from '../context/SafeTraceContext';
import { DistrictId, ReportCategory, ReportStatus } from '../types/safetrace';

const PIE_COLORS = ['#1F4E46', '#B85D43', '#8C7A62', '#4F7B72', '#C7B89E'];

type DateRangeOption = 'all' | '30d' | '90d';

export function AnalyticsDashboardPage() {
  const { reports, overviewStats, monthlyTrendData, districtAggregates } = useSafeTrace();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ReportCategory | 'all'>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictId | 'all'>('all');
  const [dateRange, setDateRange] = useState<DateRangeOption>('all');

  const filteredReports = useMemo(() => {
    const referenceNow = new Date('2026-11-28T00:00:00Z').getTime();

    return reports.filter((report) => {
      if (selectedCategory !== 'all' && report.category !== selectedCategory) return false;
      if (selectedDistrict !== 'all' && report.districtId !== selectedDistrict) return false;

      if (dateRange !== 'all') {
        const reportTime = new Date(report.observedDate).getTime();
        const daysAgo = (referenceNow - reportTime) / (1000 * 60 * 60 * 24);
        if (dateRange === '30d' && daysAgo > 30) return false;
        if (dateRange === '90d' && daysAgo > 90) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${report.id} ${report.summary} ${report.districtName} ${report.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [reports, selectedCategory, selectedDistrict, dateRange, searchQuery]);

  const categoryChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.values(ReportCategory).forEach((cat) => {
      counts[cat] = 0;
    });

    filteredReports.forEach((r) => {
      counts[r.category] = (counts[r.category] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .filter((item) => item.value > 0);
  }, [filteredReports]);

  const filteredStats = useMemo(() => {
    const isUnfiltered =
      selectedCategory === 'all' &&
      selectedDistrict === 'all' &&
      dateRange === 'all' &&
      !searchQuery.trim();

    if (isUnfiltered) {
      return {
        total: overviewStats.totalReports,
        pending: overviewStats.pendingCount,
        aiCategorized: overviewStats.aiCategorizedCount,
        duplicates: overviewStats.duplicateCount,
      };
    }

    return {
      total: filteredReports.length,
      pending: filteredReports.filter((r) => r.status === ReportStatus.PENDING).length,
      aiCategorized: filteredReports.filter((r) => r.status !== ReportStatus.REJECTED).length,
      duplicates: filteredReports.filter(
        (r) => r.status === ReportStatus.DUPLICATE || r.duplicateFlag.isDuplicate
      ).length,
    };
  }, [filteredReports, overviewStats, selectedCategory, selectedDistrict, dateRange, searchQuery]);

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    selectedDistrict !== 'all' ||
    dateRange !== 'all' ||
    searchQuery.trim() !== '';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedDistrict('all');
    setDateRange('all');
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-[#1B1A17] text-balance sm:text-4xl">
          AI Analytics Dashboard
        </h1>
        <p className="mt-1.5 text-sm text-[#5C584F] sm:text-base">
          Aggregated neighborhood trends.
        </p>
      </div>

      {/* Filters Toolbar */}
      <section
        className="mt-6 rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-4 sm:p-5"
        aria-label="Analytics Filters"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search
              className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#5C584F]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, area, or summary..."
              aria-label="Search report summaries"
              className="w-full rounded-xl border border-[#D6CEBD] bg-[#FBF9F5] py-2.5 pl-10 pr-4 text-sm text-[#1B1A17] placeholder:text-[#5C584F]/60 focus:border-[#1F4E46] focus:outline-none"
            />
          </div>

          <div className="relative lg:col-span-3">
            <Filter
              className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[#5C584F]"
              aria-hidden="true"
            />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as ReportCategory | 'all')}
              aria-label="Filter by category"
              className="w-full rounded-xl border border-[#D6CEBD] bg-[#FBF9F5] py-2.5 pl-10 pr-4 text-sm text-[#1B1A17] focus:border-[#1F4E46] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {Object.values(ReportCategory).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value as DistrictId | 'all')}
              aria-label="Filter by neighborhood area"
              className="w-full rounded-xl border border-[#D6CEBD] bg-[#FBF9F5] px-3.5 py-2.5 text-sm text-[#1B1A17] focus:border-[#1F4E46] focus:outline-none"
            >
              <option value="all">All Areas</option>
              {DEMO_DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[#E2DACB] bg-[#F2ECE1] p-1 lg:col-span-3">
            {[
              { id: 'all', label: 'All Time' },
              { id: '90d', label: '90 Days' },
              { id: '30d', label: '30 Days' },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setDateRange(option.id as DateRangeOption)}
                className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  dateRange === option.id
                    ? 'bg-[#1F4E46] text-[#FFFFFF] font-semibold'
                    : 'text-[#5C584F] hover:text-[#1B1A17]'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {hasActiveFilters && (
          <div className="mt-3 flex items-center justify-between border-t border-[#E5DFD3] pt-3 text-xs">
            <p className="text-[#5C584F] tabular-nums">
              <strong className="text-[#1B1A17]">{filteredReports.length}</strong> matching records
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 font-semibold text-[#1F4E46] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        )}
      </section>

      {/* 4 KPI Metric Cards */}
      <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Key Metrics">
        {[
          {
            label: 'Total Reports',
            value: filteredStats.total.toLocaleString(),
            icon: FileText,
          },
          {
            label: 'Pending Reports',
            value: filteredStats.pending.toLocaleString(),
            icon: Clock,
          },
          {
            label: 'AI Categorized',
            value: filteredStats.aiCategorized.toLocaleString(),
            icon: Activity,
          },
          {
            label: 'Duplicate Reports',
            value: filteredStats.duplicates.toLocaleString(),
            icon: Copy,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-5"
            >
              <div className="flex items-center justify-between text-xs text-[#5C584F]">
                <span>{kpi.label}</span>
                <Icon className="h-4 w-4 text-[#1F4E46]" aria-hidden="true" />
              </div>
              <p className="mt-2.5 font-serif text-3xl font-bold text-[#1B1A17] tabular-nums">
                {kpi.value}
              </p>
            </div>
          );
        })}
      </section>

      {/* Charts Row */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-xl font-semibold text-[#1B1A17]">
              Monthly Activity
            </h2>
            <span className="text-xs text-[#5C584F]">Jun – Nov 2026</span>
          </div>

          <div className="mt-5 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrendData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD3" vertical={false} />
                <XAxis
                  dataKey="month"
                  stroke="#5C584F"
                  fontSize={12}
                  tickLine={false}
                  axisLine={{ stroke: '#E2DACB' }}
                />
                <YAxis
                  stroke="#5C584F"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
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
                <Legend wrapperStyle={{ fontSize: '12px', color: '#5C584F' }} />
                <Line
                  type="monotone"
                  dataKey="reports"
                  name="Total Reports"
                  stroke="#1F4E46"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#1F4E46' }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="analyzed"
                  name="AI Categorized"
                  stroke="#8C7A62"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3.5, fill: '#8C7A62' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6 lg:col-span-5">
          <h2 className="font-serif text-xl font-semibold text-[#1B1A17]">
            Report Categories
          </h2>

          <div className="mt-4 h-72 w-full">
            {categoryChartData.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-sm text-[#5C584F]">
                <p>No matching records.</p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-3 text-xs font-semibold text-[#1F4E46] hover:underline"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="46%"
                    innerRadius={54}
                    outerRadius={86}
                    paddingAngle={3}
                  >
                    {categoryChartData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2DACB',
                      borderRadius: '10px',
                      color: '#1B1A17',
                      fontSize: '12px',
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '11px', color: '#5C584F' }}
                    layout="horizontal"
                    verticalAlign="bottom"
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      {/* Aggregated Area-Level Map & District Summary */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-serif text-xl font-semibold text-[#1B1A17]">
              Aggregated Area Map
            </h2>
            {selectedDistrict !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedDistrict('all')}
                className="text-xs font-semibold text-[#1F4E46] hover:underline"
              >
                Show All
              </button>
            )}
          </div>
          <AreaActivityMap
            selectedDistrictId={selectedDistrict}
            onSelectDistrict={setSelectedDistrict}
          />
        </div>

        <div className="rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6 lg:col-span-6">
          <h2 className="font-serif text-xl font-semibold text-[#1B1A17]">
            District Breakdown
          </h2>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5DFD3] text-xs font-semibold text-[#5C584F]">
                  <th className="py-2.5 pr-3">Area</th>
                  <th className="py-2.5 px-3">Top Focus</th>
                  <th className="py-2.5 px-3">Level</th>
                  <th className="py-2.5 pl-3 text-right">Reports</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE2D3]">
                {districtAggregates.map((d) => {
                  const isActive = selectedDistrict === d.id;
                  return (
                    <tr
                      key={d.id}
                      onClick={() => setSelectedDistrict(isActive ? 'all' : d.id)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-[#F2ECE1]' : 'hover:bg-[#FBF9F5]'
                      }`}
                    >
                      <td className="py-3 pr-3">
                        <p className="font-medium text-[#1B1A17]">{d.name}</p>
                        <p className="text-xs text-[#5C584F]">{d.zoneCode}</p>
                      </td>
                      <td className="py-3 px-3 text-xs text-[#5C584F]">{d.topCategory}</td>
                      <td className="py-3 px-3 text-xs font-semibold">
                        <span
                          className={
                            d.intensity === 'High'
                              ? 'text-[#B85D43]'
                              : d.intensity === 'Medium'
                                ? 'text-[#1F4E46]'
                                : 'text-[#5C584F]'
                          }
                        >
                          {d.intensity}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right font-mono text-sm text-[#1B1A17] tabular-nums">
                        {d.count}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Recent Redacted Report Summaries */}
      <section className="mt-6 rounded-2xl border border-[#E2DACB] bg-[#FFFFFF] p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-xl font-semibold text-[#1B1A17]">
            Recent Report Summaries
          </h2>
          <span className="text-xs text-[#5C584F] tabular-nums">
            {filteredReports.length} records
          </span>
        </div>

        {filteredReports.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#5C584F]">
            No reports match the current filters.
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[#EAE2D3]">
            {filteredReports.map((report) => (
              <article
                key={report.id}
                className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C584F]">
                    <span className="font-mono font-semibold text-[#1F4E46] tabular-nums">
                      {report.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{report.districtName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{report.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{report.observedDate}</span>
                  </div>
                  <p className="mt-1 text-sm text-[#1B1A17]">{report.summary}</p>
                </div>

                <div className="flex items-center gap-3 text-xs shrink-0">
                  <span
                    className={
                      report.status === ReportStatus.APPROVED
                        ? 'text-[#1F4E46] font-semibold'
                        : report.status === ReportStatus.PENDING
                          ? 'text-[#B85D43] font-semibold'
                          : 'text-[#5C584F]'
                    }
                  >
                    {report.status}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
