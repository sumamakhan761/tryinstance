"use client";

import React, { useMemo, useState } from "react";
import { ResponsiveContainer, PieChart, Pie, Tooltip, Cell } from "recharts";
import { MessageSquare, Zap, Bot, UserCheck } from "lucide-react";
import { EngagementMetrics } from "@/lib/types/analytics";
import { TactileSelect } from "@/components/ui/TactileSelect";

const PERIOD_OPTIONS = [
  { key: "per-week", label: "Per Week" },
  { key: "per-month", label: "Per Month" },
] as const;

interface HeroEngagementChartProps {
  data: EngagementMetrics | null | undefined;
}

export default function HeroEngagementChart({ data }: HeroEngagementChartProps) {
  const [period, setPeriod] = useState<"per-week" | "per-month">("per-month");

  const chartData = useMemo(() => {
    const aiRate = data?.aiResponseRate || 0;
    const humanRate = data?.humanTakeoverRate || 0;
    const unhandled = Math.max(0, 100 - (aiRate + humanRate));
    return [
      { name: "AI Handled", value: aiRate, color: "#2563eb", icon: Bot },
      { name: "Human Handled", value: humanRate, color: "#f59e0b", icon: UserCheck },
      { name: "Unassigned", value: unhandled, color: "#e2e8f0", icon: MessageSquare },
    ];
  }, [data]);

  const activeConversations = data?.activeConversations || 0;

  return (
    <div className="t-card relative overflow-hidden p-5 sm:p-6 transition-shadow duration-200 hover:shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_8px_24px_-12px_rgba(0,0,0,0.12)] h-full flex flex-col justify-between">
      {/* Head */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Engagement Breakdown
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            AI automated resolution vs human takeover
          </p>
        </div>

        {/* Period Selector */}
        <TactileSelect
          value={period}
          align="right"
          options={PERIOD_OPTIONS.map((opt) => ({
            value: opt.key,
            label: opt.label,
          }))}
          onChange={(val) => setPeriod(val)}
        />
      </div>

      {/* Body: Donut + Legends */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center py-4 flex-1">
        {/* Donut Chart */}
        <div className="relative w-full h-[180px] sm:h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const d = payload[0].payload;
                    return (
                      <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs shadow-xl border border-slate-200/80 text-slate-900">
                        <div
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: d.color }}
                        />
                        <span className="font-medium text-slate-600">{d.name}:</span>
                        <span className="font-bold font-mono text-slate-900">
                          {Number(d.value).toFixed(1)}%
                        </span>
                      </div>
                    );
                  }
                  return null;
                }}
                cursor={false}
              />
              <Pie
                animationDuration={900}
                animationEasing="ease-out"
                data={chartData}
                dataKey="value"
                innerRadius="68%"
                outerRadius="92%"
                nameKey="name"
                paddingAngle={3}
                strokeWidth={0}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>

          {/* Center Stat */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
              {activeConversations}
            </p>
            <p className="text-[10px] sm:text-xs text-blue-600 font-bold uppercase tracking-wider">
              Active Chats
            </p>
          </div>
        </div>

        {/* Legend rows */}
        <div className="flex flex-col justify-center space-y-3">
          {chartData.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={index}
                className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 hover:border-slate-200 bg-slate-50/50 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-xs font-semibold text-slate-700">
                    {item.name}
                  </span>
                </div>
                <span className="text-xs font-bold text-slate-900 font-mono">
                  {item.value.toFixed(1)}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Foot */}
      <div className="pt-3.5 mt-2 border-t border-slate-100 flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 text-slate-500">
          <Zap className="w-3.5 h-3.5 text-amber-500" />
          <span className="font-medium">Avg Resolution Time</span>
        </div>
        <span className="font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100 font-mono">
          {data?.averageResponseTime ?? 0} min
        </span>
      </div>
    </div>
  );
}
