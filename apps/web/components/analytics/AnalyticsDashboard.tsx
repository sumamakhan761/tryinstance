"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { motion, MotionConfig } from "framer-motion";
import type {
  TimeRange,
  OverviewMetrics,
  FunnelMetrics,
  EngagementMetrics,
  ConversionMetrics,
  AutomationMetrics,
  SalesChatMetrics,
  FollowUpAnalytics,
  IntentAnalytics,
  OriginAttributionItem,
} from "@/lib/types/analytics";
import { logger } from "@/lib/logger";
import {
  RefreshCw,
  TrendingUp,
  Zap,
  Bot,
  UserCheck,
  Clock,
  MessageSquare,
  ArrowRight,
  Sparkles,
  Layers,
  Activity,
  AlertCircle,
  Kanban,
  Tag,
  FileSpreadsheet,
} from "lucide-react";
import ExportAnalyticsModal from "./ExportAnalyticsModal";

interface PipelineStageMetric {
  id: string;
  name: string;
  count: number;
  percentage: number;
  color: string;
}

interface TagMetric {
  name: string;
  count: number;
  percentage: number;
  isConfigured: boolean;
}

// Dynamically import chart components for optimal bundle performance
const SparklineStats = dynamic(() => import("./SparklineStats"), {
  loading: () => <div className="h-32 bg-slate-100/60 rounded-2xl animate-pulse" />,
  ssr: false,
});

const PremiumBarChart = dynamic(() => import("./PremiumBarChart"), {
  loading: () => <div className="h-64 bg-slate-100/60 rounded-2xl animate-pulse" />,
  ssr: false,
});

const AudienceListsAnalyticsCard = dynamic(() => import("./AudienceListsAnalyticsCard"), {
  loading: () => <div className="h-48 bg-slate-100/60 rounded-2xl animate-pulse" />,
  ssr: false,
});

const HeroEngagementChart = dynamic(() => import("./HeroEngagementChart"), {
  loading: () => <div className="h-64 bg-slate-100/60 rounded-2xl animate-pulse" />,
  ssr: false,
});

const PremiumAreaChart = dynamic(() => import("./PremiumAreaChart"), {
  loading: () => <div className="h-64 bg-slate-100/60 rounded-2xl animate-pulse" />,
  ssr: false,
});

const PremiumLineChart = dynamic(() => import("./PremiumLineChart"), {
  loading: () => <div className="h-64 bg-slate-100/60 rounded-2xl animate-pulse" />,
  ssr: false,
});

const HeroAiPerformanceChart = dynamic(() => import("./HeroAiPerformanceChart"), {
  loading: () => <div className="h-64 bg-slate-100/60 rounded-2xl animate-pulse" />,
  ssr: false,
});


const FollowUpDecayChart = dynamic(() => import("./FollowUpDecayChart"), {
  loading: () => <div className="h-64 bg-slate-100/60 rounded-2xl animate-pulse" />,
  ssr: false,
});

const VipExitIntentRadarChart = dynamic(() => import("./VipExitIntentRadarChart"), {
  loading: () => <div className="h-64 bg-slate-100/60 rounded-2xl animate-pulse" />,
  ssr: false,
});

const OriginAttributionBarChart = dynamic(() => import("./OriginAttributionBarChart"), {
  loading: () => <div className="h-64 bg-slate-100/60 rounded-2xl animate-pulse" />,
  ssr: false,
});

const BioLinksAnalyticsSection = dynamic(() => import("./BioLinksAnalyticsSection"), {
  loading: () => <div className="h-48 bg-slate-100/60 rounded-2xl animate-pulse" />,
  ssr: false,
});

interface AnalyticsDashboardProps {
  companyId: string;
  initialData?: any;
  initialTimeRange?: TimeRange;
}

export default function AnalyticsDashboard({
  companyId,
  initialData,
  initialTimeRange,
}: AnalyticsDashboardProps) {
  const [overview, setOverview] = useState<OverviewMetrics | null>(
    initialData?.overview ?? null
  );
  const [funnel, setFunnel] = useState<FunnelMetrics | null>(
    initialData?.funnel ?? null
  );
  const [engagement, setEngagement] = useState<EngagementMetrics | null>(
    initialData?.engagement ?? null
  );
  const [conversion, setConversion] = useState<ConversionMetrics | null>(
    initialData?.conversion ?? null
  );
  const [automation, setAutomation] = useState<AutomationMetrics | null>(
    initialData?.automation ?? null
  );
  const [salesChat, setSalesChat] = useState<SalesChatMetrics | null>(
    initialData?.salesChat ?? null
  );
  const [pipelineStages, setPipelineStages] = useState<{
    stages: PipelineStageMetric[];
    totalLeads: number;
  } | null>(initialData?.pipelineStages ?? null);
  const [tagDistribution, setTagDistribution] = useState<{
    tags: TagMetric[];
    totalLeads: number;
    totalTaggedProfiles: number;
  } | null>(initialData?.tagDistribution ?? null);
  const [dailyTrends, setDailyTrends] = useState<{
    dates: string[];
    leads: number[];
    qualifiedLeads?: number[];
    aiConversations: number[];
    revenue?: number[];
    deals?: number[];
  } | null>(initialData?.dailyTrends ?? null);

  const [followUps, setFollowUps] = useState<FollowUpAnalytics | null>(
    initialData?.followUps ?? null
  );
  const [intents, setIntents] = useState<IntentAnalytics | null>(
    initialData?.intents ?? null
  );
  const [originAttribution, setOriginAttribution] = useState<OriginAttributionItem[] | null>(
    initialData?.originAttribution ?? null
  );
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const [loading, setLoading] = useState(!initialData);
  const [loadedSections, setLoadedSections] = useState({
    stats: !!initialData,
    charts: !!initialData,
    tables: !!initialData,
  });

  const initialHydrationRef = useRef(true);
  const [timeRange, setTimeRange] = useState<TimeRange>(
    initialTimeRange || {
      start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      end: new Date(),
      period: "month",
    }
  );

  useEffect(() => {
    if (initialHydrationRef.current && initialData) {
      initialHydrationRef.current = false;
      setLoading(false);
      setLoadedSections({ stats: true, charts: true, tables: true });
      return;
    }
    initialHydrationRef.current = false;
    loadAnalyticsProgressively();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeRange]);

  const requestIdRef = useRef(0);
  const loadAnalyticsProgressively = async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setLoadedSections({ stats: false, charts: false, tables: false });

    try {
      const res = await fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timeRange }),
      });

      if (!res.ok) throw new Error("Failed to load analytics");
      const data = await res.json();

      if (reqId !== requestIdRef.current) return;

      setOverview(data.overview ?? null);
      setFunnel(data.funnel ?? null);
      setEngagement(data.engagement ?? null);
      setConversion(data.conversion ?? null);
      setAutomation(data.automation ?? null);
      setSalesChat(data.salesChat ?? null);
      setPipelineStages(data.pipelineStages ?? null);
      setTagDistribution(data.tagDistribution ?? null);
      setDailyTrends({
        dates: data.dailyTrends?.dates ?? [],
        leads: data.dailyTrends?.leads ?? [],
        qualifiedLeads: data.dailyTrends?.qualifiedLeads ?? [],
        aiConversations: data.dailyTrends?.aiConversations ?? [],
        revenue: data.dailyTrends?.revenue ?? [],
        deals: data.dailyTrends?.deals ?? [],
      });
      setFollowUps(data.followUps ?? null);
      setIntents(data.intents ?? null);
      setOriginAttribution(data.originAttribution ?? null);
      setLoadedSections({ stats: true, charts: true, tables: true });
    } catch (error) {
      logger.error("Error loading analytics:", error);
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  };


  const handleTimeRangeChange = (
    period: "day" | "week" | "month" | "quarter" | "year"
  ) => {
    const now = new Date();
    let start: Date;

    switch (period) {
      case "day":
        start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case "week":
        start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "month":
        start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case "quarter":
        start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case "year":
        start = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
    }

    setTimeRange({ start, end: now, period });
  };

  if (loading && !overview) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[420px] gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
        <p className="text-xs font-semibold text-slate-500">
          Loading analytics telemetry...
        </p>
      </div>
    );
  }

  if (!overview) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[380px] p-6 text-center">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-600 mb-3">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">
          Failed to load analytics data
        </h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm">
          Could not retrieve metrics for the selected time range. Please check your connection or try again.
        </p>
        <button
          type="button"
          onClick={() => loadAnalyticsProgressively()}
          className="t-btn-primary mt-4 px-4 py-2 text-xs font-bold cursor-pointer"
        >
          Retry Fetch
        </button>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="space-y-6 px-3 sm:px-6 lg:px-8 py-5 sm:py-7 max-w-[1600px] mx-auto">
      {/* Top Header: Title, Wharf Segmented Range, Sync Action */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200/70">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-[0_1px_2px_rgba(37,99,235,0.3)]">
              <Activity className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Performance Analytics
            </h1>
          </div>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            Real-time pipeline flow, conversion velocity, and AI copilot metrics
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Segmented Range Control with sliding pill */}
          <div className="seg-track relative" role="tablist" aria-label="Analytics time range">
            {(
              [
                { id: "day", label: "24h" },
                { id: "week", label: "7 days" },
                { id: "month", label: "30 days" },
                { id: "quarter", label: "90 days" },
                { id: "year", label: "1 year" },
              ] as const
            ).map((item) => {
              const active = timeRange.period === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleTimeRangeChange(item.id)}
                  className={`relative px-3 py-1.5 text-xs font-semibold rounded-full transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400/50 ${
                    active
                      ? "text-blue-700"
                      : "text-slate-600 hover:text-blue-700/80"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="analytics-range-pill"
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.06),0_2px_8px_-2px_rgba(29,78,216,0.12)] ring-1 ring-blue-700/15"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Refresh Action */}
          <button
            type="button"
            onClick={() => loadAnalyticsProgressively()}
            disabled={loading}
            className="t-btn-outline group inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-blue-700 cursor-pointer disabled:opacity-60 outline-none focus-visible:ring-3 focus-visible:ring-blue-400/50"
            title="Refresh analytics data"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-blue-600 ${
                loading
                  ? "animate-spin"
                  : "transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-180"
              }`}
            />
            <span className="hidden sm:inline">Sync</span>
          </button>

          {/* Export Action */}
          <button
            type="button"
            onClick={() => setIsExportModalOpen(true)}
            disabled={loading || !overview}
            className="t-btn-outline group inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-blue-700 cursor-pointer disabled:opacity-60 outline-none focus-visible:ring-3 focus-visible:ring-blue-400/50"
            title="Export analytics report to Excel / CSV"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600 transition-transform duration-200 group-hover:-translate-y-0.5" />
            <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </div>

      {/* Sparkline Stat Cards */}
      {loadedSections.stats && overview && (
        <SparklineStats
          metrics={[
            {
              label: "Total Leads",
              value: overview.totalLeads,
              change: overview.leadsChange ?? 0,
              unit: "",
              subValue: `${overview.aiFlowLeads ?? 0} AI Flow • ${overview.humanLeads ?? 0} Human`,
              subBadges: [
                { icon: "bot", label: `${overview.aiFlowLeads ?? 0} AI Flow` },
                { icon: "user", label: `${overview.humanLeads ?? 0} Human` },
              ],
              sparklineData: dailyTrends?.leads || [],
            },
            {
              label: "Qualified Leads",
              value: overview.qualifiedLeads,
              change: overview.qualifiedChange ?? 0,
              unit: "",
              subValue: `${overview.qualificationRate ?? 0}% Qualification Yield`,
              subBadges: [
                { icon: "target", label: `${overview.qualificationRate ?? 0}% Yield` },
              ],
              sparklineData: dailyTrends?.qualifiedLeads || (dailyTrends?.leads ? dailyTrends.leads.map(() => 0) : []),
            },
            {
              label: "Revenue",
              value: overview.totalRevenue,
              change: overview.revenueChange ?? 0,
              unit: "$",
              subValue: `Avg Deal: $${(overview.averageDealSize ?? 0).toLocaleString()}`,
              subBadges: [
                { icon: "briefcase", label: `Avg: $${(overview.averageDealSize ?? 0).toLocaleString()}` },
              ],
              sparklineData: dailyTrends?.revenue || [],
            },
            {
              label: "Deals Closed",
              value: overview.dealsClosedCount,
              change: overview.dealsChange ?? 0,
              unit: "",
              subValue: `${overview.aiClosedDealsCount ?? 0} AI Closed • ${overview.humanClosedDealsCount ?? 0} Closer Closed`,
              subBadges: [
                { icon: "bot", label: `${overview.aiClosedDealsCount ?? 0} AI Closed` },
                { icon: "user", label: `${overview.humanClosedDealsCount ?? 0} Closer` },
              ],
              sparklineData: dailyTrends?.deals || [],
            },
          ]}
        />
      )}

      {/* Main Charts Grid */}
      {loadedSections.charts ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {/* Sales Funnel Bar Chart */}
          {funnel ? (
            <PremiumBarChart
              title="Sales Funnel Distribution"
              description="Progression of active prospects through pipeline stages"
              data={Object.entries(funnel.stages).map(([stage, metrics]) => ({
                stage: stage
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (l) => l.toUpperCase()),
                count: metrics.count,
              }))}
              dataKey="count"
              categoryKey="stage"
              color="#2563eb"
            />
          ) : (
            <div className="h-64 bg-slate-100/60 rounded-2xl animate-pulse" />
          )}

          {/* Conversion Rates Area Chart */}
          {conversion ? (
            <PremiumAreaChart data={conversion} />
          ) : (
            <div className="h-64 bg-slate-100/60 rounded-2xl animate-pulse" />
          )}

          {/* Engagement Metrics Donut */}
          {engagement ? (
            <HeroEngagementChart data={engagement} />
          ) : (
            <div className="h-64 bg-slate-100/60 rounded-2xl animate-pulse" />
          )}

          {/* Growth Trends Line Chart */}
          {dailyTrends ? (
            <PremiumLineChart
              data={{
                dates: dailyTrends.dates || [],
                values: dailyTrends.leads || [],
              }}
              metric="leads"
            />
          ) : (
            <div className="h-64 bg-slate-100/60 rounded-2xl animate-pulse" />
          )}

          {/* Automation Performance Card */}
          <div className="t-card relative overflow-hidden p-5 sm:p-6 transition-shadow duration-200 hover:shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_8px_24px_-12px_rgba(0,0,0,0.12)] h-full flex flex-col justify-between">
            <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-blue-50 shadow-[0_0_0_1px_rgba(37,99,235,0.14)] flex items-center justify-center text-blue-600">
                    <Zap className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 tracking-tight">
                    Automation Engine
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Active workflow execution rates and failure monitoring
                </p>
              </div>
            </div>

            <div className="space-y-4 pt-4">
              {/* Three Stat Cards */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="p-3 bg-blue-50/55 shadow-[0_0_0_1px_rgba(37,99,235,0.12)] rounded-xl text-center">
                  <p className="text-xl sm:text-2xl font-extrabold text-blue-700 font-mono tnum">
                    {automation?.totalExecutions ?? 0}
                  </p>
                  <p className="text-[10px] sm:text-xs text-blue-900/60 font-bold uppercase tracking-wider mt-1">
                    Total
                  </p>
                </div>
                <div className="p-3 bg-emerald-50/55 shadow-[0_0_0_1px_rgba(5,150,105,0.14)] rounded-xl text-center">
                  <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 font-mono tnum">
                    {automation?.completedExecutions ?? 0}
                  </p>
                  <p className="text-[10px] sm:text-xs text-emerald-900/60 font-bold uppercase tracking-wider mt-1">
                    Success
                  </p>
                </div>
                <div className="p-3 bg-rose-50/55 shadow-[0_0_0_1px_rgba(225,29,72,0.14)] rounded-xl text-center">
                  <p className="text-xl sm:text-2xl font-extrabold text-rose-700 font-mono tnum">
                    {automation?.failedExecutions ?? 0}
                  </p>
                  <p className="text-[10px] sm:text-xs text-rose-900/60 font-bold uppercase tracking-wider mt-1">
                    Failed
                  </p>
                </div>
              </div>

              {/* Execution Health Ratio Bar */}
              {(() => {
                const total = automation?.totalExecutions ?? 0;
                const okPct = total > 0 ? Math.min(100, ((automation?.completedExecutions ?? 0) / total) * 100) : 0;
                const failPct = total > 0 ? Math.min(100 - okPct, ((automation?.failedExecutions ?? 0) / total) * 100) : 0;
                return (
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-700 ease-out"
                      style={{ width: `${okPct}%` }}
                    />
                    <div
                      className="h-full bg-rose-500 transition-all duration-700 ease-out"
                      style={{ width: `${failPct}%` }}
                    />
                  </div>
                );
              })()}

              {/* Top Performing Automations */}
              <div className="space-y-2 pt-1">
                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Top Performing Automations
                </h4>
                {(automation?.topPerformingAutomations ?? []).slice(0, 3).map(
                  (autoItem, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2.5 bg-slate-50/60 hover:bg-slate-50 shadow-[0_0_0_1px_rgba(0,0,0,0.05)] rounded-xl text-xs transition-colors"
                    >
                      <span className="font-semibold text-slate-800 truncate pr-2">
                        {autoItem.name}
                      </span>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-slate-400 font-mono text-[11px] tnum">
                          {autoItem.executions} runs
                        </span>
                        <span className="font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full shadow-[0_0_0_1px_rgba(5,150,105,0.2)] font-mono text-[11px] tnum">
                          {autoItem.successRate.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>

            <div className="pt-3 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Automatic retries enabled</span>
              <span className="font-semibold text-blue-700 font-mono tnum">
                {automation?.totalExecutions ? `${(((automation.completedExecutions || 0) / automation.totalExecutions) * 100).toFixed(1)}% success` : "Idle"}
              </span>
            </div>
          </div>

          {/* AI Copilot Activity Area Chart */}
          <HeroAiPerformanceChart
            data={{
              dates: dailyTrends?.dates || [],
              values: dailyTrends?.aiConversations || [],
            }}
          />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-64 bg-slate-50 rounded-2xl border border-slate-200/80">
          <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin mb-2" />
          <p className="text-xs text-slate-500 font-medium">
            Generating visual charts...
          </p>
        </div>
      )}

      {/* Detailed Tables & Drop-off Analysis */}
      {loadedSections.tables ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
            {/* Dynamic Pipeline Stages Card */}
            <div className="t-card relative overflow-hidden p-5 sm:p-6 transition-shadow duration-200 hover:shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_8px_24px_-12px_rgba(0,0,0,0.12)]">
              <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                      <Kanban className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 tracking-tight">
                      Pipeline Stage Progression
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Dynamic lead volume across configured company stages (Settings sync)
                  </p>
                </div>
                {pipelineStages && (
                  <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-full tnum font-mono">
                    {pipelineStages.totalLeads} total leads
                  </span>
                )}
              </div>

              <div className="space-y-3 pt-4">
                {pipelineStages?.stages && pipelineStages.stages.length > 0 ? (
                  pipelineStages.stages.map((st, index) => (
                    <div
                      key={st.id || index}
                      className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full ring-2 ring-white shadow-2xs"
                            style={{ backgroundColor: st.color || '#3b82f6' }}
                          />
                          <span className="text-xs sm:text-sm font-bold text-slate-800">
                            {st.name}
                          </span>
                          {st.name.toLowerCase().includes('follow-up') && (
                            <span className="text-[10px] font-semibold text-rose-600 bg-rose-50 px-1.5 py-0.2 rounded-md border border-rose-200/60">
                              Locked
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-extrabold text-slate-900 tnum font-mono">
                            {st.count.toLocaleString()}
                          </span>
                          <span className="text-xs font-semibold text-slate-500 tnum min-w-[42px] text-right font-mono">
                            {st.percentage}%
                          </span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-200/70 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700 ease-out"
                          style={{
                            width: `${Math.min(100, Math.max(0, st.percentage))}%`,
                            backgroundColor: st.color || '#3b82f6',
                          }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-xs text-slate-400">
                    No pipeline stage metrics recorded yet.
                  </div>
                )}
              </div>
            </div>

            {/* Dynamic Company Tag Intelligence Card */}
            <div className="t-card relative overflow-hidden p-5 sm:p-6 transition-shadow duration-200 hover:shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_8px_24px_-12px_rgba(0,0,0,0.12)]">
              <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                      <Tag className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 tracking-tight">
                      Lead Tag Distribution
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Audience segments by company tags defined in Workspace Settings
                  </p>
                </div>
                {tagDistribution && (
                  <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-full tnum font-mono">
                    {tagDistribution.totalTaggedProfiles} tagged leads
                  </span>
                )}
              </div>

              <div className="space-y-2.5 pt-4">
                {tagDistribution?.tags && tagDistribution.tags.length > 0 ? (
                  tagDistribution.tags.map((tagItem, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200/60 truncate">
                          #{tagItem.name}
                        </span>
                        {tagItem.isConfigured && (
                          <span className="text-[10px] font-medium text-slate-400 hidden sm:inline">
                            Company Tag
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="w-20 sm:w-28 bg-slate-200/70 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-full transition-all duration-700"
                            style={{ width: `${Math.min(100, Math.max(0, tagItem.percentage))}%` }}
                          />
                        </div>
                        <span className="text-xs sm:text-sm font-extrabold text-slate-900 tnum min-w-[28px] text-right font-mono">
                          {tagItem.count}
                        </span>
                        <span className="text-xs text-slate-400 tnum min-w-[36px] text-right font-mono">
                          {tagItem.percentage}%
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                    No company tags recorded yet.
                    <p className="text-[11px] text-slate-300 mt-1">
                      Configure tags in Settings and attach them to leads in the CRM drawer.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Funnel Drop-off Analysis (clean hairline-ring rows, no heavy left border) */}
            <div className="t-card relative overflow-hidden p-5 sm:p-6 transition-shadow duration-200 hover:shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_8px_24px_-12px_rgba(0,0,0,0.12)]">
              <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-50 shadow-[0_0_0_1px_rgba(37,99,235,0.14)] flex items-center justify-center text-blue-600">
                      <Layers className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 tracking-tight">
                      Funnel Drop-off Points
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Bottleneck detection between customer journey stages
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 pt-4">
                {(funnel?.dropOffPoints ?? []).map((dropOff, index) => {
                  const rate = dropOff.dropOffRate;
                  const isSevere = rate >= 50;
                  const isModerate = rate >= 20 && rate < 50;
                  const isGrowth = rate < 0;
                  const barPct = Math.min(100, Math.max(4, Math.abs(rate)));

                  const tone = isSevere
                    ? {
                        dot: "bg-rose-500",
                        bar: "bg-rose-500",
                        badge: "bg-rose-50 text-rose-700 shadow-[0_0_0_1px_rgba(225,29,72,0.2)]",
                        rowHover: "hover:bg-rose-50/30",
                      }
                    : isModerate
                      ? {
                          dot: "bg-amber-500",
                          bar: "bg-amber-500",
                          badge: "bg-amber-50 text-amber-700 shadow-[0_0_0_1px_rgba(217,119,6,0.22)]",
                          rowHover: "hover:bg-amber-50/30",
                        }
                      : isGrowth
                        ? {
                            dot: "bg-emerald-500",
                            bar: "bg-emerald-500",
                            badge: "bg-emerald-50 text-emerald-700 shadow-[0_0_0_1px_rgba(5,150,105,0.22)]",
                            rowHover: "hover:bg-emerald-50/30",
                          }
                        : {
                            dot: "bg-blue-500",
                            bar: "bg-blue-500",
                            badge: "bg-blue-50 text-blue-700 shadow-[0_0_0_1px_rgba(37,99,235,0.2)]",
                            rowHover: "hover:bg-slate-50/80",
                          };

                  return (
                    <div
                      key={index}
                      className={`rounded-xl bg-slate-50/45 p-3.5 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] transition-colors duration-150 ${tone.rowHover}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`h-2 w-2 rounded-full shrink-0 ${tone.dot}`} />
                            <span className="px-2 py-0.5 text-xs font-semibold rounded-md bg-white text-slate-800 shadow-[0_0_0_1px_rgba(0,0,0,0.07)]">
                              {dropOff.fromStage}
                            </span>
                            <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="px-2 py-0.5 text-xs font-semibold rounded-md bg-blue-50/70 text-blue-700 shadow-[0_0_0_1px_rgba(37,99,235,0.16)]">
                              {dropOff.toStage}
                            </span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <div className="h-1.5 w-24 sm:w-32 rounded-full bg-slate-200/70 overflow-hidden shrink-0">
                              <div
                                className={`h-full rounded-full transition-all duration-700 ease-out ${tone.bar}`}
                                style={{ width: `${barPct}%` }}
                              />
                            </div>
                            <p className="text-[11px] font-medium text-slate-500 tnum truncate">
                              {dropOff.count > 0
                                ? `${dropOff.count.toLocaleString()} prospects dropped`
                                : dropOff.count < 0
                                  ? `${Math.abs(dropOff.count).toLocaleString()} prospects gained`
                                  : "Stable transition"}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`inline-flex shrink-0 px-2.5 py-1 text-[11px] font-bold rounded-full font-mono tnum ${tone.badge}`}
                        >
                          {isGrowth
                            ? `+${Math.abs(rate)}%`
                            : `-${rate}%`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* AI SLA & Performance KPIs */}
            <div className="t-card relative overflow-hidden p-5 sm:p-6 transition-shadow duration-200 hover:shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_8px_24px_-12px_rgba(0,0,0,0.12)]">
              <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900 tracking-tight">
                      AI Response Performance
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Speed to lead and automation handover metrics
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-4">
                <div className="flex items-center justify-between p-3 rounded-xl bg-blue-50/50 border border-blue-100 hover:bg-blue-50 transition-colors">
                  <div className="flex items-center gap-2.5">
                    <Bot className="w-4 h-4 text-blue-600" />
                    <span className="text-xs sm:text-sm font-semibold text-slate-700">
                      AI First-Touch Response
                    </span>
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-blue-700 bg-white px-2.5 py-1 rounded-lg border border-blue-200 font-mono shadow-2xs">
                    {engagement?.aiResponseRate ?? 0}%
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-amber-50/50 border border-amber-100 hover:bg-amber-50 transition-colors">
                  <div className="flex items-center gap-2.5">
                    <UserCheck className="w-4 h-4 text-amber-600" />
                    <span className="text-xs sm:text-sm font-semibold text-slate-700">
                      Human Escalation Rate
                    </span>
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-amber-700 bg-white px-2.5 py-1 rounded-lg border border-amber-200 font-mono shadow-2xs">
                    {engagement?.humanTakeoverRate ?? 0}%
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-50/50 border border-indigo-100 hover:bg-indigo-50 transition-colors">
                  <div className="flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-indigo-600" />
                    <span className="text-xs sm:text-sm font-semibold text-slate-700">
                      Average Speed to Lead
                    </span>
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-indigo-700 bg-white px-2.5 py-1 rounded-lg border border-indigo-200 font-mono shadow-2xs">
                    {engagement?.averageResponseTime ?? 0}m
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50/50 border border-emerald-100 hover:bg-emerald-50 transition-colors">
                  <div className="flex items-center gap-2.5">
                    <MessageSquare className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs sm:text-sm font-semibold text-slate-700">
                      Live Active Conversations
                    </span>
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-emerald-700 bg-white px-2.5 py-1 rounded-lg border border-emerald-200 font-mono shadow-2xs">
                    {engagement?.activeConversations ?? 0}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* AI Chat Agent & Agent Flow Visual Telemetry Deck (Chart.js) */}
          <div className="pt-2">
            <FollowUpDecayChart followUps={followUps} />
          </div>

          {/* Audience Lists & Campaign Growth Engine */}
          <div className="pt-2">
            <AudienceListsAnalyticsCard />
          </div>

          {/* Instagram Bio Link Traffic & Conversion Engine */}
          <div className="pt-2">
            <BioLinksAnalyticsSection />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 pt-2">
            <VipExitIntentRadarChart intents={intents} />
            <OriginAttributionBarChart originAttribution={originAttribution} />
          </div>

          {/* Per-Rep Sales Chat Performance (Role-Scoped: Full team for OWNER/ADMIN, personal scorecard for MAINTAINER) */}
          {salesChat?.repPerformance && salesChat.repPerformance.length > 0 && (
            <div className="t-card relative overflow-hidden p-5 sm:p-6">
              <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900 tracking-tight">
                    Team Performance (Sales Chat)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Assigned leads, closed deals, revenue, and average human reply speed per rep
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                  {salesChat.repPerformance.length} {salesChat.repPerformance.length === 1 ? 'Rep' : 'Reps'}
                </span>
              </div>

              <div className="overflow-x-auto pt-4">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase text-[10.5px] tracking-wider">
                      <th className="py-2 pr-3 font-semibold">Teammate</th>
                      <th className="py-2 px-3 font-semibold text-right">Open</th>
                      <th className="py-2 px-3 font-semibold text-right">Archived</th>
                      <th className="py-2 px-3 font-semibold text-right">Deals Won</th>
                      <th className="py-2 px-3 font-semibold text-right">Revenue</th>
                      <th className="py-2 pl-3 font-semibold text-right">Avg Reply</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(() => {
                      const maxRev = Math.max(1, ...salesChat.repPerformance.map((r) => r.totalRevenue));
                      return salesChat.repPerformance.map((rep) => {
                        const revPct = Math.round((rep.totalRevenue / maxRev) * 100);
                        return (
                          <tr key={rep.userId} className="hover:bg-slate-50/70">
                            <td className="py-2.5 pr-3">
                              <div className="font-semibold text-slate-900">{rep.name}</div>
                              <div className="text-[10px] uppercase text-slate-400">{rep.role}</div>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-800">
                              {rep.openAssignedCount}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono text-slate-500">
                              {rep.archivedAssignedCount}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-semibold text-emerald-700">
                              {rep.dealsClosedCount}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <div className="font-mono font-bold text-slate-900">
                                ${rep.totalRevenue.toLocaleString()}
                              </div>
                              <div className="w-20 ml-auto mt-1 h-1 rounded-full bg-slate-100 overflow-hidden">
                                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${revPct}%` }} />
                              </div>
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono text-slate-600">
                              {rep.averageResponseTimeMinutes > 0 ? `${rep.averageResponseTimeMinutes}m` : '-'}
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* Export Report Modal */}
      <ExportAnalyticsModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        timeRange={timeRange}
        overview={overview}
        funnel={funnel}
        engagement={engagement}
        conversion={conversion}
        automation={automation}
        salesChat={salesChat}
        pipelineStages={pipelineStages}
        tagDistribution={tagDistribution}
        dailyTrends={dailyTrends}
        followUps={followUps}
        intents={intents}
        originAttribution={originAttribution}
      />
    </div>
    </MotionConfig>
  );
}
