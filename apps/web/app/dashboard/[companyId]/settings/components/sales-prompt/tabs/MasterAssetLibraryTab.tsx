"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  ChevronRight,
  DollarSign,
  FileText,
  ImageIcon,
  Loader2,
  Music,
  Plus,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  AiAgentBookingLink,
  AiAgentPaymentLink,
  AiAgentCustomAsset,
} from "@/lib/automation/ai-agent-types";

export interface MasterMediaAssets {
  video?: { url: string; description: string };
  videos?: Array<{ id: string; title: string; url: string; description: string }>;
  images?: Array<{ id?: string; title?: string; url: string; description: string; name?: string }>;
  voiceNotes?: Array<{ id?: string; title?: string; url: string; description: string; name?: string }>;
  testimonials?: Array<{ id?: string; title?: string; author?: string; url: string; description: string; type?: string }>;
  bookingCalendars?: AiAgentBookingLink[];
  checkoutLinks?: AiAgentPaymentLink[];
  customAssets?: AiAgentCustomAsset[];
}

interface MasterAssetLibraryTabProps {
  mediaAssets: MasterMediaAssets;
  setMediaAssets: React.Dispatch<React.SetStateAction<MasterMediaAssets>>;
  expandedSections: Record<string, boolean>;
  toggleAccordion: (section: string) => void;
  handleFileUpload: (file: File, folder: string, onUploaded: (url: string) => void) => Promise<void>;
  isUploading: string | null;
}


function AssetAccordion({
  open,
  onToggle,
  icon,
  title,
  count,
  children,
}: {
  open: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="w-full px-4 py-3 bg-slate-50/70 hover:bg-slate-50 flex items-center justify-between text-left text-xs font-bold text-slate-800 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          {icon}
          <span>{title}</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tnum ${count > 0 ? "bg-blue-50 text-blue-700" : "bg-slate-200/70 text-slate-500"
              }`}
          >
            {count}
          </span>
        </div>
        <ChevronRight
          className={`w-4 h-4 text-slate-400 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${open ? "rotate-90 text-blue-600" : ""
            }`}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="overflow-hidden border-t border-slate-100"
          >
            <div className="p-4 bg-white space-y-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function MasterAssetLibraryTab({
  mediaAssets,
  setMediaAssets,
  expandedSections,
  toggleAccordion,
  handleFileUpload,
  isUploading,
}: MasterAssetLibraryTabProps) {
  return (
    <div className="t-card p-5 space-y-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900 tracking-tight">
          Global Master Asset Repository
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Verified media links and resources the AI can recommend when leads request them. Upload files to Cloudflare R2 or paste external links directly.
        </p>
      </div>

      <div className="space-y-3">
        {/* 1. Video Walkthroughs */}
        <AssetAccordion
          open={Boolean(expandedSections.video)}
          onToggle={() => toggleAccordion("video")}
          icon={<FileText className="w-4 h-4 text-indigo-600" />}
          title="Video Walkthroughs"
          count={mediaAssets.videos?.length || 0}
        >
          <AnimatePresence initial={false}>
            {(mediaAssets.videos || []).map((v, idx) => (
              <motion.div
                key={v.id || idx}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                className="p-3.5 rounded-xl bg-slate-50/60 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] space-y-2.5 text-xs relative"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">Video #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setMediaAssets((prev) => ({
                        ...prev,
                        videos: (prev.videos || []).filter((_, i) => i !== idx),
                      }))
                    }
                    className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer p-1.5 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Title</label>
                    <input
                      type="text"
                      value={v.title || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMediaAssets((prev) => {
                          const next = [...(prev.videos || [])];
                          next[idx] = { ...next[idx], title: val };
                          return { ...prev, videos: next };
                        });
                      }}
                      placeholder="e.g. 5-Minute Platform Tour"
                      className="t-input w-full px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Video URL (Loom / YouTube / MP4)</label>
                    <input
                      type="url"
                      value={v.url || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMediaAssets((prev) => {
                          const next = [...(prev.videos || [])];
                          next[idx] = { ...next[idx], url: val };
                          return { ...prev, videos: next };
                        });
                      }}
                      placeholder="https://loom.com/share/..."
                      className="t-input w-full px-3 py-2 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Usage Description (When AI should share this)</label>
                  <input
                    type="text"
                    value={v.description || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMediaAssets((prev) => {
                        const next = [...(prev.videos || [])];
                        next[idx] = { ...next[idx], description: val };
                        return { ...prev, videos: next };
                      });
                    }}
                    placeholder="e.g. Share when prospect asks how the platform operates under the hood"
                    className="t-input w-full px-3 py-2 text-xs"
                  />
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          <button
            type="button"
            onClick={() =>
              setMediaAssets((prev) => ({
                ...prev,
                videos: [
                  ...(prev.videos || []),
                  {
                    id: `vid-${Date.now()}`,
                    title: "Product Demo",
                    url: "",
                    description: "Share when prospect asks how it works",
                  },
                ],
              }))
            }
            className="t-btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Another Video</span>
          </button>
        </AssetAccordion>

        {/* 2. Image Gallery */}
        <AssetAccordion
          open={Boolean(expandedSections.images)}
          onToggle={() => toggleAccordion("images")}
          icon={<ImageIcon className="w-4 h-4 text-emerald-600" />}
          title="Image Gallery"
          count={mediaAssets.images?.length || 0}
        >
          {(mediaAssets.images || []).map((img, idx) => (
            <div key={img.id || idx} className="p-3.5 rounded-xl bg-slate-50/60 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] space-y-2.5 text-xs relative">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">Image #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    setMediaAssets((prev) => ({
                      ...prev,
                      images: (prev.images || []).filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer p-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Image Title / Label</label>
                  <input
                    type="text"
                    value={img.title || img.name || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMediaAssets((prev) => {
                        const next = [...(prev.images || [])];
                        next[idx] = { ...next[idx], title: val };
                        return { ...prev, images: next };
                      });
                    }}
                    placeholder="e.g. Client Revenue Dashboard"
                    className="t-input w-full px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Image URL or Upload</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="url"
                      value={img.url || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMediaAssets((prev) => {
                          const next = [...(prev.images || [])];
                          next[idx] = { ...next[idx], url: val };
                          return { ...prev, images: next };
                        });
                      }}
                      placeholder="https://... or upload"
                      className="t-input flex-1 px-3 py-2 text-xs"
                    />
                    <label className="t-btn-outline inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-emerald-700 cursor-pointer shrink-0">
                      {isUploading === `img-${idx}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <UploadCloud className="w-3.5 h-3.5" />
                      )}
                      <span>{isUploading === `img-${idx}` ? "Uploading..." : "Upload"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={isUploading === `img-${idx}`}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            handleFileUpload(f, `img-${idx}`, (url) => {
                              setMediaAssets((prev) => {
                                const next = [...(prev.images || [])];
                                next[idx] = { ...next[idx], url, title: next[idx]?.title || f.name };
                                return { ...prev, images: next };
                              });
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Usage Description (What this image shows / when to send)</label>
                <input
                  type="text"
                  value={img.description || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMediaAssets((prev) => {
                      const next = [...(prev.images || [])];
                      next[idx] = { ...next[idx], description: val };
                      return { ...prev, images: next };
                    });
                  }}
                  placeholder="e.g. Visual before/after transformation proof, share when prospect asks for visual evidence"
                  className="t-input w-full px-3 py-2 text-xs"
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setMediaAssets((prev) => ({
                ...prev,
                images: [
                  ...(prev.images || []),
                  { id: `img-${Date.now()}`, title: "", url: "", description: "" },
                ],
              }))
            }
            className="t-btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Another Image</span>
          </button>
        </AssetAccordion>

        {/* 3. Voice Notes */}
        <AssetAccordion
          open={Boolean(expandedSections.voiceNotes)}
          onToggle={() => toggleAccordion("voiceNotes")}
          icon={<Music className="w-4 h-4 text-violet-600" />}
          title="Voice Notes"
          count={mediaAssets.voiceNotes?.length || 0}
        >
          {(mediaAssets.voiceNotes || []).map((vn, idx) => (
            <div key={vn.id || idx} className="p-3.5 rounded-xl bg-slate-50/60 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] space-y-2.5 text-xs relative">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">Voice Note #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    setMediaAssets((prev) => ({
                      ...prev,
                      voiceNotes: (prev.voiceNotes || []).filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer p-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Voice Note Title</label>
                  <input
                    type="text"
                    value={vn.title || vn.name || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMediaAssets((prev) => {
                        const next = [...(prev.voiceNotes || [])];
                        next[idx] = { ...next[idx], title: val };
                        return { ...prev, voiceNotes: next };
                      });
                    }}
                    placeholder="e.g. Founder Welcome Memo"
                    className="t-input w-full px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Audio URL or Upload</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="url"
                      value={vn.url || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMediaAssets((prev) => {
                          const next = [...(prev.voiceNotes || [])];
                          next[idx] = { ...next[idx], url: val };
                          return { ...prev, voiceNotes: next };
                        });
                      }}
                      placeholder="https://... or upload audio"
                      className="t-input flex-1 px-3 py-2 text-xs"
                    />
                    <label className="t-btn-outline inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-violet-700 cursor-pointer shrink-0">
                      {isUploading === `voice-${idx}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <UploadCloud className="w-3.5 h-3.5" />
                      )}
                      <span>{isUploading === `voice-${idx}` ? "Uploading..." : "Upload"}</span>
                      <input
                        type="file"
                        accept="audio/*"
                        className="hidden"
                        disabled={isUploading === `voice-${idx}`}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            handleFileUpload(f, `voice-${idx}`, (url) => {
                              setMediaAssets((prev) => {
                                const next = [...(prev.voiceNotes || [])];
                                next[idx] = { ...next[idx], url, title: next[idx]?.title || f.name };
                                return { ...prev, voiceNotes: next };
                              });
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Usage Description (When AI should send this voice note)</label>
                <input
                  type="text"
                  value={vn.description || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMediaAssets((prev) => {
                      const next = [...(prev.voiceNotes || [])];
                      next[idx] = { ...next[idx], description: val };
                      return { ...prev, voiceNotes: next };
                    });
                  }}
                  placeholder="e.g. Warm founder audio memo, share when lead asks if they will get personal help"
                  className="t-input w-full px-3 py-2 text-xs"
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setMediaAssets((prev) => ({
                ...prev,
                voiceNotes: [
                  ...(prev.voiceNotes || []),
                  { id: `vn-${Date.now()}`, title: "", url: "", description: "" },
                ],
              }))
            }
            className="t-btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Another Voice Note</span>
          </button>
        </AssetAccordion>

        {/* 4. Testimonials & Case Studies */}
        <AssetAccordion
          open={Boolean(expandedSections.testimonials)}
          onToggle={() => toggleAccordion("testimonials")}
          icon={<FileText className="w-4 h-4 text-amber-600" />}
          title="Testimonials & Proof"
          count={mediaAssets.testimonials?.length || 0}
        >
          {(mediaAssets.testimonials || []).map((t, idx) => (
            <div key={t.id || idx} className="p-3.5 rounded-xl bg-slate-50/60 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] space-y-2.5 text-xs relative">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">Testimonial #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    setMediaAssets((prev) => ({
                      ...prev,
                      testimonials: (prev.testimonials || []).filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer p-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Client / Author Name</label>
                  <input
                    type="text"
                    value={t.author || t.title || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMediaAssets((prev) => {
                        const next = [...(prev.testimonials || [])];
                        next[idx] = { ...next[idx], author: val, title: val };
                        return { ...prev, testimonials: next };
                      });
                    }}
                    placeholder="e.g. Sarah J. (Agency Founder)"
                    className="t-input w-full px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Proof URL or Upload (Image / PDF)</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="url"
                      value={t.url || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMediaAssets((prev) => {
                          const next = [...(prev.testimonials || [])];
                          next[idx] = { ...next[idx], url: val };
                          return { ...prev, testimonials: next };
                        });
                      }}
                      placeholder="https://... or upload review screenshot"
                      className="t-input flex-1 px-3 py-2 text-xs"
                    />
                    <label className="t-btn-outline inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-amber-700 cursor-pointer shrink-0">
                      {isUploading === `test-${idx}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <UploadCloud className="w-3.5 h-3.5" />
                      )}
                      <span>{isUploading === `test-${idx}` ? "Uploading..." : "Upload"}</span>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        disabled={isUploading === `test-${idx}`}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            handleFileUpload(f, `test-${idx}`, (url) => {
                              setMediaAssets((prev) => {
                                const next = [...(prev.testimonials || [])];
                                next[idx] = { ...next[idx], url, author: next[idx]?.author || f.name };
                                return { ...prev, testimonials: next };
                              });
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Result &amp; Usage Description (When AI should share this story)</label>
                <input
                  type="text"
                  value={t.description || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMediaAssets((prev) => {
                      const next = [...(prev.testimonials || [])];
                      next[idx] = { ...next[idx], description: val };
                      return { ...prev, testimonials: next };
                    });
                  }}
                  placeholder="e.g. Scaled from $8k to $42k/mo in 60 days, share when lead expresses skepticism about speed of results"
                  className="t-input w-full px-3 py-2 text-xs"
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setMediaAssets((prev) => ({
                ...prev,
                testimonials: [
                  ...(prev.testimonials || []),
                  { id: `t-${Date.now()}`, author: "", url: "", description: "" },
                ],
              }))
            }
            className="t-btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Another Testimonial</span>
          </button>
        </AssetAccordion>

        {/* 5. Booking Calendars */}
        <AssetAccordion
          open={Boolean(expandedSections.calendars)}
          onToggle={() => toggleAccordion("calendars")}
          icon={<Calendar className="w-4 h-4 text-blue-600" />}
          title="Booking Calendars"
          count={mediaAssets.bookingCalendars?.length || 0}
        >
          {(mediaAssets.bookingCalendars || []).map((b, idx) => (
            <div key={b.id || idx} className="p-3.5 rounded-xl bg-slate-50/60 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] space-y-2.5 text-xs relative">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">Calendar #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    setMediaAssets((prev) => ({
                      ...prev,
                      bookingCalendars: (prev.bookingCalendars || []).filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer p-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Calendar Title</label>
                  <input
                    type="text"
                    value={b.title || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMediaAssets((prev) => {
                        const next = [...(prev.bookingCalendars || [])];
                        next[idx] = { ...next[idx], title: val };
                        return { ...prev, bookingCalendars: next };
                      });
                    }}
                    placeholder="Title (e.g. 15-Min Discovery Call)"
                    className="t-input w-full px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Calendar URL</label>
                  <input
                    type="url"
                    value={b.url || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMediaAssets((prev) => {
                        const next = [...(prev.bookingCalendars || [])];
                        next[idx] = { ...next[idx], url: val };
                        return { ...prev, bookingCalendars: next };
                      });
                    }}
                    placeholder="https://cal.com/founder/15min"
                    className="t-input w-full px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Description / When AI should share this link</label>
                <input
                  type="text"
                  value={b.description || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMediaAssets((prev) => {
                      const next = [...(prev.bookingCalendars || [])];
                      next[idx] = { ...next[idx], description: val };
                      return { ...prev, bookingCalendars: next };
                    });
                  }}
                  placeholder="e.g. Share when prospect agrees to a 1-on-1 strategy session or meets qualification criteria"
                  className="t-input w-full px-3 py-2 text-xs"
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setMediaAssets((prev) => ({
                ...prev,
                bookingCalendars: [
                  ...(prev.bookingCalendars || []),
                  { id: `book-${Date.now()}`, title: "Discovery Call", url: "", description: "Share when prospect is qualified for a call" },
                ],
              }))
            }
            className="t-btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Another Booking Link</span>
          </button>
        </AssetAccordion>

        {/* 6. Payment Checkout Links */}
        <AssetAccordion
          open={Boolean(expandedSections.checkout)}
          onToggle={() => toggleAccordion("checkout")}
          icon={<DollarSign className="w-4 h-4 text-emerald-600" />}
          title="Payment Checkout Links"
          count={mediaAssets.checkoutLinks?.length || 0}
        >
          {(mediaAssets.checkoutLinks || []).map((c, idx) => (
            <div key={c.id || idx} className="p-3.5 rounded-xl bg-slate-50/60 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] space-y-2.5 text-xs relative">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">Checkout Link #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    setMediaAssets((prev) => ({
                      ...prev,
                      checkoutLinks: (prev.checkoutLinks || []).filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer p-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Plan / Offer Title</label>
                  <input
                    type="text"
                    value={c.title || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMediaAssets((prev) => {
                        const next = [...(prev.checkoutLinks || [])];
                        next[idx] = { ...next[idx], title: val };
                        return { ...prev, checkoutLinks: next };
                      });
                    }}
                    placeholder="Plan Name (e.g. Starter $99/mo)"
                    className="t-input w-full px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Checkout URL</label>
                  <input
                    type="url"
                    value={c.url || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMediaAssets((prev) => {
                        const next = [...(prev.checkoutLinks || [])];
                        next[idx] = { ...next[idx], url: val };
                        return { ...prev, checkoutLinks: next };
                      });
                    }}
                    placeholder="https://buy.stripe.com/..."
                    className="t-input w-full px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Description / When AI should share this link</label>
                <input
                  type="text"
                  value={c.description || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMediaAssets((prev) => {
                      const next = [...(prev.checkoutLinks || [])];
                      next[idx] = { ...next[idx], description: val };
                      return { ...prev, checkoutLinks: next };
                    });
                  }}
                  placeholder="e.g. Direct purchase link, share when prospect asks how to sign up or join"
                  className="t-input w-full px-3 py-2 text-xs"
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setMediaAssets((prev) => ({
                ...prev,
                checkoutLinks: [
                  ...(prev.checkoutLinks || []),
                  { id: `pay-${Date.now()}`, title: "Main Offer", url: "", description: "Share when prospect explicitly asks to buy" },
                ],
              }))
            }
            className="t-btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Another Checkout Link</span>
          </button>
        </AssetAccordion>

        {/* 7. Custom Asset Fields */}
        <AssetAccordion
          open={Boolean(expandedSections.custom)}
          onToggle={() => toggleAccordion("custom")}
          icon={<Plus className="w-4 h-4 text-teal-600" />}
          title="Custom Asset Fields"
          count={mediaAssets.customAssets?.length || 0}
        >
          {(mediaAssets.customAssets || []).map((ca, idx) => (
            <div key={ca.id || idx} className="p-3.5 rounded-xl bg-slate-50/60 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] space-y-2.5 text-xs relative">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700">Custom Field #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() =>
                    setMediaAssets((prev) => ({
                      ...prev,
                      customAssets: (prev.customAssets || []).filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer p-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Field Name / Resource Title</label>
                  <input
                    type="text"
                    value={ca.title || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMediaAssets((prev) => {
                        const next = [...(prev.customAssets || [])];
                        next[idx] = { ...next[idx], title: val };
                        return { ...prev, customAssets: next };
                      });
                    }}
                    placeholder="e.g. Free Notion Client Portal Template"
                    className="t-input w-full px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Resource URL or Upload File</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="url"
                      value={ca.url || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMediaAssets((prev) => {
                          const next = [...(prev.customAssets || [])];
                          next[idx] = { ...next[idx], url: val };
                          return { ...prev, customAssets: next };
                        });
                      }}
                      placeholder="https://... or upload file"
                      className="t-input flex-1 px-3 py-2 text-xs"
                    />
                    <label className="t-btn-outline inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-semibold text-teal-700 cursor-pointer shrink-0">
                      {isUploading === `custom-${idx}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <UploadCloud className="w-3.5 h-3.5" />
                      )}
                      <span>{isUploading === `custom-${idx}` ? "Uploading..." : "Upload"}</span>
                      <input
                        type="file"
                        className="hidden"
                        disabled={isUploading === `custom-${idx}`}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            handleFileUpload(f, `custom-${idx}`, (url) => {
                              setMediaAssets((prev) => {
                                const next = [...(prev.customAssets || [])];
                                next[idx] = { ...next[idx], url, title: next[idx]?.title || f.name };
                                return { ...prev, customAssets: next };
                              });
                            });
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Usage Description (When AI should share this custom asset)</label>
                <input
                  type="text"
                  value={ca.description || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMediaAssets((prev) => {
                      const next = [...(prev.customAssets || [])];
                      next[idx] = { ...next[idx], description: val };
                      return { ...prev, customAssets: next };
                    });
                  }}
                  placeholder="e.g. Free gift for interested prospects, share when lead wants a resource before booking"
                  className="t-input w-full px-3 py-2 text-xs"
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setMediaAssets((prev) => ({
                ...prev,
                customAssets: [
                  ...(prev.customAssets || []),
                  { id: `ca-${Date.now()}`, title: "", url: "", description: "" },
                ],
              }))
            }
            className="t-btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Another Custom Asset</span>
          </button>
        </AssetAccordion>
      </div>
    </div>
  );
}
