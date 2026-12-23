"use client";

import React, { useState, useEffect } from "react";
import { Mail, RefreshCw } from "lucide-react";
import { EmailConnectorDto, EmailProviderKey } from "@instance/types";
import EmailProviderGallery from "./EmailProviderGallery";
import EmailProviderDrawer from "./EmailProviderDrawer";

export default function EmailConnectorsSettings() {
  const [connectors, setConnectors] = useState<EmailConnectorDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Drawer state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerProviderKey, setDrawerProviderKey] = useState<EmailProviderKey>("klaviyo");
  const [drawerExistingConnector, setDrawerExistingConnector] = useState<EmailConnectorDto | undefined>(undefined);

  const loadConnectors = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/email-connectors");
      if (res.ok) {
        const data = await res.json();
        setConnectors(Array.isArray(data) ? data : []);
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

  const handleOpenDrawer = (providerKey: EmailProviderKey, connector?: EmailConnectorDto) => {
    setDrawerProviderKey(providerKey);
    setDrawerExistingConnector(connector);
    setIsDrawerOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Info */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 bg-gradient-to-r from-blue-50/50 via-slate-50 to-indigo-50/30 rounded-2xl shadow-[0_0_0_1px_rgba(37,99,235,0.12),0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-[0_1px_2px_rgba(37,99,235,0.3)]">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">Email Marketing & CRM Sync</h2>
            <p className="text-xs text-slate-500">
              Directly push captured leads into Klaviyo, Mailchimp, Kit, Flodesk, or ActiveCampaign.
            </p>
          </div>
        </div>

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
          <span>Refresh</span>
        </button>
      </div>

      {/* Gallery of Providers */}
      <EmailProviderGallery
        connectors={connectors}
        onOpenDrawer={handleOpenDrawer}
      />

      {/* Drawer */}
      <EmailProviderDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        providerKey={drawerProviderKey}
        existingConnector={drawerExistingConnector}
        onSaved={loadConnectors}
      />
    </div>
  );
}
