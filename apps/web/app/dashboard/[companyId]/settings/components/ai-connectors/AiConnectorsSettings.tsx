"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Cpu,
  BarChart3,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import { AiConnectorDto, AiProviderKey } from "@instance/types";
import ProviderGallery from "./ProviderGallery";
import ProviderDrawer from "./ProviderDrawer";
import FallbackStrategyTab from "./FallbackStrategyTab";
import TelemetryTab from "./TelemetryTab";

type SubTab = "providers" | "fallback" | "telemetry";

export default function AiConnectorsSettings() {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("providers");
  const [connectors, setConnectors] = useState<AiConnectorDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerProviderKey, setDrawerProviderKey] = useState<AiProviderKey>("openai");
  const [drawerExistingConnector, setDrawerExistingConnector] = useState<AiConnectorDto | undefined>(undefined);

  const loadConnectors = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/ai-connectors");
      if (res.ok) {
        const data = await res.json();
        setConnectors(data);
      }
    } catch {
      // Graceful error handling
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadConnectors();
  }, []);

  const handleOpenDrawer = (providerKey: AiProviderKey, connector?: AiConnectorDto) => {
    setDrawerProviderKey(providerKey);
    setDrawerExistingConnector(connector);
    setIsDrawerOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation pill track with shared-element sliding pill */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
        <div
          role="tablist"
          aria-label="AI Connectors sections"
          className="seg-track relative p-1 inline-flex flex-nowrap overflow-x-auto max-w-full no-scrollbar"
        >
          {[
            {
              id: "providers" as const,
              label: `AI Providers (${connectors.filter((c) => c.isActive).length})`,
              icon: Cpu,
              iconColor: "text-violet-600",
            },
            {
              id: "fallback" as const,
              label: "Failover & Handoff",
              icon: ShieldCheck,
              iconColor: "text-emerald-600",
            },
            {
              id: "telemetry" as const,
              label: "Cost & Telemetry",
              icon: BarChart3,
              iconColor: "text-blue-600",
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveSubTab(tab.id)}
                className={`relative flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400/50 ${
                  isActive
                    ? "text-slate-900"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="ai-connectors-subtab-pill"
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.06),0_2px_8px_-2px_rgba(29,78,216,0.12)] ring-1 ring-blue-700/15"
                  />
                )}
                <Icon className={`relative z-10 w-4 h-4 ${isActive ? tab.iconColor : "text-slate-400"}`} />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeSubTab === "providers" && (
          <button
            type="button"
            onClick={loadConnectors}
            disabled={isLoading}
            className="t-btn-outline group inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-blue-700 disabled:opacity-60 cursor-pointer shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-slate-500 group-hover:text-blue-600 ${
                isLoading
                  ? "animate-spin"
                  : "transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-180"
              }`}
            />
            <span>Refresh Connectors</span>
          </button>
        )}
      </div>

      {/* Subtab content */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeSubTab}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -2 }}
          transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
        >
          {activeSubTab === "providers" && (
            <ProviderGallery connectors={connectors} onOpenDrawer={handleOpenDrawer} />
          )}

          {activeSubTab === "fallback" && (
            <FallbackStrategyTab connectors={connectors} />
          )}

          {activeSubTab === "telemetry" && (
            <TelemetryTab />
          )}
        </motion.div>
      </AnimatePresence>

      {/* Configuration slide-over drawer */}
      <ProviderDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        providerKey={drawerProviderKey}
        existingConnector={drawerExistingConnector}
        onSaved={loadConnectors}
        onDeleted={loadConnectors}
      />
    </div>
  );
}
