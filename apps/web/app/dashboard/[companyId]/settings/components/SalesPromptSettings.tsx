"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { logger } from "@/lib/logger";
import { toast } from "@/lib/toast";
import {
  Sparkles,
  Save,
  Check,
  Loader2,
  ImageIcon,
  ShieldAlert,
  HelpCircle,
  Bot,
} from "lucide-react";
import {
  AiAgentBookingLink,
  AiAgentPaymentLink,
  AiAgentCustomAsset,
  AiAgentFollowUpItem,
  AiAgentExitIntentConfig,
  AiAgentVipEscalationConfig,
  AiAgentObjectionPlaybookConfig,
} from "@/lib/automation/ai-agent-types";
import {
  INDUSTRY_TEMPLATES,
  DEFAULT_SALES_PROMPT,
} from "./sales-prompt/constants";
import {
  PromptVoiceTab,
  MasterAssetLibraryTab,
  ExitVipEscalationTab,
  ObjectionPlaybookTab,
  SandboxSimulatorTab,
} from "./sales-prompt/tabs";

export default function SalesPromptSettings() {
  const [salesPrompt, setSalesPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  // Profile Context checkboxes
  const [profileContext, setProfileContext] = useState({
    enabled: true,
    includeUsername: true,
    includeFullName: true,
    includeBio: true,
    includeWebsite: true,
    includeFollowers: true,
    includeAccountType: true,
  });

  // Master Media Assets
  const [mediaAssets, setMediaAssets] = useState<{
    video?: { url: string; description: string };
    videos?: Array<{ id: string; title: string; url: string; description: string }>;
    images?: Array<{ id?: string; title?: string; url: string; description: string; name?: string }>;
    voiceNotes?: Array<{ id?: string; title?: string; url: string; description: string; name?: string }>;
    testimonials?: Array<{ id?: string; title?: string; author?: string; url: string; description: string; type?: string }>;
    bookingCalendars?: AiAgentBookingLink[];
    checkoutLinks?: AiAgentPaymentLink[];
    customAssets?: AiAgentCustomAsset[];
  }>({
    videos: [],
    images: [],
    voiceNotes: [],
    testimonials: [],
    bookingCalendars: [],
    checkoutLinks: [],
    customAssets: [],
  });

  // Follow-up Sequence
  const [followUpSequence, setFollowUpSequence] = useState<{
    enabled: boolean;
    steps: AiAgentFollowUpItem[];
  }>({
    enabled: true,
    steps: [
      {
        id: "step-1",
        delayHours: 3,
        mode: "auto",
      },
      {
        id: "step-2",
        delayHours: 7,
        mode: "auto",
      },
    ],
  });

  // Safety message cap & Contact capture policy
  const [safetyMessageCap, setSafetyMessageCap] = useState<number>(20);
  const [contactCapturePolicy, setContactCapturePolicy] = useState<"BOTH" | "EMAIL" | "PHONE" | "OFF">("BOTH");

  // Navigation Tab State
  type TabId = "prompt" | "assets" | "handoff" | "objections" | "simulator";
  const [activeTab, setActiveTab] = useState<TabId>("prompt");

  // Feature 8: Negative Exit Intent & Unsubscribe Handoff
  const [exitIntent, setExitIntent] = useState<AiAgentExitIntentConfig>({
    enabled: true,
    keywords: ["stop", "unsubscribe", "not interested", "remove me", "leave me alone", "cancel"],
    exitMessage: "Understood! I will make sure our team does not reach out again. Wishing you all the best!",
    disableAiOnExit: true,
    cancelPendingFollowUps: true,
    crmStageOnExit: "Lost / Unsubscribed",
    crmTagOnExit: "unsubscribed",
  });

  // Feature 8: VIP Escalation & Human Closer Handoff
  const [vipEscalation, setVipEscalation] = useState<AiAgentVipEscalationConfig>({
    enabled: true,
    keywords: ["wire", "invoice", "ready to pay", "enterprise", "bulk", "team plan", "custom contract"],
    bridgeMessage: "That sounds fantastic! Since this is a high-priority account request, I am notifying our senior account director right now to step in and send over the customized contract.",
    pauseAiOnHandoff: true,
    crmStageOnVip: "VIP Negotiation",
    crmTagOnVip: "vip-intent",
  });

  // Feature 9: Master Objection Playbook & FAQ Counter-Bank
  const [objectionPlaybook, setObjectionPlaybook] = useState<AiAgentObjectionPlaybookConfig>({
    enabled: true,
    items: [
      {
        id: "obj-1",
        objection: "Too expensive / Do not have the budget right now",
        category: "pricing",
        counterPrompt: "Acknowledge investment concerns empathetically. Ask what they are currently spending on manual alternatives, and introduce our flexible 3-month split pay plan or guarantee.",
        resourceLink: "https://buy.stripe.com/example_split_pay",
      },
      {
        id: "obj-2",
        objection: "I do not have time to set this up right now",
        category: "timing",
        counterPrompt: "Emphasize that setup takes under 15 minutes with our pre-built industry templates. Offer to have our team handle the initial onboarding walkthrough.",
        resourceLink: "https://calendly.com/instance-team/15min",
      },
      {
        id: "obj-3",
        objection: "How do I know this will work for my specific industry?",
        category: "trust",
        counterPrompt: "Share our niche-specific client breakdown video and explain our 30-day money-back guarantee.",
        resourceLink: "https://vimeo.com/76979871",
      },
      {
        id: "obj-4",
        objection: "I need to talk this over with my business partner first",
        category: "authority",
        counterPrompt: "Totally respect that! Provide our 1-page offer breakdown PDF so their partner has all the numbers, and offer to host a joint 15-minute Q&A call.",
        resourceLink: "https://tryinstance.vercel.app/docs/offer-overview.pdf",
      },
    ],
  });

  const [activeObjectionCategory, setActiveObjectionCategory] = useState<string>("all");
  const [objectionSearchQuery, setObjectionSearchQuery] = useState<string>("");
  const [newKeywordInput, setNewKeywordInput] = useState<string>("");
  const [newVipKeywordInput, setNewVipKeywordInput] = useState<string>("");
  const [availableStages, setAvailableStages] = useState<string[]>([]);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [availableAudienceLists, setAvailableAudienceLists] = useState<Array<{ id: string; name: string }>>([]);
  const [targetAudienceListId, setTargetAudienceListId] = useState<string | null>(null);
  const [emailConnectorId, setEmailConnectorId] = useState<string | null>(null);
  const [targetProviderListId, setTargetProviderListId] = useState<string | null>(null);
  // Feature 10: Simulator State & Telemetry
  const [simTelemetry, setSimTelemetry] = useState({
    activeSetup: "Global Sales Prompt",
    detectedIntent: "General Inbound",
    deployedLink: "",
    recommendedRoute: "Continue Autonomous DM",
    appliedPlaybook: "Standard Qualification Directive",
  });

  // Accordion state
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    video: false,
    images: false,
    voiceNotes: false,
    testimonials: false,
    calendars: true,
    checkout: true,
    custom: false,
  });

  // Upload states
  const [isUploading, setIsUploading] = useState<string | null>(null);

  // Live Testing Simulator State
  const [simulatorMessages, setSimulatorMessages] = useState<
    Array<{ sender: "user" | "ai"; text: string; time: string }>
  >([
    {
      sender: "ai",
      text: "Hey there! Thanks for reaching out. How can I help you today?",
      time: "Just now",
    },
  ]);
  const [simulatorInput, setSimulatorInput] = useState("");
  const [isSimulatorTyping, setIsSimulatorTyping] = useState(false);

  useEffect(() => {
    fetchSalesPrompt();
  }, []);

  const fetchSalesPrompt = async () => {
    try {
      const [response, pipelineRes, audienceRes] = await Promise.all([
        fetch("/api/company/sales-prompt"),
        fetch("/api/crm/pipeline-config"),
        fetch("/api/crm/audience-lists"),
      ]);

      if (pipelineRes.ok) {
        const pData = await pipelineRes.json();
        const statuses = pData.customStatuses || pData.config?.customStatuses || [];
        const tags = pData.customTags || pData.config?.customTags || [];
        setAvailableStages(statuses);
        setAvailableTags(tags);
      }

      if (audienceRes.ok) {
        const aData = await audienceRes.json();
        const lists = Array.isArray(aData) ? aData : (aData.lists || []);
        setAvailableAudienceLists(lists);
      }

      if (response.ok) {
        const data = await response.json();
        setSalesPrompt(data.salesPrompt || DEFAULT_SALES_PROMPT);
        if (data.profileContext) {
          setProfileContext((prev) => ({ ...prev, ...data.profileContext }));
        }
        if (data.masterAssets) {
          const ma = data.masterAssets;
          let loadedVideos = Array.isArray(ma.videos) ? ma.videos : [];
          if (loadedVideos.length === 0 && (ma.video?.url || ma.videoUrl)) {
            loadedVideos = [
              {
                id: `vid-${Date.now()}`,
                title: "Product Walkthrough",
                url: ma.video?.url || ma.videoUrl || "",
                description: ma.video?.description || ma.videoDescription || "",
              },
            ];
          }
          setMediaAssets({
            ...ma,
            videos: loadedVideos,
            images: Array.isArray(ma.images) ? ma.images : [],
            voiceNotes: Array.isArray(ma.voiceNotes) ? ma.voiceNotes : [],
            testimonials: Array.isArray(ma.testimonials) ? ma.testimonials : [],
            bookingCalendars: Array.isArray(ma.bookingCalendars)
              ? ma.bookingCalendars
              : Array.isArray(ma.bookingLinks)
                ? ma.bookingLinks
                : [],
            checkoutLinks: Array.isArray(ma.checkoutLinks)
              ? ma.checkoutLinks
              : Array.isArray(ma.paymentLinks)
                ? ma.paymentLinks
                : [],
            customAssets: Array.isArray(ma.customAssets) ? ma.customAssets : [],
          });
        }
        if (data.followUpSequence) {
          setFollowUpSequence((prev) => ({ ...prev, ...data.followUpSequence }));
        }
        if (typeof data.safetyMessageCap === "number") {
          setSafetyMessageCap(data.safetyMessageCap);
        }
        if (data.contactCapturePolicy) {
          setContactCapturePolicy(data.contactCapturePolicy);
        }
        if (data.targetAudienceListId) {
          setTargetAudienceListId(data.targetAudienceListId);
        }
        if (data.emailConnectorId) {
          setEmailConnectorId(data.emailConnectorId);
        }
        if (data.targetProviderListId) {
          setTargetProviderListId(data.targetProviderListId);
        }
        if (data.exitIntent) {
          setExitIntent((prev) => ({ ...prev, ...data.exitIntent }));
        }
        if (data.vipEscalation) {
          setVipEscalation((prev) => ({ ...prev, ...data.vipEscalation }));
        }
        if (data.objectionPlaybook) {
          setObjectionPlaybook((prev) => ({ ...prev, ...data.objectionPlaybook }));
        }
      } else {
        setSalesPrompt(DEFAULT_SALES_PROMPT);
      }
    } catch (error) {
      logger.error("Error fetching sales prompt:", error);
      setSalesPrompt(DEFAULT_SALES_PROMPT);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);

    try {
      const payload = {
        salesPrompt,
        profileContext,
        masterAssets: {
          ...mediaAssets,
          video: mediaAssets.videos?.[0]
            ? { url: mediaAssets.videos[0].url, description: mediaAssets.videos[0].description }
            : mediaAssets.video,
        },
        followUpSequence,
        safetyMessageCap,
        contactCapturePolicy,
        targetAudienceListId,
        emailConnectorId,
        targetProviderListId,
        exitIntent,
        vipEscalation,
        objectionPlaybook,
      };

      const response = await fetch("/api/company/sales-prompt", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || "Failed to update global sales settings");
      }

      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 1800);
      toast.success(
        "Sales Settings Saved",
        "Your Master AI Sales Prompt and Objection Playbook have been updated successfully."
      );
    } catch (error: any) {
      logger.error("Save error:", error);
      toast.error("Failed to save settings", error.message || "Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const toggleAccordion = (key: string) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleFileUpload = async (file: File, folder: string, onUploaded: (url: string) => void) => {
    setIsUploading(folder);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", folder);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        throw new Error("Upload failed");
      }

      const data = await res.json();
      if (data.url) {
        onUploaded(data.url);
        setJustSaved(true);
      setTimeout(() => setJustSaved(false), 1800);
      toast.success("File uploaded", `${file.name} uploaded successfully.`);
      }
    } catch (err: any) {
      toast.error("Upload failed", err.message || "Could not upload file.");
    } finally {
      setIsUploading(null);
    }
  };

  const handleSimulatorSend = async () => {
    if (!simulatorInput.trim() || isSimulatorTyping) return;

    const userText = simulatorInput.trim();
    const currentMessages = simulatorMessages;

    setSimulatorMessages((prev) => [
      ...prev,
      { sender: "user", text: userText, time: "Just now" },
    ]);
    setSimulatorInput("");
    setIsSimulatorTyping(true);

    try {
      const history = currentMessages.map((m) => ({
        role: m.sender === "user" ? ("user" as const) : ("assistant" as const),
        content: m.text,
      }));

      const draftSettings = {
        salesPrompt,
        profileContext,
        masterAssets: mediaAssets,
        followUpSequence,
        safetyMessageCap,
        contactCapturePolicy,
        targetAudienceListId,
        emailConnectorId,
        targetProviderListId,
        exitIntent,
        vipEscalation,
        objectionPlaybook,
      };

      const res = await fetch("/api/company/sales-prompt/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userText,
          history,
          draftSettings,
        }),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.message || `Simulation failed (${res.status})`);
      }

      const data = await res.json();
      const reply = data.reply || "No reply generated.";

      if (data.telemetry) {
        setSimTelemetry({
          activeSetup: data.telemetry.activeSetup || "Global Sales Prompt",
          detectedIntent: data.telemetry.detectedIntent || "General Inbound",
          deployedLink: data.telemetry.deployedLink || "",
          recommendedRoute: data.telemetry.recommendedRoute || "Continue Autonomous DM",
          appliedPlaybook: data.telemetry.appliedPlaybook || "Standard Qualification Directive",
        });
      }

      setSimulatorMessages((prev) => [
        ...prev,
        { sender: "ai", text: reply, time: "Just now" },
      ]);
    } catch (err: any) {
      toast.error("Simulator Error", err.message || "Could not simulate message.");
      setSimulatorMessages((prev) => [
        ...prev,
        { sender: "ai", text: `⚠️ Error: ${err.message || "Failed to generate reply."}`, time: "Just now" },
      ]);
    } finally {
      setIsSimulatorTyping(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm font-medium text-slate-500 py-12 justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
        <span>Loading AI Sales Configuration Hub...</span>
      </div>
    );
  }

  const charCount = salesPrompt.length;
  const isOptimalLength = charCount >= 500 && charCount <= 2500;

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900 tracking-tight font-display">
              Global AI Sales Prompt & Configuration Hub
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Define the master voice, sales approach, media assets, follow-up cadence, and core boundaries for your autonomous AI sales agent.
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleSave()}
          disabled={isSaving}
          className="t-btn-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-blue-400/50 disabled:opacity-60 cursor-pointer self-start sm:self-auto shrink-0"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : justSaved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          <span>{isSaving ? "Saving Settings..." : "Save Sales Settings"}</span>
        </button>
      </div>

      {/* Feature 7-10: Subsystem Navigation Tabs with shared-element sliding pill */}
      <div className="seg-track relative p-1 inline-flex flex-nowrap overflow-x-auto max-w-full no-scrollbar">
        {[
          { id: "prompt", label: "Prompt & Voice", icon: Sparkles },
          { id: "assets", label: "Master Asset Library", icon: ImageIcon },
          { id: "handoff", label: "Exit & VIP Escalation", icon: ShieldAlert },
          { id: "objections", label: "Objection Playbook", icon: HelpCircle, badge: `${objectionPlaybook.items?.length || 0}` },
          { id: "simulator", label: "Sandbox Simulator", icon: Bot },
        ].map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`relative flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-400/50 ${
                isActive
                  ? "text-blue-700"
                  : "text-slate-600 hover:text-blue-700/80"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="sales-prompt-subtab-pill"
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.06),0_2px_8px_-2px_rgba(29,78,216,0.12)] ring-1 ring-blue-700/15"
                />
              )}
              <Icon className={`relative z-10 w-3.5 h-3.5 ${isActive ? "text-blue-600" : "text-slate-500"}`} />
              <span className="relative z-10">{t.label}</span>
              {t.badge && (
                <span
                  className={`relative z-10 px-1.5 py-0.5 rounded-full text-[9px] font-bold tnum ${
                    isActive ? "bg-blue-100 text-blue-700" : "bg-slate-200/80 text-slate-700"
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -2 }}
          transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
        >
      {activeTab === "prompt" && (
        <PromptVoiceTab
          salesPrompt={salesPrompt}
          setSalesPrompt={setSalesPrompt}
          profileContext={profileContext}
          setProfileContext={setProfileContext}
          followUpSequence={followUpSequence}
          setFollowUpSequence={setFollowUpSequence}
          safetyMessageCap={safetyMessageCap}
          setSafetyMessageCap={setSafetyMessageCap}
          contactCapturePolicy={contactCapturePolicy}
          setContactCapturePolicy={setContactCapturePolicy}
          availableAudienceLists={availableAudienceLists}
          targetAudienceListId={targetAudienceListId}
          setTargetAudienceListId={setTargetAudienceListId}
          emailConnectorId={emailConnectorId}
          setEmailConnectorId={setEmailConnectorId}
          targetProviderListId={targetProviderListId}
          setTargetProviderListId={setTargetProviderListId}
        />
      )}

      {activeTab === "assets" && (
        <MasterAssetLibraryTab
          mediaAssets={mediaAssets}
          setMediaAssets={setMediaAssets}
          expandedSections={expandedSections}
          toggleAccordion={toggleAccordion}
          handleFileUpload={handleFileUpload}
          isUploading={isUploading}
        />
      )}

      {activeTab === "handoff" && (
        <ExitVipEscalationTab
          exitIntent={exitIntent}
          setExitIntent={setExitIntent}
          vipEscalation={vipEscalation}
          setVipEscalation={setVipEscalation}
          newKeywordInput={newKeywordInput}
          setNewKeywordInput={setNewKeywordInput}
          newVipKeywordInput={newVipKeywordInput}
          setNewVipKeywordInput={setNewVipKeywordInput}
          availableStages={availableStages}
          availableTags={availableTags}
        />
      )}

      {activeTab === "objections" && (
        <ObjectionPlaybookTab
          objectionPlaybook={objectionPlaybook}
          setObjectionPlaybook={setObjectionPlaybook}
          activeObjectionCategory={activeObjectionCategory}
          setActiveObjectionCategory={setActiveObjectionCategory}
          objectionSearchQuery={objectionSearchQuery}
          setObjectionSearchQuery={setObjectionSearchQuery}
        />
      )}

      {activeTab === "simulator" && (
        <SandboxSimulatorTab
          simulatorMessages={simulatorMessages}
          setSimulatorMessages={setSimulatorMessages}
          simulatorInput={simulatorInput}
          setSimulatorInput={setSimulatorInput}
          isSimulatorTyping={isSimulatorTyping}
          handleSimulatorSend={handleSimulatorSend}
          simTelemetry={simTelemetry}
        />
      )}
        </motion.div>
      </AnimatePresence>

      {/* Save Button Footer */}
      <div className="flex justify-end pt-2 pb-8">
        <button
          type="button"
          onClick={() => handleSave()}
          disabled={isSaving}
          className="t-btn-primary inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-blue-400/50 disabled:opacity-60 cursor-pointer"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : justSaved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          <span>{isSaving ? "Saving Settings..." : "Save Sales Prompt & Asset Library"}</span>
        </button>
      </div>
    </div>
  );
}

