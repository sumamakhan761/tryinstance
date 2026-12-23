"use client";

import React, { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, RotateCcw, Send, Sliders } from "lucide-react";

export interface SimulatorMessage {
  sender: "user" | "ai";
  text: string;
  time: string;
}

interface SandboxSimulatorTabProps {
  simulatorMessages: SimulatorMessage[];
  setSimulatorMessages: React.Dispatch<React.SetStateAction<SimulatorMessage[]>>;
  simulatorInput: string;
  setSimulatorInput: React.Dispatch<React.SetStateAction<string>>;
  isSimulatorTyping: boolean;
  handleSimulatorSend: () => Promise<void>;
  simTelemetry: {
    activeSetup: string;
    detectedIntent: string;
    deployedLink: string;
    recommendedRoute: string;
    appliedPlaybook: string;
  };
}

export function SandboxSimulatorTab({
  simulatorMessages,
  setSimulatorMessages,
  simulatorInput,
  setSimulatorInput,
  isSimulatorTyping,
  handleSimulatorSend,
  simTelemetry,
}: SandboxSimulatorTabProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [simulatorMessages.length, isSimulatorTyping]);

  return (
    <div className="t-card p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900 tracking-tight">
              In-Settings Testing Sandbox & AI Simulator
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Simulate inbound direct messages, evaluate objection handling, and inspect agent telemetry.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setSimulatorMessages([
                {
                  sender: "ai",
                  text: "Hey there! Thanks for reaching out. How can I help you today?",
                  time: "Just now",
                },
              ])
            }
            className="group inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-180" />
            <span>Clear Chat</span>
          </button>
        </div>
      </div>

      {/* Test Persona Quick Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 text-xs">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
          Test Personas:
        </span>
        {[
          { label: "Casual Inquirer", msg: "Hey, just curious how your system works?" },
          { label: "Price Skeptic", msg: "This seems really expensive. Why should I pay this?" },
          { label: "VIP Enterprise", msg: "We have 30 team members and want enterprise onboarding right now. Can someone send an invoice?" },
          { label: "Exit Intent", msg: "Please stop sending automated messages and unsubscribe me." },
        ].map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setSimulatorInput(p.msg)}
            className="t-btn-outline px-3 py-1.5 text-slate-700 hover:text-blue-700 text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Mock DM Container */}
      <div className="rounded-2xl bg-slate-50/60 shadow-[0_0_0_1px_rgba(0,0,0,0.07),0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden flex flex-col h-80">
        {/* Mock Header */}
        <div className="px-4 py-2.5 bg-white border-b border-slate-200/70 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 p-0.5">
              <div className="w-full h-full rounded-full bg-white flex items-center justify-center">
                <Bot className="w-3.5 h-3.5 text-purple-600" />
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <span>Global AI Sales Agent</span>
              </p>
              <p className="text-[10px] text-emerald-600 font-medium flex items-center gap-1">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Active in Sandbox</span>
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100">
            Preview Mode
          </span>
        </div>

        {/* Messages Stream */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-3 text-xs"
        >
          <AnimatePresence initial={false}>
            {simulatorMessages.map((m, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[75%] rounded-2xl px-3.5 py-2 leading-relaxed ${
                    m.sender === "user"
                      ? "bg-blue-600 text-white rounded-br-xs shadow-[0_1px_2px_rgba(37,99,235,0.22)]"
                      : "bg-white text-slate-800 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)] rounded-bl-xs"
                  }`}
                >
                  {m.text}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {isSimulatorTyping && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              className="flex justify-start"
            >
              <div className="bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)] rounded-2xl px-3.5 py-2.5 text-xs text-slate-500 rounded-bl-xs flex items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce [animation-delay:0ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce [animation-delay:120ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce [animation-delay:240ms]" />
                </span>
                <span className="text-[11px] font-medium">Agent is drafting reply...</span>
              </div>
            </motion.div>
          )}
        </div>

        {/* Simulator Input Bar */}
        <div className="p-2.5 bg-white border-t border-slate-200/70 flex items-center gap-2">
          <input
            type="text"
            value={simulatorInput}
            onChange={(e) => setSimulatorInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSimulatorSend();
              }
            }}
            placeholder="Type a test prospect message..."
            className="t-input flex-1 text-xs px-3 py-2 placeholder-slate-400"
          />
          <button
            type="button"
            aria-label="Send test message"
            onClick={handleSimulatorSend}
            disabled={isSimulatorTyping || !simulatorInput.trim()}
            className="t-btn-primary group inline-flex h-8.5 w-8.5 items-center justify-center shrink-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-blue-400/50"
          >
            <Send className="w-3.5 h-3.5 transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-[1px] group-hover:-translate-y-[1px]" />
          </button>
        </div>
      </div>

      {/* Agent Thought & Telemetry Inspector Card */}
      <div className="p-4 bg-slate-50/80 shadow-[0_0_0_1px_rgba(0,0,0,0.06)] rounded-2xl text-slate-800 space-y-2.5 font-mono text-xs">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200/70">
          <span className="font-bold text-amber-600 flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5" />
            <span>Agent Thought & Telemetry Inspector</span>
          </span>
          <span className="text-[10px] text-slate-400 font-medium">Live Decision Trace</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
          <div className="p-2.5 bg-white rounded-xl shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_1px_2px_rgba(0,0,0,0.02)]">
            <span className="text-slate-400 block text-[10px] mb-0.5">Active Configuration:</span>
            <span className="text-blue-600 font-semibold">{simTelemetry.activeSetup}</span>
          </div>
          <div className="p-2.5 bg-white rounded-xl shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_1px_2px_rgba(0,0,0,0.02)]">
            <span className="text-slate-400 block text-[10px] mb-0.5">Detected Intent:</span>
            <span className="text-amber-600 font-semibold">{simTelemetry.detectedIntent}</span>
          </div>
          <div className="p-2.5 bg-white rounded-xl shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_1px_2px_rgba(0,0,0,0.02)]">
            <span className="text-slate-400 block text-[10px] mb-0.5">Applied Playbook Directive:</span>
            <span className="text-purple-600 truncate block font-medium">{simTelemetry.appliedPlaybook}</span>
          </div>
          <div className="p-2.5 bg-white rounded-xl shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_1px_2px_rgba(0,0,0,0.02)]">
            <span className="text-slate-400 block text-[10px] mb-0.5">Recommended Action Route:</span>
            <span className="text-emerald-600 font-semibold">{simTelemetry.recommendedRoute}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
