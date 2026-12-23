"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HelpCircle, Plus, Search, Trash2 } from "lucide-react";
import {
  AiAgentObjectionPlaybookConfig,
  AiAgentObjectionItem,
} from "@/lib/automation/ai-agent-types";

interface ObjectionPlaybookTabProps {
  objectionPlaybook: AiAgentObjectionPlaybookConfig;
  setObjectionPlaybook: React.Dispatch<React.SetStateAction<AiAgentObjectionPlaybookConfig>>;
  activeObjectionCategory: string;
  setActiveObjectionCategory: React.Dispatch<React.SetStateAction<string>>;
  objectionSearchQuery: string;
  setObjectionSearchQuery: React.Dispatch<React.SetStateAction<string>>;
}

export function ObjectionPlaybookTab({
  objectionPlaybook,
  setObjectionPlaybook,
  activeObjectionCategory,
  setActiveObjectionCategory,
  objectionSearchQuery,
  setObjectionSearchQuery,
}: ObjectionPlaybookTabProps) {
  return (
        <div className="space-y-6">
          <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-blue-600" />
                  <span>Master Objection Playbook & FAQ Counter-Bank</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Arm your autonomous sales agent with pre-approved counters, reframing techniques, and proof assets.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={objectionPlaybook.enabled ?? true}
                  onChange={(e) =>
                    setObjectionPlaybook({
                      ...objectionPlaybook,
                      enabled: e.target.checked,
                    })
                  }
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            {objectionPlaybook.enabled && (
              <div className="space-y-4">
                {/* Search & Category Filter Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="relative w-full sm:w-72">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={objectionSearchQuery}
                      onChange={(e) => setObjectionSearchQuery(e.target.value)}
                      placeholder="Search objections..."
                      className="t-input text-xs pl-8 pr-3 py-2 w-full placeholder-slate-400"
                    />
                  </div>
                  <div className="seg-track relative p-1 inline-flex items-center gap-0.5 flex-wrap">
                    {[
                      { id: "all", label: "All" },
                      { id: "pricing", label: "Pricing" },
                      { id: "timing", label: "Timing" },
                      { id: "trust", label: "Trust & Proof" },
                      { id: "authority", label: "Authority" },
                    ].map((cat) => {
                      const isActive = activeObjectionCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setActiveObjectionCategory(cat.id)}
                          className={`relative px-3 py-1 rounded-full text-xs font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-blue-400/50 ${
                            isActive
                              ? "text-blue-700"
                              : "text-slate-600 hover:text-blue-700/80"
                          }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="objection-category-pill"
                              transition={{ type: "spring", stiffness: 500, damping: 30 }}
                              className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.06),0_2px_8px_-2px_rgba(29,78,216,0.12)] ring-1 ring-blue-700/15"
                            />
                          )}
                          <span className="relative z-10">{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Objection Items List: Editable Title Input + Answer Textarea (NO Tags) */}
                <div className="space-y-3">
                  <AnimatePresence initial={false}>
                  {(objectionPlaybook.items || [])
                    .filter((item) => {
                      const matchesCategory =
                        activeObjectionCategory === "all" ||
                        (item.category || "").toLowerCase() === activeObjectionCategory.toLowerCase();
                      const objText = (item.objection || item.question || "").toLowerCase();
                      const counterText = (item.counterPrompt || item.answer || "").toLowerCase();
                      const matchesQuery =
                        !objectionSearchQuery ||
                        objText.includes(objectionSearchQuery.toLowerCase()) ||
                        counterText.includes(objectionSearchQuery.toLowerCase());
                      return matchesCategory && matchesQuery;
                    })
                    .map((item, idx) => (
                      <motion.div
                        key={item.id || idx}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                        className="p-4 bg-slate-50 border border-slate-200/90 rounded-xl space-y-3 relative group"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex-1">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                              Objection Title / Customer Question
                            </label>
                            <input
                              type="text"
                              value={item.objection || item.question || ""}
                              onChange={(e) => {
                                const updated = [...(objectionPlaybook.items || [])];
                                updated[idx] = {
                                  ...updated[idx],
                                  objection: e.target.value,
                                  question: e.target.value,
                                };
                                setObjectionPlaybook({
                                  ...objectionPlaybook,
                                  items: updated,
                                });
                              }}
                              placeholder="e.g. Too expensive / Do not have the budget right now"
                              className="w-full text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:border-blue-500 focus:outline-none"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setObjectionPlaybook({
                                ...objectionPlaybook,
                                items: (objectionPlaybook.items || []).filter((_, i) => i !== idx),
                              });
                            }}
                            className="text-slate-400 hover:text-red-600 cursor-pointer p-1.5 rounded-lg hover:bg-red-50 transition-colors mt-4"
                            title="Delete Objection"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div>
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                            Approved Answer / AI Counter Response
                          </label>
                          <textarea
                            value={item.counterPrompt || item.answer || ""}
                            onChange={(e) => {
                              const updated = [...(objectionPlaybook.items || [])];
                              updated[idx] = {
                                ...updated[idx],
                                counterPrompt: e.target.value,
                                answer: e.target.value,
                              };
                              setObjectionPlaybook({
                                ...objectionPlaybook,
                                items: updated,
                              });
                            }}
                            rows={3}
                            placeholder="Write the exact counter rebuttal or instructions the AI must use..."
                            className="w-full text-xs text-slate-700 bg-white border border-slate-200 rounded-lg p-2.5 focus:border-blue-500 focus:outline-none leading-relaxed"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                            Optional Linked Resource URL
                          </label>
                          <input
                            type="text"
                            value={item.resourceLink || item.assetUrl || ""}
                            onChange={(e) => {
                              const updated = [...(objectionPlaybook.items || [])];
                              updated[idx] = {
                                ...updated[idx],
                                resourceLink: e.target.value,
                                assetUrl: e.target.value,
                              };
                              setObjectionPlaybook({
                                ...objectionPlaybook,
                                items: updated,
                              });
                            }}
                            placeholder="https://... (e.g. video case study or payment link to deploy)"
                            className="w-full text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-3 py-1.5 focus:border-blue-500 focus:outline-none"
                          />
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>

                {/* Add New Objection Item Button */}
                <button
                  type="button"
                  onClick={() => {
                    const newItem: AiAgentObjectionItem = {
                      id: `obj-${Date.now()}`,
                      objection: "",
                      question: "",
                      counterPrompt: "",
                      answer: "",
                      resourceLink: "",
                    };
                    setObjectionPlaybook({
                      ...objectionPlaybook,
                      items: [...(objectionPlaybook.items || []), newItem],
                    });
                  }}
                  className="t-btn-outline w-full py-2.5 text-xs font-semibold text-blue-700 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Custom Objection Counter</span>
                </button>
              </div>
            )}
          </div>
        </div>
  );
}
