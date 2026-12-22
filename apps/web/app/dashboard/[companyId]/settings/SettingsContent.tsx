"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import BasicInformation from "./components/BasicInformation";
import SalesPromptSettings from "./components/SalesPromptSettings";
import RoleManagement from "./components/RoleManagement";
import PipelineSettings from "./components/PipelineSettings";
import AiConnectorsSettings from "./components/ai-connectors/AiConnectorsSettings";
import EmailConnectorsSettings from "./components/email-connectors/EmailConnectorsSettings";
import IcebreakerSettings from "./components/IcebreakerSettings";
import ApiKeysSettings from "./components/ApiKeysSettings";
import WebhooksSettings from "./components/WebhooksSettings";
import { usePostHog } from "posthog-js/react";

type SettingsTab = "basic" | "salesPrompt" | "role" | "pipeline" | "aiConnectors" | "emailConnectors" | "icebreakers" | "apiKeys" | "webhooks";

const SETTINGS_TABS = [
  { id: "basic", labelKey: "tabs.basic" },
  { id: "salesPrompt", labelKey: "tabs.salesPrompt" },
  { id: "role", labelKey: "tabs.roles" },
  { id: "pipeline", labelKey: "tabs.pipeline" },
  { id: "aiConnectors", labelKey: "tabs.aiConnectors" },
  { id: "emailConnectors", labelKey: "tabs.emailConnectors" },
  { id: "icebreakers", labelKey: "tabs.icebreakers" },
  { id: "apiKeys", labelKey: "tabs.apiKeys" },
  { id: "webhooks", labelKey: "tabs.webhooks" },
] as const;

interface SettingsContentProps {
  userEmail?: string;
  userRole?: string;
}

export default function SettingsContent({
  userEmail = "",
  userRole = "Admin",
}: SettingsContentProps) {
  const t = useTranslations("settings");
  const [activeTab, setActiveTab] = useState<SettingsTab>("basic");
  const posthog = usePostHog();

  return (
    <MotionConfig reducedMotion="user">
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      {/* Settings Page Header (Wharf style) */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-slate-200/70 gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-display">
            {t("title")}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {t("subtitle")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {userEmail && <span className="text-xs text-slate-500 font-medium">{userEmail}</span>}
          <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700">
            {userRole}
          </span>
        </div>
      </header>

      {/* Segmented Tab Navigation with shared-element sliding pill */}
      <div className="w-full overflow-x-auto custom-scrollbar pb-1">
        <div
          role="tablist"
          aria-label={t("title")}
          className="seg-track relative p-1 inline-flex flex-nowrap min-w-max"
        >
          {SETTINGS_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-blue-400/50 ${
                  isActive
                    ? "text-blue-700"
                    : "text-slate-600 hover:text-blue-700/80"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="settings-active-tab-pill"
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.06),0_2px_8px_-2px_rgba(29,78,216,0.12)] ring-1 ring-blue-700/15"
                  />
                )}
                <span className="relative z-10">{t(tab.labelKey)}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Settings Panel */}
      <section className="glass-panel p-6 sm:p-8 overflow-x-clip">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -2 }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
          >
            {activeTab === "basic" && <BasicInformation />}
            {activeTab === "salesPrompt" && <SalesPromptSettings />}
            {activeTab === "role" && <RoleManagement userRole={userRole} />}
            {activeTab === "pipeline" && <PipelineSettings />}
            {activeTab === "aiConnectors" && <AiConnectorsSettings />}
            {activeTab === "emailConnectors" && <EmailConnectorsSettings />}
            {activeTab === "icebreakers" && <IcebreakerSettings />}
            {activeTab === "apiKeys" && <ApiKeysSettings />}
            {activeTab === "webhooks" && <WebhooksSettings />}
          </motion.div>
        </AnimatePresence>
      </section>
    </div>
    </MotionConfig>
  );
}
