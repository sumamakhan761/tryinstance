"use client";

import React, { useEffect, useRef } from "react";
import { Chart as ChartJS, registerables } from "chart.js";
import { Clock } from "lucide-react";
import type { FollowUpAnalytics } from "@/lib/types/analytics";

ChartJS.register(...registerables);

interface FollowUpDecayChartProps {
  followUps: FollowUpAnalytics | null;
}

export default function FollowUpDecayChart({ followUps }: FollowUpDecayChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<ChartJS | null>(null);

  const breakdown = followUps?.breakdown && followUps.breakdown.length > 0
    ? followUps.breakdown
    : [
        { followUpNumber: 1, count: 0, sentCount: 0, responseRate: 0 },
        { followUpNumber: 2, count: 0, sentCount: 0, responseRate: 0 },
        { followUpNumber: 3, count: 0, sentCount: 0, responseRate: 0 },
      ];

  const reengagementYield = followUps?.reengagementYield ?? 0;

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

    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;

    const labels = ["Tier 1 (4h)", "Tier 2 (24h)", "Tier 3 (48h)"];
    const sentData = breakdown.map((b) => b.sentCount);
    const replyRates = breakdown.map((b) => b.responseRate);

    chartRef.current = new ChartJS(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Reply Rate %",
            data: replyRates,
            borderColor: "#059669",
            backgroundColor: "rgba(5, 150, 105, 0.12)",
            borderWidth: 2.5,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: "#ffffff",
            pointBorderColor: "#059669",
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 7,
            yAxisID: "yRate",
          },
          {
            label: "Executed DMs",
            data: sentData,
            borderColor: "#3b82f6",
            backgroundColor: "transparent",
            borderDash: [4, 4],
            borderWidth: 2,
            pointBackgroundColor: "#ffffff",
            pointBorderColor: "#3b82f6",
            pointBorderWidth: 2,
            pointRadius: 4,
            yAxisID: "yCount",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: "index",
          intersect: false,
        },
        plugins: {
          legend: {
            position: "top",
            align: "end",
            labels: {
              boxWidth: 10,
              boxHeight: 10,
              padding: 12,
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
            callbacks: {
              label: (context) => {
                const label = context.dataset.label || "";
                const val = context.raw as number;
                if (context.datasetIndex === 0) return `${label}: ${val}%`;
                return `${label}: ${val} DMs`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: "#64748b",
              font: { family: "Inter, sans-serif", size: 11, weight: 500 },
            },
          },
          yRate: {
            type: "linear",
            position: "left",
            min: 0,
            max: 60,
            grid: { color: "#f1f5f9" },
            ticks: {
              color: "#059669",
              font: { family: "monospace", size: 10, weight: "bold" },
              callback: (v) => `${v}%`,
            },
          },
          yCount: {
            type: "linear",
            position: "right",
            min: 0,
            grid: { display: false },
            ticks: {
              color: "#3b82f6",
              font: { family: "monospace", size: 10 },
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
  }, [breakdown]);

  return (
    <div className="t-card relative overflow-hidden p-5 sm:p-6 transition-shadow duration-200 hover:shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_8px_24px_-12px_rgba(0,0,0,0.12)] flex flex-col justify-between h-full">
      {/* Head */}
      <div>
        <div className="pb-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                <Clock className="w-4 h-4" />
              </div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Autonomous Follow-Up Engine
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Multi-tier follow-up delivery and ghosted prospect reactivation yield
            </p>
          </div>
          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-full font-mono">
            {reengagementYield}% Yield
          </span>
        </div>

        {/* Chart Canvas */}
        <div className="w-full h-[220px] sm:h-[240px] pt-3 relative">
          <canvas ref={canvasRef} />
        </div>
      </div>

      {/* Mini Status Counters & Tiers */}
      <div className="space-y-3 pt-3 border-t border-slate-100 mt-3">
        <div className="grid grid-cols-3 gap-2.5">
          <div className="p-2.5 bg-slate-50 border border-slate-200/70 rounded-xl text-center">
            <p className="text-base sm:text-lg font-extrabold text-slate-800 font-mono">
              {followUps?.pendingFollowUps ?? 0}
            </p>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">
              Pending
            </p>
          </div>
          <div className="p-2.5 bg-emerald-50/60 border border-emerald-100 rounded-xl text-center">
            <p className="text-base sm:text-lg font-extrabold text-emerald-700 font-mono">
              {followUps?.sentFollowUps ?? 0}
            </p>
            <p className="text-[10px] text-emerald-900/60 font-bold uppercase tracking-wider mt-0.5">
              Executed
            </p>
          </div>
          <div className="p-2.5 bg-rose-50/60 border border-rose-100 rounded-xl text-center">
            <p className="text-base sm:text-lg font-extrabold text-rose-700 font-mono">
              {followUps?.cancelledFollowUps ?? 0}
            </p>
            <p className="text-[10px] text-rose-900/60 font-bold uppercase tracking-wider mt-0.5">
              Cancelled
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <span>Direct CRM Drawer Overrides</span>
          <span className="font-semibold text-emerald-700 font-mono">
            Autonomous Active
          </span>
        </div>
      </div>
    </div>
  );
}
