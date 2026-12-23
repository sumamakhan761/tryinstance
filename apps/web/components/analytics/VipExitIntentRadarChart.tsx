"use client";

import React, { useEffect, useRef } from "react";
import { Chart as ChartJS, registerables } from "chart.js";
import { Crown, Flame, ShieldAlert } from "lucide-react";
import type { IntentAnalytics } from "@/lib/types/analytics";

ChartJS.register(...registerables);

interface VipExitIntentRadarChartProps {
  intents: IntentAnalytics | null;
}

export default function VipExitIntentRadarChart({ intents }: VipExitIntentRadarChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<ChartJS | null>(null);

  const vipCount = intents?.vipCount ?? 0;
  const exitCount = intents?.exitIntentCount ?? 0;
  const vipValue = intents?.vipPipelineValue ?? 0;
  const savedCount = intents?.savedAfterExitCount ?? 0;

  useEffect(() => {
    if (!canvasRef.current) return;

    const existingChart = ChartJS.getChart(canvasRef.current);
    if (existingChart) {
      existingChart.destroy();
    }
    if (chartRef.current) {
      chartRef.current.destroy();
      chartRef.current = null;
    }

    const hasVipData = vipCount > 0 || vipValue > 0;
    const hasExitData = exitCount > 0;

    const vipScores = hasVipData
      ? [
          Math.min(100, Math.round((vipValue / 10000) * 100)),
          Math.min(100, Math.round(vipCount * 10)),
          Math.min(100, Math.max(20, vipCount * 15)),
          intents?.avgVipResponseMinutes ? Math.max(10, Math.min(100, Math.round(100 - intents.avgVipResponseMinutes * 10))) : 50,
          Math.min(100, vipCount * 12),
        ]
      : [0, 0, 0, 0, 0];

    const exitScores = hasExitData
      ? [
          Math.min(100, exitCount * 10),
          Math.min(100, exitCount * 20),
          Math.min(100, exitCount * 15),
          30,
          Math.min(100, Math.round((savedCount / Math.max(exitCount, 1)) * 100)),
        ]
      : [0, 0, 0, 0, 0];

    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    chartRef.current = new ChartJS(ctx, {
      type: "radar",
      data: {
        labels: [
          "High-Ticket Value",
          "Buyer Urgency",
          "AI Qualification",
          "Closer SLA Speed",
          "Deflection Shield",
        ],
        datasets: [
          {
            label: "VIP Escalation",
            data: vipScores,
            borderColor: "#d97706",
            backgroundColor: "rgba(245, 158, 11, 0.22)",
            borderWidth: 2,
            pointBackgroundColor: "#d97706",
            pointBorderColor: "#ffffff",
            pointHoverBackgroundColor: "#ffffff",
            pointHoverBorderColor: "#d97706",
            pointRadius: 4,
            pointHoverRadius: 6,
          },
          {
            label: "Exit Intent Shield",
            data: exitScores,
            borderColor: "#e11d48",
            backgroundColor: "rgba(244, 63, 94, 0.18)",
            borderWidth: 2,
            pointBackgroundColor: "#e11d48",
            pointBorderColor: "#ffffff",
            pointHoverBackgroundColor: "#ffffff",
            pointHoverBorderColor: "#e11d48",
            pointRadius: 4,
            pointHoverRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              boxWidth: 12,
              padding: 16,
              color: "#64748b",
              font: {
                family: "Inter, sans-serif",
                size: 11,
                weight: 600,
              },
            },
          },
          tooltip: {
            backgroundColor: "#ffffff",
            titleColor: "#64748b",
            bodyColor: "#0f172a",
            borderColor: "#e2e8f0",
            borderWidth: 1,
            padding: 10,
            cornerRadius: 10,
            titleFont: { size: 11, weight: "normal" },
            bodyFont: { size: 12, weight: "bold", family: "monospace" },
          },
        },
        scales: {
          r: {
            min: 0,
            max: 100,
            ticks: {
              display: false,
              stepSize: 25,
            },
            grid: {
              color: "#f1f5f9",
            },
            angleLines: {
              color: "#f1f5f9",
            },
            pointLabels: {
              color: "#64748b",
              font: {
                family: "Inter, sans-serif",
                size: 10,
                weight: 600,
              },
            },
          },
        },
      },
    });

    return () => {
      const existing = canvasRef.current ? ChartJS.getChart(canvasRef.current) : null;
      if (existing) {
        existing.destroy();
      }
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [vipCount, exitCount, vipValue, savedCount]);

  return (
    <div className="t-card relative overflow-hidden p-5 sm:p-6 transition-shadow duration-200 hover:shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_8px_24px_-12px_rgba(0,0,0,0.12)] flex flex-col justify-between h-full">
      {/* Head */}
      <div>
        <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
                <Crown className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                VIP Intent & Exit Deflection Radar
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              High-ticket enterprise escalation and negative unsubscribe protection
            </p>
          </div>
          <span className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200/80 px-2.5 py-1 rounded-full font-mono">
            {vipCount} VIP / {exitCount} Exit Risks
          </span>
        </div>

        {/* Chart.js Radar Canvas */}
        <div className="w-full h-[230px] sm:h-[250px] pt-2 relative">
          <canvas ref={canvasRef} />
        </div>
      </div>

      {/* Bottom KPI Cluster */}
      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100 mt-3">
        {/* VIP Cluster */}
        <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/40 space-y-1.5">
          <div className="flex items-center gap-1.5 text-amber-800">
            <Flame className="w-3.5 h-3.5 text-amber-600" />
            <span className="text-[11px] font-bold uppercase tracking-wider">VIP Buyer Escalation</span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold text-amber-950 font-mono">
              {vipCount}
            </span>
            <span className="text-[10.5px] text-amber-800 font-medium">
              (${vipValue.toLocaleString()} locked)
            </span>
          </div>
          <span className="inline-block text-[10px] font-bold text-amber-700 bg-white px-2 py-0.5 rounded border border-amber-200 font-mono">
            {intents?.avgVipResponseMinutes ? `${intents.avgVipResponseMinutes}m SLA Pick-up` : "No VIP inbound yet"}
          </span>
        </div>

        {/* Exit Intent Cluster */}
        <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/40 space-y-1.5">
          <div className="flex items-center gap-1.5 text-rose-800">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
            <span className="text-[11px] font-bold uppercase tracking-wider">Exit Intent Deflection</span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold text-rose-950 font-mono">
              {exitCount}
            </span>
            <span className="text-[10.5px] text-rose-800 font-medium">
              ({savedCount} saved)
            </span>
          </div>
          <span className="inline-block text-[10px] font-bold text-rose-700 bg-white px-2 py-0.5 rounded border border-rose-200 font-mono">
            {exitCount > 0 ? `${Math.round((savedCount / exitCount) * 100)}% Deflected` : "Active Shield"}
          </span>
        </div>
      </div>
    </div>
  );
}
