"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/lib/toast";

interface WebhookItem {
  id: string;
  url: string;
  description: string | null;
  events: string[];
  displaySecret: string;
  isActive: boolean;
  lastTriggeredAt: string | null;
  createdAt: string;
}

const AVAILABLE_EVENTS = [
  { id: "contact.info_captured", labelKey: "events.contactInfoCaptured" },
  { id: "message.received", labelKey: "events.messageReceived" },
  { id: "lead.qualified", labelKey: "events.leadQualified" },
  { id: "post.scheduled", labelKey: "events.postScheduled" },
  { id: "post.published", labelKey: "events.postPublished" },
  { id: "automation.triggered", labelKey: "events.automationTriggered" },
  { id: "conversation.assigned", labelKey: "events.conversationAssigned" },
  { id: "bio_link.lead_captured", labelKey: "events.bioLinkLeadCaptured" },
];

export default function WebhooksSettings() {
  const t = useTranslations("settings.webhooks");
  const [webhooks, setWebhooks] = useState<WebhookItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [createdSecret, setCreatedSecret] = useState<{ url: string; secret: string } | null>(null);

  // Form State
  const [newUrl, setNewUrl] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [selectedEvents, setSelectedEvents] = useState<string[]>([
    "contact.info_captured",
    "message.received",
    "lead.qualified",
    "post.scheduled",
    "post.published",
    "automation.triggered",
    "conversation.assigned",
    "bio_link.lead_captured",
  ]);

  useEffect(() => {
    fetchWebhooks();
  }, []);

  const fetchWebhooks = async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/webhooks");
      if (res.ok) {
        const json = await res.json();
        setWebhooks(json.data || []);
      }
    } catch {
      toast.error(t("errors.fetchFailed"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim()) return;

    try {
      setIsCreating(true);
      const res = await fetch("/api/webhooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: newUrl.trim(),
          description: newDesc.trim() || undefined,
          events: selectedEvents.length > 0 ? selectedEvents : undefined,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || t("errors.createFailed"));
      }

      const json = await res.json();
      setCreatedSecret({
        url: json.data.url,
        secret: json.data.secret,
      });

      setNewUrl("");
      setNewDesc("");
      setIsModalOpen(false);
      fetchWebhooks();
      toast.success(t("success.created"));
    } catch (err: any) {
      toast.error(err.message || t("errors.createFailed"));
    } finally {
      setIsCreating(false);
    }
  };

  const handleTestWebhook = async (id: string) => {
    try {
      setTestingId(id);
      const res = await fetch(`/api/webhooks/${id}/test`, {
        method: "POST",
      });

      const json = await res.json();
      const result = json.data;

      if (res.ok && result.success) {
        toast.success(result.message || "Webhook delivered successfully!");
        fetchWebhooks();
      } else {
        toast.error(result.message || t("errors.testFailed"));
      }
    } catch (err: any) {
      toast.error(err.message || t("errors.testFailed"));
    } finally {
      setTestingId(null);
    }
  };

  const handleDeleteWebhook = async (id: string) => {
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/webhooks/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error(t("errors.deleteFailed"));
      }

      setWebhooks((prev) => prev.filter((w) => w.id !== id));
      setDeleteConfirmId(null);
      toast.success(t("success.deleted"));
    } catch {
      toast.error(t("errors.deleteFailed"));
    } finally {
      setIsDeleting(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success(t("copied"));
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleEvent = (eventId: string) => {
    setSelectedEvents((prev) =>
      prev.includes(eventId) ? prev.filter((e) => e !== eventId) : [...prev, eventId],
    );
  };

  const toggleAllEvents = () => {
    if (selectedEvents.length === AVAILABLE_EVENTS.length) {
      setSelectedEvents([]);
    } else {
      setSelectedEvents(AVAILABLE_EVENTS.map((e) => e.id));
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/70">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight font-display">
            {t("title")}
          </h2>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
            {t("subtitle")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg shadow-sm transition-all cursor-pointer whitespace-nowrap"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          {t("actions.createNew")}
        </button>
      </div>

      {/* Freshly Generated Secret Alert (Shown Once) */}
      {createdSecret && (
        <div className="p-5 rounded-xl bg-emerald-50/80 border border-emerald-200 shadow-sm space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </span>
              <h3 className="text-sm font-semibold text-emerald-900 font-display">
                {t("newWebhookAlert.title")}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setCreatedSecret(null)}
              className="text-xs text-emerald-700 hover:text-emerald-900 cursor-pointer font-medium"
            >
              {t("newWebhookAlert.dismiss")}
            </button>
          </div>
          <p className="text-xs text-emerald-700 leading-relaxed">
            {t("newWebhookAlert.warning")}
          </p>
          <div className="flex items-center gap-2 bg-white/90 border border-emerald-300/80 rounded-lg p-2 font-mono text-xs text-slate-800 select-all overflow-x-auto">
            <span className="flex-1 break-all">{createdSecret.secret}</span>
            <button
              type="button"
              onClick={() => copyToClipboard(createdSecret.secret, "created-secret")}
              className="px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              {copiedId === "created-secret" ? t("actions.copied") : t("actions.copy")}
            </button>
          </div>
        </div>
      )}

      {/* Webhooks Table */}
      <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {t("table.header")}
          </h3>
          <span className="text-xs text-slate-400 font-medium">
            {t("table.count", { count: webhooks.length })}
          </span>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            {t("loading")}
          </div>
        ) : webhooks.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-100 text-slate-400">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-slate-600">
              {t("table.empty")}
            </p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {t("table.emptySub")}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {webhooks.map((w) => (
              <div
                key={w.id}
                className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4 hover:bg-slate-50/50 transition-colors"
              >
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-slate-900 font-mono break-all">
                      {w.url}
                    </span>
                    {w.description && (
                      <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded font-sans">
                        {w.description}
                      </span>
                    )}
                  </div>

                  {/* Event Badges */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {w.events.map((ev) => (
                      <span
                        key={ev}
                        className="text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200/60 px-2 py-0.5 rounded-md"
                      >
                        {ev}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-400 pt-1">
                    <span>
                      {t("table.secret")}: <code className="font-mono text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">{w.displaySecret}</code>
                    </span>
                    <span>•</span>
                    <span>
                      {t("table.lastTriggered")}: {w.lastTriggeredAt ? new Date(w.lastTriggeredAt).toLocaleString() : t("table.neverTriggered")}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  {/* Test Ping Button */}
                  <button
                    type="button"
                    onClick={() => handleTestWebhook(w.id)}
                    disabled={testingId === w.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-200/80 rounded-lg shadow-xs transition-all cursor-pointer disabled:opacity-50"
                  >
                    <svg
                      className={`w-3.5 h-3.5 text-blue-600 ${testingId === w.id ? "animate-spin" : ""}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13 10V3L4 14h7v7l9-11h-7z"
                      />
                    </svg>
                    {testingId === w.id ? t("actions.testing") : t("actions.test")}
                  </button>

                  {/* Delete Webhook Button */}
                  {deleteConfirmId === w.id ? (
                    <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-2 py-1 rounded-lg">
                      <span className="text-xs text-rose-700 font-medium">
                        {t("actions.confirmDelete")}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteWebhook(w.id)}
                        disabled={isDeleting}
                        className="text-xs font-bold text-rose-600 hover:text-rose-800 px-1.5 py-0.5 cursor-pointer"
                      >
                        {isDeleting ? "..." : t("actions.yes")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(null)}
                        className="text-xs text-slate-500 hover:text-slate-700 px-1.5 py-0.5 cursor-pointer"
                      >
                        {t("actions.cancel")}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmId(w.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                      title={t("actions.delete")}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Webhook Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-900 font-display">
                {t("modal.title")}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleCreateWebhook} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t("modal.urlLabel")}
                </label>
                <input
                  type="url"
                  required
                  placeholder={t("modal.urlPlaceholder")}
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  {t("modal.urlHelp")}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t("modal.descLabel")}
                </label>
                <input
                  type="text"
                  placeholder={t("modal.descPlaceholder")}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              {/* Subscribed Events Checkboxes */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-slate-700">
                    {t("modal.eventsLabel")}
                  </label>
                  <button
                    type="button"
                    onClick={toggleAllEvents}
                    className="text-[11px] font-medium text-blue-600 hover:text-blue-800 cursor-pointer"
                  >
                    {selectedEvents.length === AVAILABLE_EVENTS.length
                      ? t("modal.deselectAll")
                      : t("modal.selectAll")}
                  </button>
                </div>

                <div className="space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                  {AVAILABLE_EVENTS.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer hover:text-slate-900"
                    >
                      <input
                        type="checkbox"
                        checked={selectedEvents.includes(item.id)}
                        onChange={() => toggleEvent(item.id)}
                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4 cursor-pointer"
                      />
                      <span className="font-medium">{t(item.labelKey as any)}</span>
                      <code className="text-[10px] text-slate-400 font-mono ml-auto">{item.id}</code>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  {t("actions.cancel")}
                </button>
                <button
                  type="submit"
                  disabled={isCreating || !newUrl.trim() || selectedEvents.length === 0}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm transition-all cursor-pointer"
                >
                  {isCreating ? t("modal.creating") : t("modal.submit")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
