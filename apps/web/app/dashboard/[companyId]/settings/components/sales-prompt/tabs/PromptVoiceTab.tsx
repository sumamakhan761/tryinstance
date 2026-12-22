"use client";

import React from "react";
import {
  RotateCcw,
  ShieldCheck,
  Bot,
  Clock,
  Plus,
  Minus,
  Check,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "@/lib/toast";
import { AiAgentFollowUpItem } from "@/lib/automation/ai-agent-types";
import {
  INDUSTRY_TEMPLATES,
  DEFAULT_SALES_PROMPT,
  FOLLOW_UP_DELAY_OPTIONS,
} from "../constants";
import { EmailRoutingSelector } from "@/components/shared/EmailRoutingSelector";
import { TactileSelect } from "@/components/ui/TactileSelect";

export interface ProfileContextState {
  enabled: boolean;
  includeUsername: boolean;
  includeFullName: boolean;
  includeBio: boolean;
  includeWebsite: boolean;
  includeFollowers: boolean;
  includeAccountType: boolean;
}

export interface PromptVoiceTabProps {
  salesPrompt: string;
  setSalesPrompt: React.Dispatch<React.SetStateAction<string>>;
  profileContext: ProfileContextState;
  setProfileContext: React.Dispatch<React.SetStateAction<ProfileContextState>>;
  followUpSequence: {
    enabled: boolean;
    steps: AiAgentFollowUpItem[];
  };
  setFollowUpSequence: React.Dispatch<
    React.SetStateAction<{
      enabled: boolean;
      steps: AiAgentFollowUpItem[];
    }>
  >;
  safetyMessageCap: number;
  setSafetyMessageCap: React.Dispatch<React.SetStateAction<number>>;
  contactCapturePolicy: "BOTH" | "EMAIL" | "PHONE" | "OFF";
  setContactCapturePolicy: React.Dispatch<
    React.SetStateAction<"BOTH" | "EMAIL" | "PHONE" | "OFF">
  >;
  availableAudienceLists: Array<{ id: string; name: string }>;
  targetAudienceListId: string | null;
  setTargetAudienceListId: React.Dispatch<React.SetStateAction<string | null>>;
  emailConnectorId?: string | null;
  setEmailConnectorId?: React.Dispatch<React.SetStateAction<string | null>>;
  targetProviderListId?: string | null;
  setTargetProviderListId?: React.Dispatch<React.SetStateAction<string | null>>;
}

export function PromptVoiceTab({
  salesPrompt,
  setSalesPrompt,
  profileContext,
  setProfileContext,
  followUpSequence,
  setFollowUpSequence,
  safetyMessageCap,
  setSafetyMessageCap,
  contactCapturePolicy,
  setContactCapturePolicy,
  availableAudienceLists,
  targetAudienceListId,
  setTargetAudienceListId,
  emailConnectorId,
  setEmailConnectorId,
  targetProviderListId,
  setTargetProviderListId,
}: PromptVoiceTabProps) {
  const charCount = salesPrompt.length;
  const isOptimalLength = charCount >= 500 && charCount <= 2500;

  return (
    <div className="space-y-6">
      {/* 1. Industry Templates Toolbar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
            1-Click Industry Templates Toolbar
          </label>
          <button
            type="button"
            onClick={() => setSalesPrompt(DEFAULT_SALES_PROMPT)}
            className="group inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-180" />
            <span>Reset to Default Template</span>
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {INDUSTRY_TEMPLATES.map((tmpl) => {
            const isSelected = salesPrompt.trim() === tmpl.prompt.trim();
            return (
              <button
                key={tmpl.id}
                type="button"
                onClick={() => {
                  setSalesPrompt(tmpl.prompt);
                  toast.success("Template Loaded", `Loaded "${tmpl.label}" sales guidelines.`);
                }}
                className={`px-3 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer ${isSelected
                  ? "rounded-[0.625rem] bg-blue-50 text-blue-700 shadow-[0_0_0_1px_rgba(37,99,235,0.35),0_1px_2px_rgba(37,99,235,0.08)]"
                  : "t-btn-outline text-slate-700 hover:text-blue-700"
                  }`}
              >
                {tmpl.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Master Sales Prompt Textarea */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label
            htmlFor="salesPromptInput"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700"
          >
            Master Sales Prompt Guidelines
          </label>
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-mono font-bold ${charCount > 4000
                ? "text-red-600"
                : isOptimalLength
                  ? "text-emerald-600"
                  : "text-slate-500"
                }`}
            >
              {charCount} / 4000 chars
            </span>
            <span className="text-[10px] text-slate-400 hidden sm:inline">
              (Recommended: 500-2,500)
            </span>
          </div>
        </div>

        <textarea
          id="salesPromptInput"
          rows={10}
          value={salesPrompt}
          onChange={(e) => setSalesPrompt(e.target.value)}
          className="t-textarea no-scrollbar w-full p-4 text-xs sm:text-sm placeholder-slate-400 leading-relaxed font-sans"
          placeholder="Define your agent's persona, qualifying questions, and tone..."
        />

        {/* Dynamic Tokens Quick Chips */}
        <div className="flex items-center gap-1.5 flex-wrap pt-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Available Tokens:
          </span>
          {["{name}", "{username}"].map((token) => (
            <button
              key={token}
              type="button"
              onClick={() => setSalesPrompt((prev) => `${prev} ${token}`)}
              className="px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 shadow-[0_0_0_1px_rgba(37,99,235,0.2)] text-xs font-mono font-semibold transition-all active:scale-95 cursor-pointer"
              title={`Click to append ${token}`}
            >
              {token}
            </button>
          ))}
        </div>
      </div>

      {/* Best Practice Guidelines Banner */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>Core Formatting Guardrails (Built-in)</span>
        </div>
        <ul className="text-xs text-slate-500 space-y-1 list-disc list-inside">
          <li>Messages are automatically throttled under 200 characters per text bubble for authentic pacing.</li>
          <li>Never uses markdown bolding, italics, or bullet points in Instagram DMs.</li>
          <li>Anti-bot stance: Always responds as a real human team member. If asked "Are you a bot?", replies casually.</li>
          <li>Consultative discovery: Asks only one diagnostic question at a time.</li>
        </ul>
      </div>

      {/* 3. Dynamic Context: Instagram Profile Metadata */}
      <div className="t-card p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Instagram Profile Metadata Context
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select which profile attributes are automatically extracted and supplied to the AI.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={profileContext.enabled}
            onClick={() =>
              setProfileContext((prev) => ({ ...prev, enabled: !prev.enabled }))
            }
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-blue-400/50 ${profileContext.enabled ? "bg-blue-600" : "bg-slate-900/12"
              }`}
          >
            <motion.span
              layout
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
              className={`h-4 w-4 rounded-full bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.12)] ${profileContext.enabled ? "ml-auto" : "mr-auto"
                }`}
            />
          </button>
        </div>

        {profileContext.enabled && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
            {[
              { id: "includeUsername", label: "Username (@handle)" },
              { id: "includeFullName", label: "Full Name" },
              { id: "includeBio", label: "Bio Text" },
              { id: "includeWebsite", label: "Website URL" },
              { id: "includeFollowers", label: "Follower Count" },
              { id: "includeAccountType", label: "Account Type (Business/Personal)" },
            ].map((f) => {
              const checked = (profileContext as any)[f.id] ?? true;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() =>
                    setProfileContext((prev) => ({
                      ...prev,
                      [f.id]: !checked,
                    }))
                  }
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl text-left text-xs font-semibold transition-all duration-150 cursor-pointer active:scale-[0.98] ${checked
                    ? "bg-blue-50/70 text-blue-900 shadow-[0_0_0_1px_rgba(37,99,235,0.28)]"
                    : "bg-slate-50/60 text-slate-600 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] hover:bg-slate-50"
                    }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] transition-all duration-150 ${checked
                      ? "bg-blue-600 text-white shadow-[0_1px_2px_rgba(37,99,235,0.3)]"
                      : "bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.16)]"
                      }`}
                  >
                    {checked && <Check className="w-3 h-3 stroke-[3]" />}
                  </span>
                  <span>{f.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="t-card p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Global Inactivity Follow-Up Defaults (Max 5 Under 24h)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Automated follow-up nudges sent when leads go quiet, strictly adhering to Meta's 24-hour window.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={followUpSequence.enabled}
            onClick={() =>
              setFollowUpSequence((prev) => ({ ...prev, enabled: !prev.enabled }))
            }
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-blue-400/50 ${followUpSequence.enabled ? "bg-blue-600" : "bg-slate-900/12"
              }`}
          >
            <motion.span
              layout
              transition={{ type: "spring", stiffness: 500, damping: 30 }}
              className={`h-4 w-4 rounded-full bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.12)] ${followUpSequence.enabled ? "ml-auto" : "mr-auto"
                }`}
            />
          </button>
        </div>

        {followUpSequence.enabled && (
          <div className="space-y-3 pt-1">
            {/* Meta 24-Hour Messaging Window Compliance Notice */}
            {(() => {
              const cumHours = (followUpSequence.steps || []).reduce((sum, s) => sum + (Number(s.delayHours) || 0), 0);
              const isCompliant = cumHours <= 24;
              return (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-center justify-between ${isCompliant
                    ? "bg-emerald-50/70 border-emerald-200 text-emerald-800"
                    : "bg-amber-50/80 border-amber-300 text-amber-900"
                    }`}
                >
                  <div className="flex items-center gap-2">
                    <Clock className={`w-4 h-4 shrink-0 ${isCompliant ? "text-emerald-600" : "text-amber-600"}`} />
                    <div>
                      <span className="font-bold">
                        {isCompliant
                          ? "Meta 24-Hour Messaging Window: Fully Compliant"
                          : "Warning: Exceeds Meta 24-Hour DM Window"}
                      </span>
                      <p className="text-[11px] opacity-80 mt-0.5">
                        Cumulative follow-up cadence spans {cumHours} hour{cumHours === 1 ? "" : "s"}.
                        {isCompliant
                          ? " All steps execute within Instagram direct message policy limits."
                          : " Steps scheduled after 24h will be held until customer re-engages."}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${isCompliant ? "bg-emerald-200/80 text-emerald-900" : "bg-amber-200/80 text-amber-950"
                    }`}>
                    {cumHours}h Total
                  </span>
                </div>
              );
            })()}
            {followUpSequence.steps.map((step, idx) => {
              const isAuto = step.mode !== "custom";
              return (
                <div key={idx} className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-blue-600" />
                      <span>Follow-Up Step #{idx + 1}</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <TactileSelect
                        value={step.delayHours}
                        align="right"
                        options={
                          FOLLOW_UP_DELAY_OPTIONS.map((opt) => ({
                            value: opt.hours,
                            label: opt.label,
                          }))
                        }
                        onChange={(val) => {
                          setFollowUpSequence((prev) => {
                            const next = [...prev.steps];
                            next[idx] = { ...next[idx], delayHours: val };
                            return { ...prev, steps: next };
                          });
                        }}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setFollowUpSequence((prev) => ({
                            ...prev,
                            steps: prev.steps.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg p-1.5 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Auto-generate with AI toggle */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                      <span className="font-semibold text-slate-700">Auto-generate with AI</span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isAuto}
                      onClick={() => {
                        setFollowUpSequence((prev) => {
                          const next = [...prev.steps];
                          next[idx] = {
                            ...next[idx],
                            mode: isAuto ? "custom" : "auto",
                          };
                          return { ...prev, steps: next };
                        });
                      }}
                      className={`relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-blue-400/50 ${isAuto ? "bg-blue-600" : "bg-slate-900/12"
                        }`}
                    >
                      <motion.span
                        layout
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        className={`h-3.5 w-3.5 rounded-full bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.12)] ${isAuto ? "ml-auto" : "mr-auto"
                          }`}
                      />
                    </button>
                  </div>

                  {/* Mode-specific content */}
                  {
                    isAuto ? (
                      <div className="space-y-2">
                        <div className="flex items-start gap-2 p-2 rounded-lg bg-blue-50/70 border border-blue-100 text-[11px] text-blue-800">
                          <Bot className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                          <span>
                            AI will analyze the live conversation context at trigger time to compose a natural follow-up.
                          </span>
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600 mb-1">
                            Custom guidance / instructions for AI (optional)
                          </label>
                          <textarea
                            rows={2}
                            value={step.guidance || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              setFollowUpSequence((prev) => {
                                const next = [...prev.steps];
                                next[idx] = { ...next[idx], guidance: val };
                                return { ...prev, steps: next };
                              });
                            }}
                            placeholder="Optional instructions for AI..."
                            className="t-textarea no-scrollbar w-full text-xs p-2.5"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="block text-[11px] font-semibold text-slate-700">Exact Message</label>
                          <span className="text-[10px] text-slate-400">Supports &#123;name&#125; and &#123;username&#125;</span>
                        </div>
                        <textarea
                          rows={3}
                          value={step.message || ""}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFollowUpSequence((prev) => {
                              const next = [...prev.steps];
                              next[idx] = { ...next[idx], message: val };
                              return { ...prev, steps: next };
                            });
                          }}
                          placeholder="Type the exact message to send to the lead..."
                          className="t-textarea no-scrollbar w-full text-xs p-2.5"
                        />
                      </div>
                    )
                  }
                </div>
              );
            })}

            {followUpSequence.steps.length < 5 && (
              <button
                type="button"
                onClick={() =>
                  setFollowUpSequence((prev) => ({
                    ...prev,
                    steps: [
                      ...prev.steps,
                      {
                        id: `step-${Date.now()}`,
                        delayHours: Math.min(22, (prev.steps[prev.steps.length - 1]?.delayHours || 4) + 6),
                        mode: "auto",
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Follow-up Step ({followUpSequence.steps.length}/5)</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 6. Safety Cap & Contact Capture Policy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Safety Cap */}
        <div className="t-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              Safety Message Cap
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            Pause AI and hand off to a human closer if conversation exceeds maximum messages.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <div className="inline-flex items-center gap-1 rounded-xl bg-slate-900/5 p-1">
              <button
                type="button"
                aria-label="Decrease safety message cap"
                onClick={() => setSafetyMessageCap((v) => Math.max(1, v - 1))}
                disabled={safetyMessageCap <= 1}
                className="t-btn-outline flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center text-sm font-bold text-slate-900 tnum">
                {safetyMessageCap}
              </span>
              <button
                type="button"
                aria-label="Increase safety message cap"
                onClick={() => setSafetyMessageCap((v) => Math.min(50, v + 1))}
                disabled={safetyMessageCap >= 50}
                className="t-btn-outline flex h-8 w-8 items-center justify-center rounded-lg text-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <span className="text-xs text-slate-600 font-medium">max AI replies & follow-ups</span>
          </div>
        </div>

        {/* Contact Capture Policy */}
        <div className="t-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 tracking-tight">
            Contact Capture Policy
          </h3>
          <p className="text-xs text-slate-500">
            Require contact information before sharing booking links or checkout URLs.
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
            {[
              { id: "BOTH", label: "Email & Phone" },
              { id: "EMAIL", label: "Email Only" },
              { id: "PHONE", label: "Phone Only" },
              { id: "OFF", label: "Off (No Requirement)" },
            ].map((opt) => {
              const selected = contactCapturePolicy === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setContactCapturePolicy(opt.id as any)}
                  className={`flex items-center gap-2 p-2.5 rounded-xl font-semibold transition-all duration-150 cursor-pointer active:scale-[0.98] ${selected
                    ? "bg-blue-50/80 text-blue-900 shadow-[0_0_0_1px_rgba(37,99,235,0.32)]"
                    : "bg-slate-50/50 text-slate-600 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] hover:bg-slate-50"
                    }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full transition-all duration-150 ${selected
                      ? "bg-blue-600 text-white"
                      : "bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.16)]"
                      }`}
                  >
                    {selected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Email Marketing & Audience Routing */}
          {contactCapturePolicy !== "OFF" && (
            <div className="pt-2 border-t border-slate-100">
              <EmailRoutingSelector
                value={{
                  targetAudienceListId,
                  emailConnectorId,
                  targetProviderListId,
                }}
                onChange={(patch) => {
                  if (patch.targetAudienceListId !== undefined && setTargetAudienceListId) {
                    setTargetAudienceListId(patch.targetAudienceListId);
                  }
                  if (patch.emailConnectorId !== undefined && setEmailConnectorId) {
                    setEmailConnectorId(patch.emailConnectorId);
                  }
                  if (patch.targetProviderListId !== undefined && setTargetProviderListId) {
                    setTargetProviderListId(patch.targetProviderListId);
                  }
                }}
                title="Sales Lead Email Routing"
                description="Route captured contact info from sales chats to your chosen local audience list and external email marketing provider."
                compact
              />
            </div>
          )}
        </div>
      </div>
    </div >
  );
}
