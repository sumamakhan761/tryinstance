"use client";

import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { SalesConversation, SalesMessage, PendingFollowUpItem } from '@/lib/types/sales-chat';
import { cn } from '@/lib/utils';
import { logger } from '@/lib/logger';
import { toast } from '@/lib/toast';
import { formatMessageTime, isConversationEqual } from './helpers';
import { TagInput } from './TagInput';
import { TagDisplay } from './TagDisplay';
import { CircularProgress } from './CircularProgress';
import { ConversationsSidebar } from './sidebar/ConversationsSidebar';
import { MainChatArea } from './chat/MainChatArea';
import { LeadDetailsDrawer } from './drawer/LeadDetailsDrawer';
import { DealWonModal, CelebrationOverlay } from './modals/DealWonModal';

interface SalesChatInterfaceProps {
  conversations: SalesConversation[];
  totalCount?: number | null;
  loadingList?: boolean;
  onSendMessage: (
    conversationId: string,
    message: string,
    mediaUrl?: string,
    messageType?: string,
  ) => Promise<void>;
  onToggleAI: (conversationId: string, enabled: boolean) => Promise<void>;
  onRefreshConversations?: (silent?: boolean) => Promise<void> | void;
  searchQuery?: string;
  onSearchQueryChange?: (query: string) => void;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  initialConversationId?: string;
  initialParticipantId?: string;
  filter?: 'all' | 'qualified' | 'unqualified';
  onFilterChange?: (filter: 'all' | 'qualified' | 'unqualified') => void;
  custody?: 'all' | 'ai' | 'human';
  onCustodyChange?: (custody: 'all' | 'ai' | 'human') => void;
  selectedStage?: string;
  onStageChange?: (stage: string) => void;
  selectedTag?: string;
  onTagChange?: (tag: string) => void;
  sortBy?: 'latest' | 'followup_due' | 'oldest';
  onSortByChange?: (sortBy: 'latest' | 'followup_due' | 'oldest') => void;
  assignee?: string;
  onAssigneeChange?: (assignee: string) => void;
  showArchived?: boolean;
  onShowArchivedChange?: (archived: boolean) => void;
  userRole?: string;
  companySalesPrompt?: any;
  realtimeStatus?: 'connected' | 'connecting' | 'disconnected';
  realtimeEvent?: any;
}

export default function SalesChatInterface({
  conversations,
  totalCount = null,
  loadingList = false,
  onSendMessage,
  onToggleAI,
  onRefreshConversations,
  searchQuery = '',
  onSearchQueryChange,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  initialConversationId,
  initialParticipantId,
  filter = 'all',
  onFilterChange,
  custody = 'all',
  onCustodyChange,
  selectedStage = 'all',
  onStageChange,
  selectedTag = 'all',
  onTagChange,
  sortBy = 'latest',
  onSortByChange,
  assignee = 'all',
  onAssigneeChange,
  showArchived = false,
  onShowArchivedChange,
  userRole,
  companySalesPrompt = null,
  realtimeStatus = 'connecting',
  realtimeEvent = null,
}: SalesChatInterfaceProps) {
  const [selectedConversation, setSelectedConversation] = useState<SalesConversation | null>(null);
  const [messages, setMessages] = useState<SalesMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const draftsRef = useRef<Record<string, string>>({});
  const currentDraftRef = useRef('');
  const prevConvIdRef = useRef<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const loadingOlderRef = useRef(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [showRightSidebar, setShowRightSidebar] = useState(false);
  const [showConversationList, setShowConversationList] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesStartRef = useRef<HTMLDivElement>(null);
  const loadMoreSentinelRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const initialSelectionDoneRef = useRef(false);
  const lastInitialKeyRef = useRef<string | null>(null);
  const [readConversationIds, setReadConversationIds] = useState<Set<string>>(() => new Set());

  // Canned shortcuts & Pipeline config state
  const [cannedShortcuts, setCannedShortcuts] = useState<{ id: string; shortcut: string; title: string; message: string }[]>([]);
  const [pipelineConfig, setPipelineConfig] = useState<{
    customStatuses: string[];
    customTags: string[];
  }>({
    customStatuses: ['New', 'Engaged', 'AI Qualified'],
    customTags: ['VIP', 'Hot Lead', 'High Budget', 'Warm'],
  });
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [showShortcutPopup, setShowShortcutPopup] = useState(false);
  const [shortcutFilter, setShortcutFilter] = useState('');
  const [selectedShortcutIndex, setSelectedShortcutIndex] = useState(0);

  // AI Co-Pilot / Ghostwriter suggestions state
  const [suggestedReplies, setSuggestedReplies] = useState<any[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  const params = useParams();
  const companyId = (params?.companyId as string) || '';

  // Deal Value modal & celebration state
  const [showDealModal, setShowDealModal] = useState(false);
  const [dealAmount, setDealAmount] = useState('');
  const [dealNotes, setDealNotes] = useState('');
  const [savingDeal, setSavingDeal] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);

  const { data: session } = useSession();
  const currentUserName = session?.user?.name || (session?.user as any)?.firstName || 'Sales Rep';
  const currentUserId = (session?.user as any)?.id as string | undefined;
  const effectiveRole = userRole || (session?.user as any)?.role || 'VIEWER';
  const isViewer = effectiveRole === 'VIEWER';
  const [teamMembers, setTeamMembers] = useState<Array<{ id: string; name: string | null; email: string; role: string }>>([]);

  // Private teammate internal notes & Whisper state
  const [showDrawerAddNote, setShowDrawerAddNote] = useState(false);
  const [drawerNoteText, setDrawerNoteText] = useState('');
  const [isSubmittingDrawerNote, setIsSubmittingDrawerNote] = useState(false);
  const [isWhisperMode, setIsWhisperMode] = useState(false);
  const [whisperDraft, setWhisperDraft] = useState('');
  const [isSendingWhisper, setIsSendingWhisper] = useState(false);
  const [isRunningReflection, setIsRunningReflection] = useState(false);
  const [isSyncingMeta, setIsSyncingMeta] = useState(false);

  // Follow-up schedule inspection state
  const [followUps, setFollowUps] = useState<PendingFollowUpItem[]>([]);
  const [loadingFollowUps, setLoadingFollowUps] = useState(false);
  const [expandedFollowUpId, setExpandedFollowUpId] = useState<string | null>(null);
  const [actionFollowUpId, setActionFollowUpId] = useState<string | null>(null);

  // 1-Click Master Asset Launcher Popover state
  const [showAssetLauncher, setShowAssetLauncher] = useState(false);
  const [activeAssetTab, setActiveAssetTab] = useState<'testimonials' | 'payment_links' | 'calendars' | 'docs'>('payment_links');

  // Company Sales Prompt state & Master Assets memo
  const [internalSalesPrompt, setInternalSalesPrompt] = useState<any>(null);
  const effectiveSalesPrompt = companySalesPrompt || internalSalesPrompt;

  const masterAssets = useMemo(() => {
    const raw =
      (selectedConversation as any)?.originAutomation?.aiAgentConfig?.masterAssets ||
      (selectedConversation as any)?.originAutomation?.aiAgentConfig?.assets ||
      (selectedConversation as any)?.aiAgentConfig?.masterAssets ||
      (selectedConversation as any)?.aiAgentConfig?.assets ||
      effectiveSalesPrompt?.masterAssets ||
      {};

    const paymentLinks = (raw.checkoutLinks || raw.paymentLinks || []).map((item: any, idx: number) => ({
      id: item.id || `p-${idx}`,
      title: item.title || (item.price ? `Checkout (${item.price})` : 'Checkout Link'),
      url: item.url || '',
      hook: item.hook || (item.description ? `${item.description} ${item.url}`.trim() : item.url || ''),
    })).filter((a: any) => Boolean(a.url || a.title));

    const calendars = (raw.bookingCalendars || raw.bookingLinks || []).map((item: any, idx: number) => ({
      id: item.id || `c-${idx}`,
      title: item.title || 'Booking Calendar',
      url: item.url || '',
      hook: item.hook || (item.description ? `${item.description} ${item.url}`.trim() : item.url || ''),
    })).filter((a: any) => Boolean(a.url || a.title));

    const testimonials = (raw.testimonials || []).map((item: any, idx: number) => ({
      id: item.id || `t-${idx}`,
      title: item.title || item.name || item.author || 'Client Proof / Case Study',
      url: item.url || '',
      hook: item.hook || (item.description ? `${item.description} ${item.url}`.trim() : item.url || ''),
    })).filter((a: any) => Boolean(a.url || a.title));

    const docs = (raw.customAssets || raw.docs || []).map((item: any, idx: number) => ({
      id: item.id || `d-${idx}`,
      title: item.title || 'Document Resource',
      url: item.url || '',
      hook: item.hook || (item.description ? `${item.description} ${item.url}`.trim() : item.url || ''),
    })).filter((a: any) => Boolean(a.url || a.title));

    return {
      payment_links: paymentLinks,
      calendars,
      testimonials,
      docs,
    };
  }, [selectedConversation, effectiveSalesPrompt]);

  // Feature 9: Live Drawer Objection Playbook state & memo
  const [drawerObjectionSearch, setDrawerObjectionSearch] = useState('');

  const drawerObjections = useMemo(() => {
    const rawPlaybook =
      (selectedConversation as any)?.originAutomation?.aiAgentConfig?.objectionPlaybook ||
      (selectedConversation as any)?.aiAgentConfig?.objectionPlaybook;

    let items = Array.isArray(rawPlaybook?.items) && rawPlaybook.items.length > 0
      ? rawPlaybook.items
      : (effectiveSalesPrompt?.objectionPlaybook?.items || []);

    if (rawPlaybook?.enabled === false || (!rawPlaybook && effectiveSalesPrompt?.objectionPlaybook?.enabled === false)) {
      items = [];
    }

    const seen = new Set();
    return items.filter((item: any) => {
      const q = (item?.objection || item?.question || '').trim();
      if (!q || seen.has(q)) return false;
      seen.add(q);
      return true;
    });
  }, [selectedConversation, effectiveSalesPrompt]);

  const filteredDrawerObjections = useMemo(() => {
    if (!drawerObjectionSearch.trim()) return drawerObjections;
    const q = drawerObjectionSearch.toLowerCase();
    return drawerObjections.filter((o: any) => {
      const question = (o.objection || o.question || '').toLowerCase();
      const counter = (o.counterPrompt || o.answer || '').toLowerCase();
      const category = (o.category || '').toLowerCase();
      return question.includes(q) || counter.includes(q) || category.includes(q);
    });
  }, [drawerObjections, drawerObjectionSearch]);

  // Active playing audio message in feed
  const [playingMsgAudioId, setPlayingMsgAudioId] = useState<string | null>(null);
  const feedAudioPlayerRef = useRef<HTMLAudioElement | null>(null);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  // Load custom canned shortcuts, pipeline config, team members, and company sales prompt
  useEffect(() => {
    async function loadConfig() {
      try {
        const [res, promptRes, teamRes] = await Promise.all([
          fetch('/api/crm/pipeline-config'),
          fetch('/api/company/sales-prompt'),
          fetch('/api/team'),
        ]);
        if (teamRes.ok) {
          const teamData = await teamRes.json();
          if (Array.isArray(teamData)) {
            setTeamMembers(teamData.filter((m: any) => m.role !== 'VIEWER'));
          }
        }

        if (res.ok) {
          const data = await res.json();
          const list = data.cannedShortcuts || data.config?.cannedShortcuts;
          if (Array.isArray(list)) {
            setCannedShortcuts(list);
          }
          const customStatusesList = data.customStatuses || data.config?.customStatuses;
          const customTagsList = data.customTags || data.config?.customTags;
          setPipelineConfig({
            customStatuses:
              Array.isArray(customStatusesList) && customStatusesList.length > 0
                ? customStatusesList
                : ['New', 'Engaged', 'AI Qualified'],
            customTags:
              Array.isArray(customTagsList) && customTagsList.length > 0
                ? customTagsList
                : ['VIP', 'Hot Lead', 'High Budget', 'Warm'],
          });
        }

        if (promptRes.ok) {
          const promptData = await promptRes.json();
          setInternalSalesPrompt(promptData);
        }
      } catch (err) {
        logger.error('Failed to load pipeline or sales prompt config:', err);
      }
    }
    loadConfig();
    const handleConfigUpdate = () => loadConfig();
    const handlePromptUpdate = () => {
      fetch('/api/company/sales-prompt')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d && setInternalSalesPrompt(d))
        .catch(() => { });
    };
    window.addEventListener('pipeline-config-updated', handleConfigUpdate);
    window.addEventListener('sales-prompt-updated', handlePromptUpdate);
  return () => {
      window.removeEventListener('pipeline-config-updated', handleConfigUpdate);
      window.removeEventListener('sales-prompt-updated', handlePromptUpdate);
    };
  }, []);

  // Infinite scroll: load more when user scrolls to bottom of conversation list
  useEffect(() => {
    if (!onLoadMore || !hasMore || loadingMore) return;
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel?.parentElement) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) onLoadMore();
      },
      { root: sentinel.parentElement, rootMargin: '100px', threshold: 0 }
    );
    observer.observe(sentinel);
  return () => observer.disconnect();
  }, [onLoadMore, hasMore, loadingMore, conversations.length]);

  // Refresh conversation data
  const refreshConversation = async () => {
    if (!selectedConversation) return;

    try {
      // Refresh conversations list if callback provided
      if (onRefreshConversations) {
        await onRefreshConversations();
      } else {
        // Fallback: fetch and update manually
        const response = await fetch('/api/sales-chat/conversations');
        const data = await response.json();
        const updatedConv = data.conversations?.find((c: SalesConversation) => c.id === selectedConversation.id);
        if (updatedConv) {
          setSelectedConversation(updatedConv);
        }
      }
    } catch (error) {
      logger.error('Error refreshing conversation:', error);
    }
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (!selectedConversation) return;
    if (newStatus.toLowerCase() === 'closed won') {
      setShowDealModal(true);
      return;
    }
    const previousStatus = selectedConversation.status;
    setSelectedConversation(prev => prev ? { ...prev, status: newStatus } : null);
    try {
      const res = await fetch('/api/sales-chat/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: selectedConversation.id,
          status: newStatus,
        }),
      });
      if (!res.ok && selectedConversation.profileId) {
        await fetch('/api/crm/update-lead-status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            profileId: selectedConversation.profileId,
            status: newStatus,
          }),
        });
      }
      if (onRefreshConversations) {
        onRefreshConversations(true);
      }
    } catch (err) {
      logger.error('Failed to update status:', err);
      setSelectedConversation(prev => prev ? { ...prev, status: previousStatus } : null);
    }
  };

  const handleGetSuggestedReplies = async () => {
    if (!selectedConversation || loadingSuggestions) return;
    setLoadingSuggestions(true);
    try {
      const res = await fetch('/api/sales-chat/suggest-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: selectedConversation.id }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.suggestions)) {
          setSuggestedReplies(data.suggestions);
        }
      } else {
        const data = await res.json().catch(() => null);
        toast.error(data?.message || 'Failed to generate suggested replies. Check AI settings.', 'AI Suggestion');
      }
    } catch (err: any) {
      logger.error('Failed to get suggested replies:', err);
      toast.error(err?.message || 'Failed to generate suggested replies. Check AI settings.', 'AI Suggestion');
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleRecordDeal = async () => {
    if (!selectedConversation || savingDeal) return;
    setSavingDeal(true);
    const amount = parseFloat(dealAmount) || 0;
    try {
      const res = await fetch('/api/sales-chat/close-deal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: selectedConversation.id,
          dealValue: amount,
          notes: dealNotes,
        }),
      });
      const data = res.ok ? await res.json().catch(() => ({})) : {};

      setSelectedConversation(prev => prev ? {
        ...prev,
        status: 'Closed Won',
        dealValue: amount,
        teammateNotes: data.notes || prev.teammateNotes,
      } : null);
      setShowDealModal(false);
      setShowCelebration(true);
      setTimeout(() => setShowCelebration(false), 5000);
      if (onRefreshConversations) {
        onRefreshConversations();
      }
    } catch (err) {
      logger.error('Failed to record closed deal:', err);
    } finally {
      setSavingDeal(false);
    }
  };

  const handleAddTag = async (tag: string) => {
    if (!selectedConversation) return;
    const currentTags = selectedConversation.tags || [];
    if (currentTags.includes(tag)) return;
    const newTags = [...currentTags, tag];
    setSelectedConversation(prev => prev ? { ...prev, tags: newTags } : null);
    try {
      await fetch('/api/sales-chat/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: selectedConversation.id,
          action: 'add',
          tag,
        }),
      });
      refreshConversation();
    } catch (err) {
      logger.error('Failed to add tag:', err);
    }
  };

  const handleRemoveTag = async (tag: string) => {
    if (!selectedConversation) return;
    const newTags = (selectedConversation.tags || []).filter(t => t !== tag);
    setSelectedConversation(prev => prev ? { ...prev, tags: newTags } : null);
    try {
      await fetch('/api/sales-chat/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: selectedConversation.id,
          action: 'remove',
          tag,
        }),
      });
      refreshConversation();
    } catch (err) {
      logger.error('Failed to remove tag:', err);
    }
  };

  const loadFollowUps = async (conversationId: string) => {
    setLoadingFollowUps(true);
    try {
      const res = await fetch(`/api/sales-chat/conversations/${conversationId}/followups`);
      if (res.ok) {
        const data = await res.json();
        setFollowUps(data.followUps || []);
      }
    } catch (err) {
      logger.error('Failed to load follow-ups:', err);
    } finally {
      setLoadingFollowUps(false);
    }
  };

  const handleCancelFollowUp = async (id: string) => {
    if (!selectedConversation) return;
    setActionFollowUpId(id);
    try {
      const res = await fetch(`/api/sales-chat/followups/${id}/cancel`, { method: 'POST' });
      if (res.ok) {
        await loadFollowUps(selectedConversation.id);
        if (onRefreshConversations) onRefreshConversations();
      }
    } catch (err) {
      logger.error('Failed to cancel follow-up:', err);
    } finally {
      setActionFollowUpId(null);
    }
  };

  const handleSendFollowUpNow = async (id: string) => {
    if (!selectedConversation) return;
    setActionFollowUpId(id);
    try {
      const res = await fetch(`/api/sales-chat/followups/${id}/send-now`, { method: 'POST' });
      if (res.ok) {
        await loadFollowUps(selectedConversation.id);
        await loadMessages(selectedConversation.id);
        if (onRefreshConversations) onRefreshConversations();
      }
    } catch (err) {
      logger.error('Failed to send follow-up now:', err);
    } finally {
      setActionFollowUpId(null);
    }
  };

  const handleSyncMeta = async () => {
    if (isViewer || !selectedConversation || isSyncingMeta) return;
    setIsSyncingMeta(true);
    try {
      const res = await fetch(`/api/sales-chat/conversations/${selectedConversation.id}/sync-meta`, {
        method: 'POST',
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success !== false) {
        if (data?.syncedCount > 0) {
          toast.success(data?.message || `Synced ${data.syncedCount} new messages from Meta`);
        } else {
          toast.info(data?.message || 'Conversation is already up to date with Meta');
        }
        await loadMessages(selectedConversation.id);
        if (onRefreshConversations) onRefreshConversations();
      } else {
        toast.info(data?.message || 'Conversation is already up to date with Meta', 'Instagram Sync');
      }
    } catch (err: any) {
      logger.warn('Failed to sync Meta conversation:', err);
      toast.info('Conversation is already up to date with Meta', 'Instagram Sync');
    } finally {
      setIsSyncingMeta(false);
    }
  };

  const [isSyncingAllMeta, setIsSyncingAllMeta] = useState(false);

  const handleSyncAllMeta = async () => {
    if (isViewer || isSyncingAllMeta) return;
    setIsSyncingAllMeta(true);
    try {
      const res = await fetch('/api/sales-chat/sync-all-meta', { method: 'POST' });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success !== false) {
        if (data?.syncedMessagesCount > 0 || data?.syncedConversationsCount > 0) {
          toast.success(data?.message || 'Instagram conversations synced successfully');
        } else {
          toast.info(data?.message || 'Conversations are already fully up to date with Instagram');
        }
        if (onRefreshConversations) onRefreshConversations();
      } else {
        toast.info(data?.message || 'Conversations are already up to date with Instagram', 'Instagram Sync');
      }
    } catch (err: any) {
      logger.warn('Failed to sync conversations from Meta:', err);
      toast.info('Conversations are already up to date with Instagram', 'Instagram Sync');
    } finally {
      setIsSyncingAllMeta(false);
    }
  };

  const handleRunSelfReflection = async () => {
    if (isViewer || !selectedConversation || isRunningReflection) return;
    setIsRunningReflection(true);
    try {
      const res = await fetch(`/api/sales-chat/conversations/${selectedConversation.id}/self-reflection`, {
        method: 'POST',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.analysis?.summary) {
          setSelectedConversation((prev) => (prev ? { ...prev, teammateNotes: data.analysis.summary } : null));
        }
        await loadMessages(selectedConversation.id);
        if (onRefreshConversations) onRefreshConversations();
      }
    } catch (err) {
      logger.error('Failed to run AI self-reflection:', err);
    } finally {
      setIsRunningReflection(false);
    }
  };

  const internalNotes = useMemo(() => {
    return messages.filter(
      (m) => m.messageType === 'INTERNAL_NOTE' || (m as any).engagementData?.isWhisper
    );
  }, [messages]);

  const handleSendWhisperNote = async () => {
    if (!selectedConversation || !whisperDraft.trim() || isSendingWhisper) return;
    setIsSendingWhisper(true);
    try {
      const res = await fetch('/api/sales-chat/whisper-note', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: selectedConversation.id,
          content: whisperDraft.trim(),
          authorName: currentUserName,
        }),
      });
      if (res.ok) {
        setWhisperDraft('');
        setIsWhisperMode(false);
        await loadMessages(selectedConversation.id);
      }
    } catch (err) {
      logger.error('Failed to post whisper note:', err);
    } finally {
      setIsSendingWhisper(false);
    }
  };

  const handleAddDrawerNote = async () => {
    if (!selectedConversation || !drawerNoteText.trim() || isSubmittingDrawerNote) return;
    setIsSubmittingDrawerNote(true);
    try {
      const res = await fetch('/api/sales-chat/whisper-note', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: selectedConversation.id,
          content: drawerNoteText.trim(),
          authorName: currentUserName,
        }),
      });
      if (res.ok) {
        setDrawerNoteText('');
        setShowDrawerAddNote(false);
        await loadMessages(selectedConversation.id);
        if (onRefreshConversations) onRefreshConversations();
      }
    } catch (err) {
      logger.error('Failed to post drawer note:', err);
    } finally {
      setIsSubmittingDrawerNote(false);
    }
  };

  useEffect(() => {
    currentDraftRef.current = newMessage;
  }, [newMessage]);

  useEffect(() => {
    const prevId = prevConvIdRef.current;
    const currentId = selectedConversation?.id || null;

    if (prevId && prevId !== currentId) {
      draftsRef.current[prevId] = currentDraftRef.current;
    }

    if (currentId && prevId !== currentId) {
      const restored = draftsRef.current[currentId] || '';
      setNewMessage(restored);
      currentDraftRef.current = restored;
    } else if (!currentId) {
      setNewMessage('');
      currentDraftRef.current = '';
    }

    prevConvIdRef.current = currentId;
  }, [selectedConversation?.id]);

  useEffect(() => {
    if (selectedConversation) {
      loadMessages(selectedConversation.id);
      loadFollowUps(selectedConversation.id);
      setSuggestedReplies([]);
      const currentDeal = selectedConversation.dealValue || (selectedConversation as any).engagementSummary?.dealValue;
      if (currentDeal) {
        setDealAmount(String(currentDeal));
      } else {
        setDealAmount('');
      }
    }
  }, [selectedConversation?.id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const currentInitialKey = `${initialConversationId || ''}:${initialParticipantId || ''}`;
  useEffect(() => {
    if (lastInitialKeyRef.current !== currentInitialKey) {
      lastInitialKeyRef.current = currentInitialKey;
      if (initialConversationId || initialParticipantId) {
        initialSelectionDoneRef.current = false;
      }
    }
  }, [currentInitialKey, initialConversationId, initialParticipantId]);

  const handleSelectConversation = (conv: SalesConversation) => {
    initialSelectionDoneRef.current = true;
    const isUnread = !readConversationIds.has(conv.id) && Boolean(
      conv.isUnread || (conv.unreadCount && conv.unreadCount > 0),
    );
    if (isUnread) {
      conv.isUnread = false;
      conv.unreadCount = 0;
      setReadConversationIds((prev) => new Set(prev).add(conv.id));
      fetch(`/api/sales-chat/conversations/${conv.id}/read`, {
        method: 'POST',
        headers: {
          'x-company-id': companyId,
        },
      }).catch((err) => {
        logger.warn('Failed to mark conversation as read:', err);
      });
    }
    setSelectedConversation({ ...conv, isUnread: false, unreadCount: 0 });
    setShowConversationList(false);
  };

  // Select conversation matching initialConversationId / initialParticipantId or first conversation
  useEffect(() => {
    if (selectedConversation || initialSelectionDoneRef.current || conversations.length === 0) return;

    if (initialConversationId || initialParticipantId) {
      const match = conversations.find(
        (c) =>
          (initialConversationId && c.id === initialConversationId) ||
          (initialParticipantId && c.instagramUserId === initialParticipantId),
      );
      if (match) {
        handleSelectConversation(match);
        return;
      }
    }

    if (conversations[0]) {
      handleSelectConversation(conversations[0]);
    }
  }, [conversations, initialConversationId, initialParticipantId]);

  // Update selected conversation when conversations list updates
  useEffect(() => {
    setSelectedConversation((prev) => {
      if (!prev) return null;
      const updated = conversations.find((c) => c.id === prev.id);
      if (!updated || isConversationEqual(prev, updated)) {
        return prev;
      }
      return updated;
    });
  }, [conversations, refreshKey]);

  // Real-time sub-second sync for the active conversation
  useEffect(() => {
    if (!realtimeEvent) return;

    if (realtimeEvent.type === 'NEW_MESSAGE' && realtimeEvent.conversationId) {
      if (selectedConversation && selectedConversation.id === realtimeEvent.conversationId) {
        const incomingMsg = realtimeEvent.message;
        if (incomingMsg) {
          setMessages((prev) => {
            const alreadyExists = prev.some(
              (m) =>
                m.id === incomingMsg.id ||
                (m.instagramMsgId &&
                  incomingMsg.instagramMsgId &&
                  m.instagramMsgId === incomingMsg.instagramMsgId),
            );
            if (alreadyExists) return prev;
            return [...prev, incomingMsg];
          });

          // Smooth scroll to newest message
          setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
          }, 60);

          // Mark read if user is currently looking at active conversation
          if (
            incomingMsg.direction === 'INBOUND' &&
            typeof document !== 'undefined' &&
            !document.hidden
          ) {
            fetch(`/api/sales-chat/conversations/${selectedConversation.id}/read`, {
              method: 'POST',
              headers: { 'x-company-id': companyId },
            }).catch(() => {});
          }
        }
      }
    } else if (
      realtimeEvent.type === 'CONVERSATION_UPDATED' &&
      realtimeEvent.conversationId
    ) {
      if (selectedConversation && selectedConversation.id === realtimeEvent.conversationId) {
        setSelectedConversation((prev) =>
          prev ? { ...prev, ...(realtimeEvent.patch || {}) } : null,
        );
      }
    }
  }, [realtimeEvent, selectedConversation, companyId]);

  const loadMessages = async (conversationId: string, loadOlder = false) => {
    if (loadOlder) {
      if (loadingOlderRef.current) return;
      loadingOlderRef.current = true;
      setLoadingOlderMessages(true);
    } else {
      setLoading(true);
    }

    try {
      const params = new URLSearchParams({ limit: '30' });
      if (loadOlder && messages.length > 0) {
        // Load messages before the oldest message we have
        params.set('before', messages[0].id);
      }

      const response = await fetch(`/api/sales-chat/messages/${conversationId}?${params.toString()}`);
      const data = await response.json();
      const newMessages = data.messages || [];

      if (loadOlder) {
        // Prepend older messages
        setMessages(prev => {
          const existingIds = new Set(prev.map(m => m.id));
          const uniqueNew = (newMessages as SalesMessage[]).filter(m => !existingIds.has(m.id));
          return [...uniqueNew, ...prev];
        });
      } else {
        // Replace with recent messages
        const seen = new Set<string>();
        const uniqueMessages = (newMessages as SalesMessage[]).filter(m => {
          if (!m?.id || seen.has(m.id)) return false;
          seen.add(m.id);
          return true;
        });
        setMessages(uniqueMessages);
        // Scroll to bottom after loading recent messages
        setTimeout(() => scrollToBottom(), 100);
      }

      setHasMoreMessages(data.hasMore || false);
    } catch (error) {
      logger.error('Error loading messages:', error);
    } finally {
      if (loadOlder) {
        loadingOlderRef.current = false;
        setLoadingOlderMessages(false);
      } else {
        setLoading(false);
      }
    }
  };

  // Load older messages when scrolling to top
  useEffect(() => {
    if (!messagesStartRef.current || !hasMoreMessages || loadingOlderMessages || !selectedConversation) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMoreMessages && !loadingOlderMessages && selectedConversation) {
          loadMessages(selectedConversation.id, true);
        }
      },
      { root: messagesContainerRef.current, rootMargin: '100px', threshold: 0 }
    );

    observer.observe(messagesStartRef.current);
  return () => observer.disconnect();
  }, [hasMoreMessages, loadingOlderMessages, selectedConversation?.id]);

  const handleSendMessage = async (textToSend?: string, mediaUrl?: string, messageType?: string) => {
    const text = textToSend !== undefined ? textToSend : newMessage;
    if (!selectedConversation || (!text.trim() && !mediaUrl) || sending) return;

    setSending(true);
    try {
      await onSendMessage(selectedConversation.id, text, mediaUrl, messageType);
      if (textToSend === undefined) {
        setNewMessage('');
        currentDraftRef.current = '';
      }
      if (selectedConversation?.id) {
        delete draftsRef.current[selectedConversation.id];
      }
      // Smart takeover auto-pauses AI immediately in local state
      setSelectedConversation(prev => prev ? { ...prev, isAiActive: false } : null);
      await loadMessages(selectedConversation.id);
      if (onRefreshConversations) {
        onRefreshConversations();
      }
    } catch (error: any) {
      logger.error('Error sending message:', error);
      toast.error(error?.message || 'Failed to deliver message to Instagram', 'Instagram Delivery');
    } finally {
      setSending(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Canned shortcuts filtering & selection + Master Asset shortcuts
  const allAvailableShortcuts = useMemo(() => {
    const assetShortcuts = [
      ...(masterAssets.payment_links[0]
        ? [{ id: 'sc-pay', shortcut: '/pay', title: `Payment Link (${masterAssets.payment_links[0].title})`, message: masterAssets.payment_links[0].hook }]
        : []),
      ...(masterAssets.calendars[0]
        ? [{ id: 'sc-cal', shortcut: '/cal', title: `Booking Calendar (${masterAssets.calendars[0].title})`, message: masterAssets.calendars[0].hook }]
        : []),
      ...(masterAssets.testimonials[0]
        ? [{ id: 'sc-proof', shortcut: '/proof', title: `Client Proof (${masterAssets.testimonials[0].title})`, message: masterAssets.testimonials[0].hook }]
        : []),
      ...(masterAssets.docs[0]
        ? [{ id: 'sc-doc', shortcut: '/doc', title: `Resource Document (${masterAssets.docs[0].title})`, message: masterAssets.docs[0].hook }]
        : []),
    ];
    return [...cannedShortcuts, ...assetShortcuts];
  }, [cannedShortcuts, masterAssets]);

  const filteredShortcuts = useMemo(() => {
    if (!shortcutFilter) return allAvailableShortcuts;
    const q = shortcutFilter.toLowerCase().replace('/', '').trim();
    if (!q) return allAvailableShortcuts;
    return allAvailableShortcuts.filter(
      (s) =>
        s.shortcut.toLowerCase().includes(q) ||
        s.title.toLowerCase().includes(q) ||
        s.message.toLowerCase().includes(q)
    );
  }, [allAvailableShortcuts, shortcutFilter]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setNewMessage(val);

    const words = val.split(/\s+/);
    const lastWord = words[words.length - 1] || '';
    if (lastWord.startsWith('/')) {
      setShortcutFilter(lastWord);
      setShowShortcutPopup(true);
      setSelectedShortcutIndex(0);
    } else {
      setShowShortcutPopup(false);
    }
  };

  const handleSelectShortcut = (shortcut: { shortcut: string; message: string }) => {
    const words = newMessage.split(/\s+/);
    if (words.length > 0 && words[words.length - 1].startsWith('/')) {
      words[words.length - 1] = shortcut.message;
      setNewMessage(words.join(' '));
    } else {
      setNewMessage((prev) => (prev ? `${prev} ${shortcut.message}` : shortcut.message));
    }
    setShowShortcutPopup(false);
  };

  const handleAssignConversation = async (conversationId: string, assignedToUserId: string | null) => {
    if (isViewer) return;
    try {
      const res = await fetch('/api/sales-chat/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId, assignedToUserId }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to assign conversation');
      }
      const data = await res.json();
      setSelectedConversation((prev) =>
        prev && prev.id === conversationId
          ? {
              ...prev,
              assignedToUserId: data.assignedToUserId,
              assignedTo: data.assignedTo,
              assignedAt: data.assignedAt,
              ...(data.isAiActive !== undefined ? { isAiActive: data.isAiActive } : {}),
            }
          : prev,
      );
      if (onRefreshConversations) await onRefreshConversations(true);
      toast.success(assignedToUserId ? 'Conversation assigned' : 'Conversation unassigned');
    } catch (error: any) {
      toast.error('Assignment failed', error.message || 'Could not update assignee');
    }
  };

  const handleArchiveConversation = async (conversationId: string, archived: boolean) => {
    if (isViewer) return;
    try {
      const res = await fetch('/api/sales-chat/archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId, archived }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to update archive status');
      }
      if (selectedConversation?.id === conversationId) {
        setSelectedConversation(null);
      }
      if (onRefreshConversations) await onRefreshConversations(true);
      toast.success(archived ? 'Conversation archived' : 'Conversation restored to Open');
    } catch (error: any) {
      toast.error('Action failed', error.message || 'Could not update archive status');
    }
  };

  const handleBulkManageConversations = async (
    conversationIds: string[],
    action: 'assign' | 'archive' | 'unarchive',
    assignedToUserId?: string | null,
    assignedToUserIds?: string[],
  ) => {
    if (isViewer || conversationIds.length === 0) return;
    try {
      const res = await fetch('/api/sales-chat/conversations/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationIds, action, assignedToUserId, assignedToUserIds }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Bulk action failed');
      }
      const data = await res.json();
      if (selectedConversation && conversationIds.includes(selectedConversation.id) && action !== 'assign') {
        setSelectedConversation(null);
      }
      if (onRefreshConversations) await onRefreshConversations(true);
      toast.success(`Updated ${data.updatedCount ?? conversationIds.length} conversations`);
    } catch (error: any) {
      toast.error('Bulk action failed', error.message || 'Could not update selected conversations');
    }
  };

  return (
    <div className="flex flex-1 min-h-0 min-w-0 w-full max-w-full bg-white/80 backdrop-blur-xl rounded-2xl border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
      <ConversationsSidebar
        conversations={conversations}
        totalCount={totalCount}
        loadingList={loadingList}
        onRefreshConversations={onRefreshConversations}
        searchQuery={searchQuery}
        onSearchQueryChange={onSearchQueryChange}
        hasMore={hasMore}
        loadingMore={loadingMore}
        onLoadMore={onLoadMore}
        filter={filter}
        onFilterChange={onFilterChange}
        custody={custody}
        onCustodyChange={onCustodyChange}
        selectedStage={selectedStage}
        onStageChange={onStageChange}
        selectedTag={selectedTag}
        onTagChange={onTagChange}
        sortBy={sortBy}
        onSortByChange={onSortByChange}
        assignee={assignee}
        onAssigneeChange={onAssigneeChange}
        showArchived={showArchived}
        onShowArchivedChange={onShowArchivedChange}
        teamMembers={teamMembers}
        userRole={effectiveRole}
        isViewer={isViewer}
        onBulkManageConversations={handleBulkManageConversations}
        selectedConversation={selectedConversation}
        handleSelectConversation={handleSelectConversation}
        handleSyncAllMeta={handleSyncAllMeta}
        isSyncingAllMeta={isSyncingAllMeta}
        pipelineConfig={pipelineConfig}
        readConversationIds={readConversationIds}
        loadMoreSentinelRef={loadMoreSentinelRef}
        showConversationList={showConversationList}
        realtimeStatus={realtimeStatus}
      />

      <MainChatArea
        selectedConversation={selectedConversation}
        realtimeStatus={realtimeStatus}
        showConversationList={showConversationList}
        setShowConversationList={setShowConversationList}
        showRightSidebar={showRightSidebar}
        setShowRightSidebar={setShowRightSidebar}
        pipelineConfig={pipelineConfig}
        setShowDealModal={setShowDealModal}
        onToggleAI={onToggleAI}
        isSyncingMeta={isSyncingMeta}
        handleSyncMeta={handleSyncMeta}
        messagesContainerRef={messagesContainerRef}
        messagesEndRef={messagesEndRef}
        messagesStartRef={messagesStartRef}
        loading={loading}
        messages={messages}
        hasMoreMessages={hasMoreMessages}
        loadingOlderMessages={loadingOlderMessages}
        suggestedReplies={suggestedReplies}
        setSuggestedReplies={setSuggestedReplies}
        loadingSuggestions={loadingSuggestions}
        handleGetSuggestedReplies={handleGetSuggestedReplies}
        isWhisperMode={isWhisperMode}
        setIsWhisperMode={setIsWhisperMode}
        whisperDraft={whisperDraft}
        setWhisperDraft={setWhisperDraft}
        isSendingWhisper={isSendingWhisper}
        handleSendWhisperNote={handleSendWhisperNote}
        showAssetLauncher={showAssetLauncher}
        setShowAssetLauncher={setShowAssetLauncher}
        activeAssetTab={activeAssetTab}
        setActiveAssetTab={setActiveAssetTab}
        masterAssets={masterAssets}
        handleSendMessage={handleSendMessage}
        showShortcutPopup={showShortcutPopup}
        setShowShortcutPopup={setShowShortcutPopup}
        filteredShortcuts={filteredShortcuts}
        selectedShortcutIndex={selectedShortcutIndex}
        setSelectedShortcutIndex={setSelectedShortcutIndex}
        handleSelectShortcut={handleSelectShortcut}
        newMessage={newMessage}
        setNewMessage={setNewMessage}
        handleInputChange={handleInputChange}
        sending={sending}
        isViewer={isViewer}
        userRole={effectiveRole}
        teamMembers={teamMembers}
        currentUserId={currentUserId}
        onAssignConversation={handleAssignConversation}
        onArchiveConversation={handleArchiveConversation}
      >
        <LeadDetailsDrawer
          selectedConversation={selectedConversation}
          showRightSidebar={showRightSidebar}
          setShowRightSidebar={setShowRightSidebar}
          handleUpdateStatus={handleUpdateStatus}
          isViewer={isViewer}
          userRole={effectiveRole}
          teamMembers={teamMembers}
          currentUserId={currentUserId}
          onAssignConversation={handleAssignConversation}
          pipelineConfig={pipelineConfig}
          loadingFollowUps={loadingFollowUps}
          followUps={followUps}
          actionFollowUpId={actionFollowUpId}
          handleCancelFollowUp={handleCancelFollowUp}
          handleSendFollowUpNow={handleSendFollowUpNow}
          copiedText={copiedText}
          handleCopy={handleCopy}
          handleAddTag={handleAddTag}
          handleRemoveTag={handleRemoveTag}
          refreshConversation={refreshConversation}
          showDrawerAddNote={showDrawerAddNote}
          setShowDrawerAddNote={setShowDrawerAddNote}
          drawerNoteText={drawerNoteText}
          setDrawerNoteText={setDrawerNoteText}
          isSubmittingDrawerNote={isSubmittingDrawerNote}
          handleAddDrawerNote={handleAddDrawerNote}
          currentUserName={currentUserName}
          internalNotes={internalNotes}
          handleRunSelfReflection={handleRunSelfReflection}
          isRunningReflection={isRunningReflection}
          drawerObjectionSearch={drawerObjectionSearch}
          setDrawerObjectionSearch={setDrawerObjectionSearch}
          drawerObjections={drawerObjections}
          filteredDrawerObjections={filteredDrawerObjections}
          setNewMessage={setNewMessage}
          setShowDealModal={setShowDealModal}
        />
      </MainChatArea>

      <DealWonModal
        showDealModal={showDealModal}
        setShowDealModal={setShowDealModal}
        selectedConversation={selectedConversation}
        dealAmount={dealAmount}
        setDealAmount={setDealAmount}
        dealNotes={dealNotes}
        setDealNotes={setDealNotes}
        handleRecordDeal={handleRecordDeal}
        savingDeal={savingDeal}
      />

      <CelebrationOverlay
        showCelebration={showCelebration}
        setShowCelebration={setShowCelebration}
        dealAmount={dealAmount}
      />
    </div>
  );
}
