"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import { canInviteUsers } from "@/lib/utils/roles";
import { logger } from "@/lib/logger";
import { toast } from "@/lib/toast";
import { Check, Copy, Loader2, Minus, Plus, X, CheckCircle2, Info, Trash2 } from "lucide-react";
import { TactileSelect } from "@/components/ui/TactileSelect";

interface TeamMember {
  id: string;
  name: string | null;
  email: string;
  role: string;
}

interface RoleManagementProps {
  userRole?: string;
}

export default function RoleManagement({ userRole }: RoleManagementProps = {}) {
  const t = useTranslations("settings.roles");
  const { data: session } = useSession();
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteData, setInviteData] = useState({
    name: "",
    email: "",
    role: "VIEWER" as "ADMIN" | "MAINTAINER" | "VIEWER",
  });
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [justCopied, setJustCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [restrictMaintainer, setRestrictMaintainer] = useState(false);
  const [savingStrictMode, setSavingStrictMode] = useState(false);
  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null);

  useEffect(() => {
    fetchTeamMembers();
    fetchTeamSettings();
  }, []);

  const fetchTeamSettings = async () => {
    try {
      const res = await fetch("/api/team/settings");
      if (res.ok) {
        const data = await res.json();
        setRestrictMaintainer(Boolean(data?.restrictMaintainerToAssigned));
      }
    } catch (error) {
      logger.error("Error fetching team settings:", error);
    }
  };

  const handleToggleStrictMode = async () => {
    const nextVal = !restrictMaintainer;
    setSavingStrictMode(true);
    try {
      const res = await fetch("/api/team/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restrictMaintainerToAssigned: nextVal }),
      });
      if (!res.ok) throw new Error("Failed to update setting");
      setRestrictMaintainer(nextVal);
      toast.success(nextVal ? t("strictModeEnabledToast") : t("strictModeDisabledToast"));
    } catch (error: any) {
      toast.error("Update failed", error.message || "Could not update Strict Mode.");
    } finally {
      setSavingStrictMode(false);
    }
  };

  const handleRoleChange = async (memberId: string, role: "ADMIN" | "MAINTAINER" | "VIEWER") => {
    setUpdatingMemberId(memberId);
    try {
      const res = await fetch(`/api/team/${memberId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to update role");
      }
      setTeamMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, role } : m)));
      toast.success(t("roleUpdated"));
    } catch (error: any) {
      toast.error("Role update failed", error.message || "Could not update role.");
    } finally {
      setUpdatingMemberId(null);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!window.confirm(t("removeConfirm"))) return;
    setUpdatingMemberId(memberId);
    try {
      const res = await fetch(`/api/team/${memberId}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to remove member");
      }
      setTeamMembers((prev) => prev.filter((m) => m.id !== memberId));
      toast.success(t("memberRemoved"));
    } catch (error: any) {
      toast.error("Remove failed", error.message || "Could not remove member.");
    } finally {
      setUpdatingMemberId(null);
    }
  };

  const fetchTeamMembers = async () => {
    try {
      const response = await fetch("/api/team");
      if (response.ok) {
        const data = await response.json();
        setTeamMembers(data);
      }
    } catch (error) {
      logger.error("Error fetching team members:", error);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inviteData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create invitation");
      }

      const data = await response.json();
      const baseUrl = window.location.origin;
      setInviteLink(`${baseUrl}/invite/${data.token}`);
      setInviteData({ name: "", email: "", role: "VIEWER" });
      fetchTeamMembers(); // Refresh team list
    } catch (error: any) {
      logger.error("Invite error:", error);
      toast.error("Failed to create invitation", error.message || "Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const copyInviteLink = () => {
    if (inviteLink) {
      navigator.clipboard.writeText(inviteLink);
      setJustCopied(true);
      setTimeout(() => setJustCopied(false), 1800);
      toast.success(t("modal.copy"), t("modal.copied"));
    }
  };

  useEffect(() => {
    if (!showInviteModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowInviteModal(false);
        setInviteLink(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [showInviteModal]);

  const effectiveRole = (userRole as any) || (session?.user as any)?.role;
  const canInvite = canInviteUsers(effectiveRole);
  const currentUserId = (session?.user as any)?.id;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200/60 gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight font-display">{t("title")}</h2>
          <p className="text-xs text-slate-500 mt-1">{t("subtitle")}</p>
        </div>
        {canInvite && (
          <button
            type="button"
            onClick={() => setShowInviteModal(true)}
            className="t-btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer self-start sm:self-auto outline-none focus-visible:ring-3 focus-visible:ring-blue-400/50"
          >
            <Plus className="w-4 h-4" />
            <span>{t("inviteMember")}</span>
          </button>
        )}
      </div>

      {/* Team Members List (Wharf style) */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {t("workspaceMembers", { count: teamMembers.length })}
        </h3>
        <div className="glass-panel overflow-hidden border border-slate-200/80">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/70 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-5 py-3">{t("tableMember")}</th>
                  <th className="px-5 py-3">{t("tableEmail")}</th>
                  <th className="px-5 py-3">{t("tableAccessLevel")}</th>
                  <th className="px-5 py-3 text-right">{t("tableStatus")}</th>
                  {canInvite && <th className="px-5 py-3 text-right">{t("tableActions")}</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white/70">
                {teamMembers.length === 0 ? (
                  <tr>
                    <td colSpan={canInvite ? 5 : 4} className="px-6 py-10 text-center text-xs text-slate-400">
                      {t("noMembers")}
                    </td>
                  </tr>
                ) : (
                  teamMembers.map((member) => {
                    const canEditMember = canInvite && member.role !== "OWNER" && member.id !== currentUserId;
                    return (
                      <tr key={member.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-2xs">
                              {member.name?.charAt(0).toUpperCase() || member.email.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-xs sm:text-sm font-semibold text-slate-900">
                              {member.name || t("workspaceUser")}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600 font-mono">
                          {member.email}
                        </td>
                        <td className="px-5 py-3.5">
                          {canEditMember ? (
                            <div className={updatingMemberId === member.id ? "opacity-50 pointer-events-none" : ""}>
                              <TactileSelect
                                className="w-36"
                                value={member.role as "ADMIN" | "MAINTAINER" | "VIEWER"}
                                options={[
                                  { value: "ADMIN", label: "ADMIN" },
                                  { value: "MAINTAINER", label: "MAINTAINER" },
                                  { value: "VIEWER", label: "VIEWER" },
                                ]}
                                onChange={(val) => handleRoleChange(member.id, val)}
                              />
                            </div>
                          ) : (
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider border ${member.role === 'ADMIN'
                              ? "bg-purple-50 text-purple-700 border-purple-200/60"
                              : member.role === 'MAINTAINER'
                                ? "bg-blue-50 text-blue-700 border-blue-200/60"
                                : member.role === 'OWNER'
                                  ? "bg-amber-50 text-amber-700 border-amber-200/60"
                                  : "bg-slate-100 text-slate-600 border-slate-200/60"
                              }`}>
                              {member.role}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> {t("active")}
                          </span>
                        </td>
                        {canInvite && (
                          <td className="px-5 py-3.5 text-right">
                            {canEditMember && (
                              <button
                                type="button"
                                disabled={updatingMemberId === member.id}
                                onClick={() => handleRemoveMember(member.id)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
                                title={t("removeMember")}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Maintainer Strict Mode Card (White BG + Info Icon Hover Tooltip) */}
      <div className="t-card p-4 sm:p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-semibold text-slate-900">
            {t("strictModeLabel")}
          </span>
          <div className="relative group inline-flex items-center">
            <button
              type="button"
              aria-label={t("strictModeTitle")}
              className="text-slate-400 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/50 p-1 rounded-full transition-colors cursor-pointer"
            >
              <Info className="w-4 h-4" />
            </button>
            <div className="pointer-events-none opacity-0 translate-y-1 scale-[0.98] group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100 group-focus-within:opacity-100 group-focus-within:translate-y-0 group-focus-within:scale-100 transition-all duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-72 rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_12px_28px_-8px_rgba(0,0,0,0.16),0_2px_6px_rgba(0,0,0,0.04)] p-3 text-[11.5px] leading-relaxed text-slate-600 z-30">
              <p className="font-semibold text-slate-900 mb-1">{t("strictModeTitle")}</p>
              <p>{t("strictModeTooltip")}</p>
            </div>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={restrictMaintainer}
          disabled={!canInvite || savingStrictMode}
          onClick={handleToggleStrictMode}
          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-blue-400/50 disabled:opacity-50 disabled:cursor-not-allowed ${restrictMaintainer ? "bg-blue-600" : "bg-slate-900/12"
            }`}
        >
          <motion.span
            layout
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
            className={`h-4 w-4 rounded-full bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.12)] ${restrictMaintainer ? "ml-auto" : "mr-auto"
              }`}
          />
        </button>
      </div>

      {/* Wharf Style Role Permissions Matrix */}
      <div className="space-y-3 pt-2">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {t("matrixTitle")}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">{t("matrixSubtitle")}</p>
        </div>
        <div className="glass-panel overflow-hidden border border-slate-200/80">
          <table className="min-w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200/70 bg-slate-50/70 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-5 py-3">{t("capability")}</th>
                <th className="px-4 py-3 text-center">{t("admin")}</th>
                <th className="px-4 py-3 text-center">{t("maintainer")}</th>
                <th className="px-4 py-3 text-center">{t("viewer")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white/70">
              {[
                { name: t("capabilities.viewLeads"), admin: true, maintainer: true, viewer: true },
                { name: t("capabilities.exportCsv"), admin: true, maintainer: true, viewer: false },
                { name: t("capabilities.executeDms"), admin: true, maintainer: true, viewer: false },
                { name: t("capabilities.configureAi"), admin: true, maintainer: true, viewer: false },
                { name: t("capabilities.inviteTeam"), admin: true, maintainer: false, viewer: false },
                { name: t("capabilities.connectChannels"), admin: true, maintainer: false, viewer: false },
              ].map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/50">
                  <td className="px-5 py-3 font-medium text-slate-700">{row.name}</td>
                  <td className="px-4 py-3 text-center">
                    {row.admin ? (
                      <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                    ) : (
                      <Minus className="w-4 h-4 text-slate-300 mx-auto" />
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {row.maintainer ? (
                      <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                    ) : (
                      <Minus className="w-4 h-4 text-slate-300 mx-auto" />
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {row.viewer ? (
                      <Check className="w-4 h-4 text-emerald-600 mx-auto" />
                    ) : (
                      <Minus className="w-4 h-4 text-slate-300 mx-auto" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invite Modal */}
      <AnimatePresence>
        {showInviteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => { setShowInviteModal(false); setInviteLink(null); }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-xs p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-white p-6 sm:p-7 shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_20px_50px_-16px_rgba(0,0,0,0.22),0_2px_6px_rgba(0,0,0,0.06)]"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-5">
                <h3 className="text-lg font-bold text-slate-900 font-display">{t("modal.title")}</h3>
                <button
                  type="button"
                  aria-label="Close modal"
                  onClick={() => { setShowInviteModal(false); setInviteLink(null); }}
                  className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 p-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {inviteLink ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200/60 p-3 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{t("modal.linkGenerated")}</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={inviteLink}
                      readOnly
                      className="t-input flex-1 bg-slate-50 px-3.5 py-2 text-xs font-mono text-slate-800"
                    />
                    <button
                      type="button"
                      onClick={copyInviteLink}
                      className="t-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold cursor-pointer shrink-0 outline-none focus-visible:ring-3 focus-visible:ring-blue-400/50"
                    >
                      {justCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{t("modal.copy")}</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setShowInviteModal(false); setInviteLink(null); }}
                    className="t-btn-outline w-full py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    {t("modal.done")}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleInvite} className="space-y-4 text-left">
                  <div>
                    <label htmlFor="name" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      {t("modal.memberName")}
                    </label>
                    <input
                      id="name"
                      type="text"
                      value={inviteData.name}
                      onChange={(e) => setInviteData({ ...inviteData, name: e.target.value })}
                      className="t-input w-full px-3.5 py-2.5 text-xs sm:text-sm placeholder-slate-400"
                      placeholder={t("modal.namePlaceholder")}
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      {t("modal.emailAddress")} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      value={inviteData.email}
                      onChange={(e) => setInviteData({ ...inviteData, email: e.target.value })}
                      className="t-input w-full px-3.5 py-2.5 text-xs sm:text-sm placeholder-slate-400"
                      placeholder={t("modal.emailPlaceholder")}
                    />
                  </div>
                  <div>
                    <label htmlFor="role" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      {t("modal.rolePermission")} <span className="text-rose-500">*</span>
                    </label>
                    <TactileSelect
                      className="w-full"
                      value={inviteData.role}
                      options={[
                        { value: "VIEWER", label: t("modal.viewerOption") },
                        { value: "MAINTAINER", label: t("modal.maintainerOption") },
                        { value: "ADMIN", label: t("modal.adminOption") },
                      ]}
                      onChange={(val) =>
                        setInviteData({
                          ...inviteData,
                          role: val,
                        })
                      }
                    />
                  </div>
                  <div className="flex gap-2.5 pt-3">
                    <button
                      type="button"
                      onClick={() => setShowInviteModal(false)}
                      className="t-btn-outline flex-1 py-2.5 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      {t("modal.cancel")}
                    </button>
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="t-btn-primary flex-1 inline-flex items-center justify-center gap-2 py-2.5 text-xs font-semibold disabled:opacity-60 cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-blue-400/50"
                    >
                      {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{isLoading ? t("modal.generatingLink") : t("modal.createInvite")}</span>
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
