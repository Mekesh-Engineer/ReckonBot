"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Sparkles,
  Play,
  ArrowRight,
  Radio,
  Workflow,
  Crosshair,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { AnimatedSection, scaleIn } from "./shared";

// ─── Pipeline Dataflow Stages ──────────────────────────────────────────────────

const PIPELINE_FLOW = [
  { label: "CAPTURE", detail: "ESP32-CAM" },
  { label: "DETECT", detail: "YOLOv8n" },
  { label: "MEASURE", detail: "px/mm Depth" },
  { label: "CONTROL", detail: "LEDC PWM" },
  { label: "ANALYZE", detail: "Firestore" },
];

// ─── Main CtaBanner Component ──────────────────────────────────────────────────

export function CtaBanner() {
  const shouldReduceMotion = useReducedMotion();
  const [isPrimaryHovered, setIsPrimaryHovered] = useState(false);
  const [isSecondaryHovered, setIsSecondaryHovered] = useState(false);

  return (
    <section
      className="hp-section hp-section--tight relative overflow-hidden"
      aria-label="ReckonBot V2X Command Center Entrypoint"
    >
      <div className="hp-container relative z-10">
        <AnimatedSection>
          <motion.div
            variants={scaleIn}
            className="hp-cta-banner relative rounded-3xl p-6 sm:p-10 lg:p-14 overflow-hidden border border-[var(--sys-border)] bg-gradient-to-br from-[#09090b] via-[#12141c] to-[#000000] shadow-2xl text-center font-sans"
          >
            {/* ── Background Grid & Dot Pattern ── */}
            <div className="hp-cta-banner__dots" aria-hidden="true" />

            {/* Subtle Atmospheric Glow Accent */}
            <div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[340px] rounded-full pointer-events-none opacity-20"
              style={{
                background:
                  "radial-gradient(circle, var(--sys-accent) 0%, transparent 70%)",
              }}
              aria-hidden="true"
            />

            {/* ── Corner Framing HUD Markers ── */}
            {(
              ["top-left", "top-right", "bottom-left", "bottom-right"] as const
            ).map((pos) => (
              <div
                key={pos}
                style={{
                  position: "absolute",
                  [pos.includes("top") ? "top" : "bottom"]: 14,
                  [pos.includes("left") ? "left" : "right"]: 14,
                  borderTop: pos.includes("top")
                    ? "2px solid rgba(56,189,248,0.35)"
                    : "none",
                  borderBottom: pos.includes("bottom")
                    ? "2px solid rgba(56,189,248,0.35)"
                    : "none",
                  borderLeft: pos.includes("left")
                    ? "2px solid rgba(56,189,248,0.35)"
                    : "none",
                  borderRight: pos.includes("right")
                    ? "2px solid rgba(56,189,248,0.35)"
                    : "none",
                  width: 14,
                  height: 14,
                }}
                aria-hidden="true"
              />
            ))}

            {/* ── Decorative Orbital Geometry ── */}
            {!shouldReduceMotion && (
              <>
                {/* Large Orbital Path */}
                <motion.div
                  style={{
                    position: "absolute",
                    top: "8%",
                    right: "5%",
                    width: 100,
                    height: 100,
                    borderRadius: "50%",
                    border: "1.5px dashed rgba(56, 189, 248, 0.25)",
                    pointerEvents: "none",
                  }}
                  animate={{ rotate: 360, scale: [1, 1.05, 1] }}
                  transition={{
                    rotate: { duration: 24, repeat: Infinity, ease: "linear" },
                    scale: { duration: 6, repeat: Infinity, ease: "easeInOut" },
                  }}
                  aria-hidden="true"
                >
                  <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[var(--sys-accent)] shadow-[0_0_8px_var(--sys-accent)]" />
                </motion.div>

                {/* Angled Rotating Geometric Accent */}
                <motion.div
                  style={{
                    position: "absolute",
                    bottom: "10%",
                    left: "5%",
                    width: 52,
                    height: 52,
                    border: "1.5px solid rgba(255, 255, 255, 0.12)",
                    borderRadius: 12,
                    pointerEvents: "none",
                  }}
                  animate={{ rotate: [30, 60, 30], y: [0, -6, 0] }}
                  transition={{
                    duration: 8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  aria-hidden="true"
                />
              </>
            )}

            {/* ── Command Center Technical Top Bar ── */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 sm:mb-8 border-b border-slate-800/80 font-mono text-xs">
              <div className="flex items-center gap-2 text-[var(--sys-accent)]">
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="text-[11px] font-bold tracking-widest uppercase">
                  RECKONBOT V2X // COMMAND CENTER ENTRY
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 font-bold text-[10px]">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"
                  aria-hidden="true"
                />
                <span>READY TO EXPLORE</span>
              </div>
            </div>

            {/* ── Heading & Description ── */}
            <div className="relative z-10 max-w-3xl mx-auto mb-8">
              <h2 className="hp-cta-banner__title text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight mb-3">
                Ready to Command the ReckonBot V2X Fleet?
              </h2>

              <p className="text-xs sm:text-sm text-slate-400 max-w-2xl mx-auto leading-relaxed">
                Launch the live dashboard, connect your camera source, and
                explore how detection, measurement, teleoperation, and analytics
                connect end-to-end across the full robotics stack.
              </p>
            </div>

            {/* ── Main Action CTAs ── */}
            <div className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
              {/* Primary CTA: /admin */}
              <div className="w-full sm:w-auto flex flex-col items-center">
                <a
                  href="/admin"
                  onMouseEnter={() => setIsPrimaryHovered(true)}
                  onMouseLeave={() => setIsPrimaryHovered(false)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl font-mono text-xs font-bold bg-white text-slate-950 hover:bg-slate-100 shadow-lg shadow-white/10 hover:shadow-white/20 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer group"
                >
                  <Sparkles
                    className="w-4 h-4 text-blue-600"
                    aria-hidden="true"
                  />
                  <span>OPEN ADMIN DASHBOARD</span>
                  <ArrowRight
                    className={`w-3.5 h-3.5 text-slate-950 transition-transform ${
                      isPrimaryHovered ? "translate-x-1" : ""
                    }`}
                    aria-hidden="true"
                  />
                </a>
                <span className="text-[10px] font-mono text-slate-500 mt-1.5 hidden sm:block">
                  Explore working cockpit &amp; controls
                </span>
              </div>

              {/* Secondary CTA: #demo */}
              <div className="w-full sm:w-auto flex flex-col items-center">
                <a
                  href="#demo"
                  onMouseEnter={() => setIsSecondaryHovered(true)}
                  onMouseLeave={() => setIsSecondaryHovered(false)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl font-mono text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-sky-500/50 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer group"
                >
                  <Play
                    className={`w-3.5 h-3.5 text-sky-400 fill-current transition-transform ${
                      isSecondaryHovered ? "scale-110" : ""
                    }`}
                    aria-hidden="true"
                  />
                  <span>JUMP TO LIVE PREVIEW</span>
                </a>
                <span className="text-[10px] font-mono text-slate-500 mt-1.5 hidden sm:block">
                  View real-time vision viewport
                </span>
              </div>
            </div>

            {/* ── System Pipeline Workflow Breadcrumb Strip ── */}
            <div className="relative z-10 pt-6 border-t border-slate-800/80 max-w-2xl mx-auto">
              <div className="flex items-center justify-center gap-2 mb-3 text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                <Workflow
                  className="w-3 h-3 text-[var(--sys-accent)]"
                  aria-hidden="true"
                />
                <span>Continuous Pipeline Dataflow</span>
              </div>

              {/* 5-Stage Step Flow */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center font-mono">
                {PIPELINE_FLOW.map((stage, idx) => (
                  <div
                    key={stage.label}
                    className="p-2 rounded-xl bg-slate-900/60 border border-slate-800 flex flex-col items-center justify-center"
                  >
                    <span className="text-[10px] font-bold text-white tracking-wider">
                      {stage.label}
                    </span>
                    <span className="text-[9px] text-[var(--sys-accent)] mt-0.5">
                      {stage.detail}
                    </span>
                    {idx < PIPELINE_FLOW.length - 1 && (
                      <span className="text-slate-600 font-bold hidden sm:block absolute -right-2 top-1/2 -translate-y-1/2">
                        →
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Bottom Architectural Guarantee */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[10px] font-mono text-slate-500">
                <span className="flex items-center gap-1 text-slate-400">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />{" "}
                  Multi-Tier Safety Guard Active
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-slate-400">
                  <Zap className="w-3 h-3 text-sky-400" /> Sub-50ms Braking
                  Latency
                </span>
              </div>
            </div>
          </motion.div>
        </AnimatedSection>
      </div>
    </section>
  );
}

export default CtaBanner;
