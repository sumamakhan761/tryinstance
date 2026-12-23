'use client';

import React, { useEffect, useState } from 'react';
import {
  Link2,
  Eye,
  MousePointerClick,
  TrendingUp,
  Share2,
  Loader2,
} from 'lucide-react';

export default function BioLinksAnalyticsSection() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBioAnalytics = async () => {
      try {
        const res = await fetch('/api/bio-links/analytics?timeRange=30d');
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error('Failed to load bio link analytics in overview:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchBioAnalytics();
  }, []);

  if (loading && !data) {
    return (
      <div className="p-6 rounded-2xl border border-slate-200/80 bg-white/95 shadow-xs flex items-center justify-center h-48">
        <Loader2 className="w-5 h-5 animate-spin text-blue-600 mr-2" />
        <span className="text-xs text-slate-500">Loading bio link attribution...</span>
      </div>
    );
  }

  const topLinks = (data?.links || []).slice(0, 4);
  const topSocials = (data?.socialButtons || []).slice(0, 4);
  const devices = (data?.devices || []).slice(0, 3);

  return (
    <div className="t-card relative overflow-hidden p-5 sm:p-6 transition-shadow duration-200 hover:shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_8px_24px_-12px_rgba(0,0,0,0.12)]">
      {/* Header */}
      <div className="pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
              <Link2 className="w-4 h-4" />
            </div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Instagram Bio Link Performance
            </h3>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              Live Channel
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Top of funnel traffic converting from your Instagram profile bio into CRM leads
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
            Last 30 Days
          </span>
        </div>
      </div>

      {/* 4 Mini Metric Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
        <div className="p-3 bg-slate-50/70 border border-slate-100 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-medium uppercase tracking-wider">Views</span>
            <Eye className="w-3.5 h-3.5 text-blue-500" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-bold text-slate-900 font-mono">
              {(data?.totalViews || 0).toLocaleString()}
            </span>
            {(data?.todayViews || 0) > 0 && (
              <span className="text-[10px] font-bold text-blue-600">
                +{data?.todayViews} today
              </span>
            )}
          </div>
        </div>

        <div className="p-3 bg-slate-50/70 border border-slate-100 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-medium uppercase tracking-wider">Clicks</span>
            <MousePointerClick className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-bold text-slate-900 font-mono">
              {(data?.totalClicks || 0).toLocaleString()}
            </span>
            {(data?.todayClicks || 0) > 0 && (
              <span className="text-[10px] font-bold text-emerald-600">
                +{data?.todayClicks} today
              </span>
            )}
          </div>
        </div>

        <div className="p-3 bg-slate-50/70 border border-slate-100 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-medium uppercase tracking-wider">CTR</span>
            <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <span className="text-lg font-bold text-slate-900 font-mono">
            {data?.ctr || 0}%
          </span>
        </div>

        <div className="p-3 bg-slate-50/70 border border-slate-100 rounded-xl">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-medium uppercase tracking-wider">Social Taps</span>
            <Share2 className="w-3.5 h-3.5 text-purple-500" />
          </div>
          <span className="text-lg font-bold text-slate-900 font-mono">
            {(data?.socialClicksTotal || 0).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Two Column Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4">
        {/* Top Destination Links */}
        <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 space-y-2.5">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Top Destination Links
          </h4>
          {topLinks.length === 0 ? (
            <p className="text-xs text-slate-400 py-3">No link click data yet</p>
          ) : (
            topLinks.map((link: any) => (
              <div
                key={link.id}
                className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-100 text-xs"
              >
                <div className="truncate pr-2">
                  <span className="font-semibold text-slate-800 truncate block">
                    {link.title}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono truncate block">
                    {link.url}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-mono text-[11px]">
                    {link.clicksTotal} total
                  </span>
                  {link.clicksToday > 0 && (
                    <span className="font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded-md font-mono text-[10px]">
                      +{link.clicksToday} today
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Device & Social Breakdown */}
        <div className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 space-y-3">
          <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Device Environment & Social Actions
          </h4>

          {/* Device bars */}
          <div className="space-y-2">
            {devices.map((dev: any) => (
              <div key={dev.name} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-700">{dev.name}</span>
                  <span className="font-bold text-slate-900 font-mono">
                    {dev.percentage}% ({dev.count})
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${dev.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Social icons tap list */}
          {topSocials.length > 0 && (
            <div className="pt-2 border-t border-slate-200/60 flex flex-wrap gap-2">
              {topSocials.map((btn: any) => (
                <div
                  key={btn.platform}
                  className="px-2 py-1 bg-white rounded-lg border border-slate-100 text-[11px] flex items-center gap-1.5"
                >
                  <span className="capitalize font-medium text-slate-700">
                    {btn.platform}:
                  </span>
                  <span className="font-bold text-purple-700 font-mono">
                    {btn.clicksTotal} taps
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
