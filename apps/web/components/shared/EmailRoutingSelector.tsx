"use client";

import React, { useState, useEffect } from "react";
import { Mail, Layers, Tag, Loader2, Sparkles } from "lucide-react";
import { EmailConnectorDto, EmailRemoteList, EmailProviderKey } from "@instance/types";
import { TactileSelect } from "@/components/ui/TactileSelect";

export interface EmailRoutingConfig {
  targetAudienceListId?: string | null;
  emailConnectorId?: string | null;
  targetProviderListId?: string | null;
}

interface EmailRoutingSelectorProps {
  value: EmailRoutingConfig;
  onChange: (patch: Partial<EmailRoutingConfig>) => void;
  title?: string;
  description?: string;
  compact?: boolean;
}

export function EmailRoutingSelector({
  value,
  onChange,
  title = "Email Marketing & Audience Routing",
  description = "Configure where captured leads are stored locally and which connected email provider they sync to.",
  compact = false,
}: EmailRoutingSelectorProps) {
  const [connectors, setConnectors] = useState<EmailConnectorDto[]>([]);
  const [audienceLists, setAudienceLists] = useState<Array<{ id: string; name: string }>>([]);
  const [remoteLists, setRemoteLists] = useState<EmailRemoteList[]>([]);
  const [isLoadingLists, setIsLoadingLists] = useState<boolean>(false);
  const [loadingInitial, setLoadingInitial] = useState<boolean>(true);

  // 1. Fetch connected email connectors & internal audience lists
  useEffect(() => {
    let isMounted = true;
    Promise.all([
      fetch("/api/email-connectors")
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []),
      fetch("/api/audience-lists")
        .then((r) => (r.ok ? r.json() : { lists: [] }))
        .catch(() => ({ lists: [] })),
    ]).then(([connData, audData]) => {
      if (!isMounted) return;
      setConnectors(Array.isArray(connData) ? connData : []);
      const lists = Array.isArray(audData?.lists)
        ? audData.lists
        : Array.isArray(audData)
        ? audData
        : [];
      setAudienceLists(lists);
      setLoadingInitial(false);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Dynamically fetch remote lists/tags whenever a connector is selected
  useEffect(() => {
    if (!value.emailConnectorId) {
      setRemoteLists([]);
      setIsLoadingLists(false);
      return;
    }

    let isMounted = true;
    setIsLoadingLists(true);
    fetch(`/api/email-connectors/${value.emailConnectorId}/lists`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (!isMounted) return;
        setRemoteLists(Array.isArray(data) ? data : []);
      })
      .catch(() => {
        if (isMounted) setRemoteLists([]);
      })
      .finally(() => {
        if (isMounted) setIsLoadingLists(false);
      });

    return () => {
      isMounted = false;
    };
  }, [value.emailConnectorId]);

  const selectedConnector = connectors.find((c) => c.id === value.emailConnectorId);
  const providerKey = (selectedConnector?.providerKey || "") as EmailProviderKey;

  // Determine user friendly label for the remote entity based on provider
  const getRemoteListLabel = () => {
    switch (providerKey) {
      case "kit":
        return "Kit Target Tag or Form";
      case "flodesk":
        return "Flodesk Target Segment";
      case "mailchimp":
        return "Mailchimp Audience";
      case "klaviyo":
        return "Klaviyo List";
      case "activecampaign":
        return "ActiveCampaign List";
      default:
        return "Target Remote List or Tag";
    }
  };

  const getRemotePlaceholder = () => {
    switch (providerKey) {
      case "kit":
        return "Select a Kit Tag or Form...";
      case "flodesk":
        return "Select a Flodesk Segment...";
      case "mailchimp":
        return "Select a Mailchimp Audience...";
      case "klaviyo":
        return "Select a Klaviyo List...";
      case "activecampaign":
        return "Select an ActiveCampaign List...";
      default:
        return "Select remote list or tag...";
    }
  };

  if (loadingInitial) {
    return (
      <div className="flex items-center gap-2 p-3 text-xs text-slate-500 rounded-xl bg-slate-50/70 border border-slate-100">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
        <span>Loading email marketing options...</span>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-slate-200/80 bg-slate-50/70 ${
        compact ? "p-3 space-y-3" : "p-4 space-y-4"
      }`}
    >
      <div>
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-blue-600 shrink-0" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
            {title}
          </h4>
        </div>
        {description && (
          <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
            {description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
        {/* Local Audience List */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
            <Layers className="w-3.5 h-3.5 text-slate-500" />
            <span>Local Audience List (CRM)</span>
          </label>
          <TactileSelect
            className="w-full"
            value={value.targetAudienceListId || ""}
            options={[
              { value: "", label: "General Inbound (Default)" },
              ...audienceLists.map((list) => ({
                value: list.id,
                label: list.name,
              })),
            ]}
            onChange={(val) => onChange({ targetAudienceListId: val || null })}
          />
          <p className="text-[10px] text-slate-400 mt-1">
            Always saved securely in your internal CRM database.
          </p>
        </div>

        {/* Third-Party Email Provider */}
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
            <Sparkles className="w-3.5 h-3.5 text-blue-500" />
            <span>Sync to Email Provider</span>
          </label>
          <TactileSelect
            className="w-full"
            value={value.emailConnectorId || ""}
            options={[
              { value: "", label: "None (Local CRM Only)" },
              ...connectors.map((conn) => ({
                value: conn.id,
                label: `${conn.name || conn.providerKey} (${conn.providerKey.toUpperCase()})${
                  conn.isDefault ? " [Default]" : ""
                }`,
              })),
            ]}
            onChange={(val) =>
              onChange({
                emailConnectorId: val || null,
                targetProviderListId: null, // Reset remote list when changing provider
              })
            }
          />
          <p className="text-[10px] text-slate-400 mt-1">
            Simultaneous direct push via live provider API.
          </p>
        </div>
      </div>

      {/* Dynamic Remote List / Tag / Segment Picker */}
      {value.emailConnectorId && (
        <div className="pt-2 border-t border-slate-200/60">
          <div className="flex items-center justify-between mb-1">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Tag className="w-3.5 h-3.5 text-indigo-500" />
              <span>{getRemoteListLabel()}</span>
            </label>
            {isLoadingLists && (
              <div className="flex items-center gap-1 text-[10px] text-slate-400">
                <Loader2 className="w-3 h-3 animate-spin text-blue-500" />
                <span>Loading live from {selectedConnector?.providerKey}...</span>
              </div>
            )}
          </div>

          {remoteLists.length > 0 ? (
            <TactileSelect
              className="w-full"
              value={value.targetProviderListId || ""}
              options={[
                { value: "", label: getRemotePlaceholder() },
                ...remoteLists.map((item) => ({
                  value: item.id,
                  label: `${item.name}${item.type ? ` (${item.type})` : ""}${
                    item.memberCount !== undefined ? ` [${item.memberCount}]` : ""
                  }`,
                })),
              ]}
              onChange={(val) => onChange({ targetProviderListId: val || null })}
            />
          ) : (
            <div className="space-y-1">
              <input
                type="text"
                value={value.targetProviderListId || ""}
                onChange={(e) =>
                  onChange({ targetProviderListId: e.target.value || null })
                }
                placeholder="Optional tag name or list ID"
                className="w-full text-xs rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-none font-mono"
              />
              <p className="text-[10px] text-slate-400">
                {isLoadingLists
                  ? "Contacting provider API..."
                  : "No remote lists returned or custom tag ID allowed. Enter specific tag name or ID."}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
