"use client";

import React, { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { Bot, Sparkles, TrendingUp } from "lucide-react";

interface HeroAiPerformanceChartProps {
  data?: {
    dates?: string[];
    values?: number[];
  };
}

export default function HeroAiPerformanceChart({ data }: HeroAiPerformanceChartProps) {
  const chartData = useMemo(() => {
    return (data?.dates || []).map((date, i) => ({
      date,
      value: data?.values?.[i] || 0,
    }));
  }, [data]);

  const totalAiMessages = (data?.values || []).reduce((a, b) => a + b, 0);

  return (
    <div className="t-card relative overflow-hidden p-5 sm:p-6 transition-shadow duration-200 hover:shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_8px_24px_-12px_rgba(0,0,0,0.12)] h-full flex flex-col justify-between">
      {/* Head */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
              <Bot className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              AI Copilot Activity
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Automated conversation turns and intelligent responses
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
            {totalAiMessages.toLocaleString()}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <Sparkles className="w-3 h-3 text-blue-600" />
            <span>Messages</span>
          </span>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="w-full h-[220px] sm:h-[240px] pt-4">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="brandBlueAiGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563eb" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#2563eb" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              stroke="#f1f5f9"
              strokeDasharray="4 4"
            />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              minTickGap={25}
              dy={8}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="rounded-xl bg-white text-slate-900 p-3 shadow-xl border border-slate-200/80">
                      <p className="text-[11px] font-medium text-slate-500 mb-1">
                        {label}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-600" />
                        <span className="text-base font-bold font-mono text-slate-900">
                          {Number(payload[0].value).toLocaleString()}
                        </span>
                        <span className="text-xs text-slate-500">responses</span>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
              cursor={{ stroke: "#2563eb", strokeWidth: 1.5, strokeDasharray: "3 3" }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#2563eb"
              strokeWidth={2.5}
              fill="url(#brandBlueAiGradient)"
              activeDot={{
                r: 5,
                fill: "#ffffff",
                stroke: "#2563eb",
                strokeWidth: 3,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Foot */}
      <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
          <span>Real-time response telemetry</span>
        </div>
        <span className="font-semibold text-slate-700 font-mono">
          {totalAiMessages > 0 ? "Active Telemetry" : "Ready"}
        </span>
      </div>
    </div>
  );
}
