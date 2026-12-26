"use client";

import React from 'react';
import {
  User,
  Clock,
  Tag,
  Target,
  DollarSign,
  Calendar,
  MessageSquare,
  Send,
  Sparkles,
  Search,
  Zap,
  Instagram,
  ArrowUpRight,
  ExternalLink,
  Copy,
  Check,
  Folder,
  Mail,
  Phone,
  Plus,
  Trophy,
  FileText,
  Loader2,
  Layers,
  HelpCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SalesConversation, PendingFollowUpItem } from '@/lib/types/sales-chat';
import { TagInput } from '../TagInput';
import { TagDisplay } from '../TagDisplay';
import { CircularProgress } from '../CircularProgress';
import { formatMessageTime } from '../helpers';

interface LeadDetailsDrawerProps {
  selectedConversation: SalesConversation | null;
  showRightSidebar: boolean;
  setShowRightSidebar: (show: boolean) => void;
  handleUpdateStatus: (newStatus: string) => Promise<void>;
  pipelineConfig: any;
  loadingFollowUps: boolean;
  followUps: PendingFollowUpItem[];
  actionFollowUpId: string | null;
  handleCancelFollowUp: (id: string) => Promise<void>;
  handleSendFollowUpNow: (id: string) => Promise<void>;
  copiedText: string | null;
  handleCopy: (text: string) => void;
  handleAddTag: (tag: string) => Promise<void>;
  handleRemoveTag: (tag: string) => Promise<void>;
  refreshConversation: () => Promise<void> | void;
  showDrawerAddNote: boolean;
  setShowDrawerAddNote: (show: boolean) => void;
  drawerNoteText: string;
  setDrawerNoteText: (text: string) => void;
  isSubmittingDrawerNote: boolean;
  handleAddDrawerNote: () => Promise<void>;
  currentUserName: string;
  internalNotes: any[];
  handleRunSelfReflection: () => Promise<void>;
  isRunningReflection: boolean;
  drawerObjectionSearch: string;
  setDrawerObjectionSearch: (query: string) => void;
  drawerObjections: any[];
  filteredDrawerObjections: any[];
  setNewMessage: React.Dispatch<React.SetStateAction<string>>;
  setShowDealModal: (show: boolean) => void;
  isViewer?: boolean;
  userRole?: string;
  teamMembers?: Array<{ id: string; name: string | null; email: string; role: string }>;
  currentUserId?: string;
  onAssignConversation?: (conversationId: string, assignedToUserId: string | null) => Promise<void>;
}

export function LeadDetailsDrawer({
  selectedConversation,
  showRightSidebar,
  setShowRightSidebar,
  handleUpdateStatus,
  pipelineConfig,
  loadingFollowUps,
  followUps,
  actionFollowUpId,
  handleCancelFollowUp,
  handleSendFollowUpNow,
  copiedText,
  handleCopy,
  handleAddTag,
  handleRemoveTag,
  refreshConversation,
  showDrawerAddNote,
  setShowDrawerAddNote,
  drawerNoteText,
  setDrawerNoteText,
  isSubmittingDrawerNote,
  handleAddDrawerNote,
  currentUserName,
  internalNotes,
  handleRunSelfReflection,
  isRunningReflection,
  drawerObjectionSearch,
  setDrawerObjectionSearch,
  drawerObjections,
  filteredDrawerObjections,
  setNewMessage,
  setShowDealModal,
  isViewer = false,
  userRole,
  teamMembers = [],
  currentUserId,
  onAssignConversation,
}: LeadDetailsDrawerProps) {
  if (!showRightSidebar || !selectedConversation) return null;

  return (
    <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-slate-100 bg-white flex flex-col overflow-y-auto animate-in slide-in-from-right duration-300 min-h-0 mt-2 lg:mt-0 z-20 lg:z-auto">
                  <div className="p-4 border-b border-slate-100 space-y-4">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                        <Target size={14} className="text-blue-500" />
                        Lead Details
                      </h3>
                      <span className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded-full shadow-2xs tracking-wide",
                        selectedConversation.isQualified ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60" : "bg-slate-100 text-slate-600"
                      )}>
                        {selectedConversation.isQualified ? "QUALIFIED" : "PENDING"}
                      </span>
                    </div>

                    {/* Profile Identity Card */}
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 flex items-start gap-3">
                      <div className="relative shrink-0">
                        {selectedConversation.profilePictureUrl ? (
                          <img
                            src={selectedConversation.profilePictureUrl}
                            alt={selectedConversation.username || ''}
                            className="w-12 h-12 rounded-xl object-cover ring-2 ring-white shadow-xs"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                            {selectedConversation.username?.[0]?.toUpperCase() || '?'}
                          </div>
                        )}
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-white rounded-full flex items-center justify-center shadow-2xs border border-slate-100">
                          <Instagram size={10} className="text-pink-600" />
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-slate-900 text-xs truncate">
                          {selectedConversation.fullName || selectedConversation.username}
                        </h4>
                        <a
                          href={`https://instagram.com/${selectedConversation.username}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-blue-600 font-medium truncate mt-0.5"
                          title="Open Instagram Profile"
                        >
                          <span>@{selectedConversation.username}</span>
                          <ArrowUpRight size={11} className="shrink-0" />
                        </a>
                        <div className="flex items-center gap-1.5 mt-1 text-[10.5px] text-slate-500 flex-wrap">
                          {selectedConversation.followersCount !== null && selectedConversation.followersCount !== undefined && (
                            <span className="font-semibold text-slate-700 tnum">
                              {selectedConversation.followersCount.toLocaleString()} followers
                            </span>
                          )}
                          {selectedConversation.accountType && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="px-1.5 py-0.2 rounded bg-slate-200/70 text-slate-700 font-mono text-[9.5px]">
                                {selectedConversation.accountType}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Assigned Teammate */}
                    {onAssignConversation && (
                      <div className="p-2.5 bg-white rounded-xl border border-slate-200/80 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                            Assigned Rep
                          </span>
                          {!isViewer && (userRole === 'OWNER' || userRole === 'ADMIN') && currentUserId && selectedConversation.assignedToUserId !== currentUserId && (
                            <button
                              type="button"
                              onClick={() => onAssignConversation(selectedConversation.id, currentUserId)}
                              className="text-[10.5px] font-semibold text-blue-600 hover:underline cursor-pointer"
                            >
                              Assign to me
                            </button>
                          )}
                        </div>
                        {isViewer || userRole === 'OWNER' || userRole === 'ADMIN' ? (
                          <select
                            disabled={isViewer}
                            value={selectedConversation.assignedToUserId || ''}
                            onChange={(e) => onAssignConversation(selectedConversation.id, e.target.value || null)}
                            className="w-full px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 cursor-pointer"
                          >
                            <option value="">Unassigned</option>
                            {teamMembers.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.name || m.email} ({m.role})
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-slate-800 truncate">
                              {selectedConversation.assignedTo?.name || selectedConversation.assignedTo?.email || 'Unassigned'}
                            </span>
                            {selectedConversation.assignedToUserId ? (
                              <button
                                type="button"
                                onClick={() => onAssignConversation(selectedConversation.id, null)}
                                className="px-2 py-1 text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-md border border-rose-200 transition-colors cursor-pointer shrink-0"
                              >
                                Unassign
                              </button>
                            ) : (
                              currentUserId && (
                                <button
                                  type="button"
                                  onClick={() => onAssignConversation(selectedConversation.id, currentUserId)}
                                  className="px-2 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md border border-blue-200 transition-colors cursor-pointer shrink-0"
                                >
                                  Assign to Me
                                </button>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Origin Automation & Folder */}
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 block">
                        Origin Source
                      </span>
                      {selectedConversation.originAutomation ? (
                        <div className="p-2.5 rounded-xl bg-indigo-50/80 border border-indigo-100 text-xs text-indigo-950 flex items-start gap-2 shadow-2xs">
                          <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                            <Zap size={14} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 flex items-center gap-1">
                              <Folder size={10} className="shrink-0" />
                              <span className="truncate">{selectedConversation.originAutomation.folderName || 'Default Folder'}</span>
                            </div>
                            <p className="font-semibold text-xs text-indigo-900 truncate mt-0.5">
                              {selectedConversation.originAutomation.automationName}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="p-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-2 text-xs text-slate-500">
                          <Zap size={13} className="text-slate-400 shrink-0" />
                          <span className="text-[11px] font-medium">Direct DM / Inbound Lead</span>
                        </div>
                      )}
                    </div>

                    {/* Feature 6: Dynamic Visual Deal Milestones Stepper (Automation-Origin Aware) */}
                    <div>
                      {(() => {
                        const customAutomationStages = (selectedConversation as any)?.aiAgentConfig?.selectedPipelineStages;
                        const hasCustomAutomationOrigin = Array.isArray(customAutomationStages) && customAutomationStages.length > 0;
                        const activeStages: string[] = hasCustomAutomationOrigin
                          ? customAutomationStages
                          : Array.from(new Set(['New', ...pipelineConfig.customStatuses, 'Closed Won']));
                        const currentStatus = selectedConversation.status || (selectedConversation.isQualified ? 'Qualified' : 'New');
                        const currentStageIndex = activeStages.findIndex((s) => s.toLowerCase() === currentStatus.toLowerCase());

                        return (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">Deal Milestones</span>
                                {hasCustomAutomationOrigin && (
                                  <span className="text-[9.5px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded-md border border-indigo-200 flex items-center gap-0.5" title="Custom stages configured by originating automation">
                                    <Zap size={9} /> Custom ({activeStages.length})
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1">
                                {selectedConversation.status !== 'Closed Won' && (
                                  <button
                                    type="button"
                                    onClick={() => setShowDealModal(true)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors cursor-pointer"
                                    title="Close deal and celebrate"
                                  >
                                    <Trophy size={10} className="text-emerald-600" />
                                    <span>Won</span>
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Stepper List with checkmarks and pulse */}
                            <div className="p-2 bg-slate-50/80 rounded-xl border border-slate-200/70 space-y-1">
                              {activeStages.map((stageName: string, idx: number) => {
                                const isPassed = currentStageIndex > -1 && idx < currentStageIndex;
                                const isCurrent = stageName.toLowerCase() === currentStatus.toLowerCase() || (currentStageIndex === -1 && idx === 0);
                                const isWon = stageName.toLowerCase() === 'closed won';

                                return (
                                  <button
                                    key={stageName}
                                    type="button"
                                    onClick={() => handleUpdateStatus(stageName)}
                                    className={cn(
                                      "w-full text-left p-1.5 rounded-lg text-xs font-medium transition-all flex items-center justify-between group cursor-pointer border",
                                      isCurrent
                                        ? isWon
                                          ? "bg-emerald-50 text-emerald-950 border-emerald-300 shadow-2xs font-bold ring-2 ring-emerald-200/50"
                                          : "bg-blue-50 text-blue-950 border-blue-300 shadow-2xs font-bold ring-2 ring-blue-200/50"
                                        : isPassed
                                          ? "bg-white text-slate-700 border-slate-200/80 hover:bg-slate-100"
                                          : "bg-white/60 text-slate-400 border-dashed border-slate-200 hover:text-slate-700 hover:bg-white"
                                    )}
                                  >
                                    <div className="flex items-center gap-2 min-w-0">
                                      <div className={cn(
                                        "w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 font-bold transition-all",
                                        isCurrent
                                          ? isWon
                                            ? "bg-emerald-600 text-white animate-pulse"
                                            : "bg-blue-600 text-white animate-pulse"
                                          : isPassed
                                            ? "bg-emerald-500 text-white"
                                            : "bg-slate-200 text-slate-500 group-hover:bg-slate-300"
                                      )}>
                                        {isPassed || (isCurrent && isWon) ? (
                                          <Check size={11} className="stroke-[3]" />
                                        ) : (
                                          <span>{idx + 1}</span>
                                        )}
                                      </div>
                                      <span className="truncate">{stageName}</span>
                                    </div>

                                    {isCurrent && (
                                      <span className={cn(
                                        "text-[9px] uppercase font-mono font-bold px-1.5 py-0.2 rounded",
                                        isWon ? "bg-emerald-200/70 text-emerald-900" : "bg-blue-200/70 text-blue-900"
                                      )}>
                                        Active
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Feature 1: Lead Profile Follow-Up Schedule Inspection */}
                    <div className="rounded-xl bg-indigo-50/50 border border-indigo-100 p-3 shadow-2xs space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-indigo-950 font-semibold text-xs">
                          <Clock size={13} className="text-indigo-600" />
                          <span>Follow-Up Schedule</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-bold text-[10px]">
                          {followUps.length} Pending
                        </span>
                      </div>

                      {loadingFollowUps ? (
                        <div className="flex items-center justify-center py-2 text-xs text-indigo-500">
                          <Loader2 size={13} className="animate-spin mr-1.5" /> Loading schedule...
                        </div>
                      ) : followUps.length === 0 ? (
                        <p className="text-[11px] text-slate-400 italic">No automated follow-ups pending.</p>
                      ) : (
                        <div className="space-y-2">
                          {followUps.map((fu) => {
                            const scheduledTime = new Date(fu.scheduledFor);
                            const isPast = scheduledTime.getTime() <= Date.now();
                            const diffMs = scheduledTime.getTime() - Date.now();
                            const diffHours = Math.round(diffMs / (1000 * 60 * 60));
                            const timeText = isPast ? 'Due now' : diffHours > 24 ? `in ${Math.round(diffHours / 24)}d` : `in ${Math.max(1, diffHours)}h`;

                            return (
                              <div key={fu.id} className="p-2.5 rounded-lg bg-white border border-indigo-100/90 shadow-2xs text-xs space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold text-indigo-950 flex items-center gap-1">
                                    <span>Step {fu.followUpNumber || 1}</span>
                                    <span className="text-[10px] text-indigo-500 font-normal">({timeText})</span>
                                  </span>
                                  <span className={cn(
                                    "px-1.5 py-0.2 rounded text-[9.5px] font-bold uppercase",
                                    fu.status === 'PENDING' ? "bg-amber-50 text-amber-700 border border-amber-200" :
                                      fu.status === 'SENT' ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                                  )}>
                                    {fu.status}
                                  </span>
                                </div>
                                {fu.message && (
                                  <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded border border-slate-100 line-clamp-2">
                                    "{fu.message}"
                                  </p>
                                )}
                                <div className="flex items-center justify-end gap-1.5 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => handleCancelFollowUp(fu.id)}
                                    disabled={actionFollowUpId === fu.id}
                                    className="px-2 py-0.5 rounded text-[10px] font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSendFollowUpNow(fu.id)}
                                    disabled={actionFollowUpId === fu.id}
                                    className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    {actionFollowUpId === fu.id ? 'Sending...' : 'Send Now'}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Deal Value Display if closed won */}
                    {Boolean(selectedConversation.dealValue || (selectedConversation as any).engagementSummary?.dealValue) && (
                      <div className="p-3 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-emerald-500 text-white flex items-center justify-center font-bold">
                            <Trophy size={16} />
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Closed Deal Value</span>
                            <p className="text-base font-extrabold text-emerald-950">
                              ${selectedConversation.dealValue || (selectedConversation as any).engagementSummary?.dealValue}
                            </p>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">WON</span>
                      </div>
                    )}

                    {/* Qualification Summary & Factors */}
                    {selectedConversation.qualification && (
                      <div className="space-y-2">
                        {selectedConversation.qualification.summary && (
                          <div className="rounded-xl bg-white border border-slate-200/80 p-3 shadow-2xs">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">AI Summary</p>
                            <p className="text-xs text-slate-700 leading-relaxed">
                              {selectedConversation.qualification.summary}
                            </p>
                          </div>
                        )}
                        {selectedConversation.qualification.factors && (
                          <div className="rounded-xl bg-white border border-slate-200/80 p-3 shadow-2xs space-y-1.5">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Key Factors</p>
                            {Object.entries(selectedConversation.qualification.factors)
                              .filter(([key]) => !['painPoints', 'budget', 'timeline', 'newPainPoints'].includes(key))
                              .slice(0, 6)
                              .map(([key, value]) => (
                                <div key={key} className="flex items-start justify-between gap-2 text-xs">
                                  <span className="text-slate-600 capitalize truncate">{key.replace(/_/g, " ")}</span>
                                  <span className="text-slate-500 font-mono text-[11px] truncate max-w-[130px]">{String(value)}</span>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Instagram Bio */}
                    {selectedConversation.biography && (
                      <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 shadow-2xs">
                        <div className="flex items-center gap-1.5 mb-1 text-slate-500">
                          <Instagram size={12} className="text-pink-600" />
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Bio</span>
                        </div>
                        <p className="text-xs text-slate-700 italic leading-relaxed">
                          "{selectedConversation.biography}"
                        </p>
                      </div>
                    )}

                    {/* Website */}
                    {selectedConversation.website && (
                      <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5 shadow-2xs">
                        <div className="flex items-center gap-1.5 mb-1 text-slate-500">
                          <ExternalLink size={12} className="text-blue-500" />
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Website</span>
                        </div>
                        <a
                          href={selectedConversation.website.startsWith('http') ? selectedConversation.website : `https://${selectedConversation.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-blue-600 hover:text-blue-800 font-medium truncate flex items-center gap-1"
                        >
                          <span className="truncate">{selectedConversation.website}</span>
                          <ArrowUpRight size={11} className="shrink-0" />
                        </a>
                      </div>
                    )}

                    {/* Audience Project & Origin Attribution */}
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                          <Layers size={12} className="text-blue-600" /> Audience Project
                        </span>
                        <span className="text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200/60 px-2 py-0.5 rounded-md">
                          {selectedConversation.audienceList?.name || 'General Inbound'}
                        </span>
                      </div>
                      {selectedConversation.originAutomation && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-600 pt-1.5 border-t border-slate-200/60">
                          <Folder size={11} className="text-amber-600 shrink-0" />
                          <span className="truncate">{selectedConversation.originAutomation.folderName || 'General'}</span>
                          <span className="text-slate-300">/</span>
                          <Zap size={11} className="text-amber-600 shrink-0" />
                          <span className="font-semibold truncate">{selectedConversation.originAutomation.automationName}</span>
                        </div>
                      )}
                    </div>

                    {/* Captured Contact Info */}
                    {((selectedConversation.emails && selectedConversation.emails.length > 0) ||
                      (selectedConversation.phoneNumbers && selectedConversation.phoneNumbers.length > 0)) && (
                        <div className="space-y-1.5">
                          <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                            <Mail size={13} className="text-slate-400" /> Contact Info
                          </span>

                          {selectedConversation.emails?.map((email, idx) => (
                            <div key={`email-${idx}`} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                              <a href={`mailto:${email}`} className="text-blue-600 hover:underline truncate flex items-center gap-1.5 min-w-0">
                                <Mail size={12} className="shrink-0 text-slate-400" />
                                <span className="truncate">{email}</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => handleCopy(email)}
                                className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700 shrink-0 ml-1.5 transition-colors"
                                title="Copy email"
                              >
                                {copiedText === email ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                              </button>
                            </div>
                          ))}

                          {selectedConversation.phoneNumbers?.map((phone, idx) => (
                            <div key={`phone-${idx}`} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                              <a href={`tel:${phone}`} className="text-blue-600 hover:underline truncate flex items-center gap-1.5 min-w-0">
                                <Phone size={12} className="shrink-0 text-slate-400" />
                                <span className="truncate">{phone}</span>
                              </a>
                              <button
                                type="button"
                                onClick={() => handleCopy(phone)}
                                className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700 shrink-0 ml-1.5 transition-colors"
                                title="Copy phone"
                              >
                                {copiedText === phone ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                    {/* Tags with 1-Click Company Tags Picker */}
                    <div>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <Tag size={13} className="text-slate-400" />
                        <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">Tags</span>
                        <span className="text-[10px] text-slate-400 ml-auto font-medium">
                          {selectedConversation.tags?.length || 0} active
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {selectedConversation.tags && selectedConversation.tags.length > 0 ? (
                          selectedConversation.tags.map((tag, i) => (
                            <TagDisplay
                              key={i}
                              tag={tag}
                              onRemove={() => handleRemoveTag(tag)}
                            />
                          ))
                        ) : (
                          <p className="text-xs text-slate-400 italic">No tags assigned</p>
                        )}
                        <TagInput conversationId={selectedConversation.id} onTagAdded={refreshConversation} />
                      </div>

                      {/* 1-Click Company Tags Picker */}
                      {pipelineConfig.customTags.some((t) => !selectedConversation.tags?.includes(t)) && (
                        <div className="pt-2 border-t border-slate-100">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 block">
                            Quick Add Company Tags
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {pipelineConfig.customTags
                              .filter((t) => !selectedConversation.tags?.includes(t))
                              .map((tag) => (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={() => handleAddTag(tag)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-50 hover:bg-blue-50 text-slate-600 hover:text-blue-700 border border-slate-200/80 hover:border-blue-200 transition-colors shadow-2xs"
                                >
                                  <Plus size={10} className="text-slate-400" />
                                  <span>{tag}</span>
                                </button>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Pain Points, Budget & Timeline */}
                    {(() => {
                      const factors = (selectedConversation.qualification?.factors as any) || (selectedConversation as any).qualificationScoreRecord?.factors || {};
                      const rawPainPoints = factors.painPoints || selectedConversation.conversationContext?.userProfile?.painPoints;
                      const painPointsList: string[] = Array.isArray(rawPainPoints)
                        ? rawPainPoints
                        : (typeof rawPainPoints === 'string' && rawPainPoints ? [rawPainPoints] : []);
                      const resolvedBudget = factors.budget || selectedConversation.conversationContext?.userProfile?.budget || "Unknown";
                      const resolvedTimeline = factors.timeline || selectedConversation.conversationContext?.userProfile?.timeline || "Unknown";

                      return (
                        <>
                          {/* Pain Points */}
                          <div>
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <Target size={13} className="text-slate-400" />
                              <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">Pain Points</span>
                            </div>
                            {painPointsList.length > 0 ? (
                              <ul className="space-y-1.5">
                                {painPointsList.map((point: string, i: number) => (
                                  <li key={i} className="flex items-start gap-1.5 text-xs text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100">
                                    <span className="mt-1 w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                                    <span className="leading-relaxed">{point}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-xs text-slate-400 italic">No pain points identified</p>
                            )}
                          </div>

                          {/* Budget & Timeline */}
                          <div className="grid grid-cols-2 gap-2">
                            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                              <div className="flex items-center gap-1 mb-0.5 text-slate-400">
                                <DollarSign size={11} />
                                <span className="text-[10px] font-semibold uppercase">Budget</span>
                              </div>
                              <p className="text-xs font-medium text-slate-800 truncate">
                                {resolvedBudget}
                              </p>
                            </div>
                            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                              <div className="flex items-center gap-1 mb-0.5 text-slate-400">
                                <Calendar size={11} />
                                <span className="text-[10px] font-semibold uppercase">Timeline</span>
                              </div>
                              <p className="text-xs font-medium text-slate-800 truncate">
                                {resolvedTimeline}
                              </p>
                            </div>
                          </div>
                        </>
                      );
                    })()}

                    {/* Private Internal Teammate & AI Notes Feed */}
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 shadow-2xs space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <FileText size={13} className="text-slate-400" />
                          <span className="text-xs font-semibold uppercase tracking-wide">Team & AI Notes</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-600">
                            {internalNotes.length}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowDrawerAddNote(!showDrawerAddNote)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-white hover:bg-slate-100 text-blue-600 border border-slate-200 shadow-2xs transition-colors cursor-pointer"
                          title="Add a new internal note"
                        >
                          <Plus size={11} />
                          <span>Note</span>
                        </button>
                      </div>

                      {/* Expandable Add Note Composer */}
                      {showDrawerAddNote && (
                        <div className="space-y-2 p-2.5 bg-white rounded-xl border border-blue-200 animate-in fade-in duration-150 shadow-2xs">
                          <textarea
                            value={drawerNoteText}
                            onChange={(e) => setDrawerNoteText(e.target.value)}
                            placeholder={`Add private note as ${currentUserName}...`}
                            rows={2}
                            className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-800 resize-none"
                            autoFocus
                          />
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-slate-400">Author: <strong className="text-slate-700">{currentUserName}</strong></span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => { setShowDrawerAddNote(false); setDrawerNoteText(''); }}
                                className="px-2 py-0.5 text-[11px] text-slate-500 hover:text-slate-700 cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={handleAddDrawerNote}
                                disabled={!drawerNoteText.trim() || isSubmittingDrawerNote}
                                className="px-2.5 py-0.5 text-[11px] font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-md shadow-2xs cursor-pointer disabled:opacity-50"
                              >
                                {isSubmittingDrawerNote ? 'Saving...' : 'Save Note'}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Chronological Notes Feed */}
                      {internalNotes.length > 0 ? (
                        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1 custom-scrollbar">
                          {internalNotes.map((note) => {
                            const isAi = note.isFromAi || note.content?.startsWith('[AI Insight]') || note.content?.startsWith('[AI Reflection]') || (note as any).engagementData?.authorType === 'AI_AGENT';
                            const author = isAi ? 'Autonomous AI Agent' : ((note as any).engagementData?.authorName || (note as any).authorName || 'Sales Teammate');
                            return (
                              <div
                                key={note.id}
                                className={cn(
                                  "p-2.5 rounded-xl text-xs space-y-1 border shadow-2xs",
                                  isAi ? "bg-violet-50/70 border-violet-200/80 text-violet-950" : "bg-amber-50/70 border-amber-200/80 text-amber-950"
                                )}
                              >
                                <div className="flex items-center justify-between text-[10px] font-bold opacity-80">
                                  <span className="flex items-center gap-1 truncate max-w-[170px]">
                                    {isAi ? <Sparkles size={11} className="text-violet-600 shrink-0" /> : <User size={11} className="text-amber-600 shrink-0" />}
                                    <span className="truncate">{author}</span>
                                  </span>
                                  <span className="text-slate-400 font-mono text-[9.5px] shrink-0">
                                    {new Date(note.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                </div>
                                <p className="text-[11.5px] leading-relaxed whitespace-pre-wrap">{note.content}</p>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">No internal whisper notes logged yet.</p>
                      )}

                      {/* AI Self-Reflection Trigger */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={handleRunSelfReflection}
                          disabled={isViewer || isRunningReflection}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                          title="Analyze chat history, auto-update stage/summary and add AI insight note"
                        >
                          {isRunningReflection ? (
                            <>
                              <Loader2 size={12} className="animate-spin text-violet-600" />
                              <span>Reflecting...</span>
                            </>
                          ) : (
                            <>
                              <Sparkles size={12} className="text-violet-600" />
                              <span>AI Self-Reflection</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Feature 9: Live Objection Playbook & 1-Click Rebuttal Bank */}
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 shadow-2xs space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-slate-800 font-semibold text-xs uppercase tracking-wide">
                          <HelpCircle size={13} className="text-blue-600" />
                          <span>Objection Counters & FAQ</span>
                        </div>
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-100/70 px-1.5 py-0.2 rounded">
                          {drawerObjections.length} Available
                        </span>
                      </div>

                      {/* Search / Filter input */}
                      <div className="relative">
                        <Search size={11} className="text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={drawerObjectionSearch}
                          onChange={(e) => setDrawerObjectionSearch(e.target.value)}
                          placeholder="Filter objections (price, trust, timing)..."
                          className="w-full text-[11px] pl-6 pr-2 py-1 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>

                      {/* List of Objection Counters */}
                      <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar">
                        {filteredDrawerObjections.length > 0 ? (
                          filteredDrawerObjections.map((item: any, idx: number) => {
                            const questionText = item.objection || item.question || 'Objection';
                            const answerText = item.counterPrompt || item.answer || '';
                            const linkText = item.resourceLink || item.assetUrl || '';
                            return (
                              <div
                                key={item.id || idx}
                                className="p-2 bg-white rounded-lg border border-slate-200/80 hover:border-blue-200 space-y-1.5 text-xs transition-all"
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-bold text-[11px] text-slate-800 truncate" title={questionText}>
                                    {questionText}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const textToInsert = linkText
                                        ? `${answerText} ${linkText}`.trim()
                                        : answerText;
                                      setNewMessage((prev) => (prev ? `${prev} ${textToInsert}` : textToInsert));
                                    }}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 cursor-pointer shrink-0"
                                    title="Insert approved rebuttal into message composer"
                                  >
                                    <Zap size={10} /> Insert
                                  </button>
                                </div>
                                <p className="text-[10.5px] text-slate-500 line-clamp-2 leading-relaxed">
                                  {answerText}
                                </p>
                                {linkText && (
                                  <div className="flex items-center gap-1 text-[10px] text-indigo-600 truncate">
                                    <ExternalLink size={9} className="shrink-0" />
                                    <span className="truncate">{linkText}</span>
                                  </div>
                                )}
                              </div>
                            );
                          })
                        ) : (
                          <div className="py-4 text-center text-[11px] text-slate-400">
                            {drawerObjections.length === 0
                              ? "No objection counters configured yet."
                              : "No matching objections found."}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
  );
}
