"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import {
  Eye,
  Cpu,
  Database,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Layers,
  Activity,
  Radio,
  ShieldCheck,
  Pause,
  Play,
  Workflow,
  Clock,
} from "lucide-react";
import { AnimatedSection, fadeUp, staggerContainer } from "./shared";

// ─── Types & Verified Outcomes Data Contract ──────────────────────────────────

interface OutcomeItem {
  id: string;
  num: string;
  title: string;
  layer: string;
  systemArea: string;
  status: string;
  summary: string;
  role: string;
  icon: React.ComponentType<{ className?: string }>;
  tags: string[];
  specs: { label: string; value: string }[];
}

const OUTCOMES: OutcomeItem[] = [
  {
    id: "outcome-01",
    num: "01",
    title: "Live Inspection Workflow",
    layer: "01 / INTERFACE & VISION",
    systemArea: "REAL-TIME OPERATOR COCKPIT",
    status: "IMPLEMENTED",
    summary:
      "The dashboard fuses live feed, dual detections, and measurement panels in one operator view, reducing context switching during inspection.",
    role: "Real-time operator screen validation",
    icon: Eye,
    tags: [
      "Live Feed Ingestion",
      "Dual Defect Detection",
      "Measurement Overlay",
      "px/mm Calibrator",
    ],
    specs: [
      { label: "Validation Focus", value: "Unified Operator Workspace" },
      { label: "Latency Target", value: "< 100 ms Telemetry Loop" },
      { label: "Detection Engine", value: "YOLOv8 Dual Circle + Line" },
    ],
  },
  {
    id: "outcome-02",
    num: "02",
    title: "Hardware Prototype",
    layer: "02 / EDGE HARDWARE",
    systemArea: "EMBEDDED SENSING & ACTUATION",
    status: "PROTOTYPED",
    summary:
      "Hardware prototyping with ESP32-CAM, servo pan/tilt, and battery-backed setup confirms the system can be run as a portable inspection node.",
    role: "ESP32-CAM + servo assembly implementation",
    icon: Cpu,
    tags: [
      "ESP32-CAM Vision",
      "Dual SG90 Pan/Tilt",
      "3S 11.1V Power",
      "16×2 I2C Status LCD",
    ],
    specs: [
      { label: "Validation Focus", value: "Standalone Hardware Assembly" },
      { label: "Power Architecture", value: "3S Li-ion Battery Rail" },
      { label: "Microcontroller", value: "ESP32-CAM (4MB PSRAM)" },
    ],
  },
  {
    id: "outcome-03",
    num: "03",
    title: "Data & Traceability",
    layer: "03 / CLOUD & DATA",
    systemArea: "FIREBASE PERSISTENCE & AUDIT",
    status: "INTEGRATED",
    summary:
      "Firebase-backed session storage and analytics views make inspection records traceable, searchable, and ready for reporting workflows.",
    role: "Firestore integration and session history",
    icon: Database,
    tags: [
      "Cloud Firestore",
      "Session History",
      "Audit Event Logs",
      "KPI Analytics",
    ],
    specs: [
      { label: "Validation Focus", value: "Traceability & Historical Review" },
      { label: "Data Backend", value: "Cloud Firestore + SSE" },
      { label: "Export Pipeline", value: "BullMQ Async PDF/CSV" },
    ],
  },
];

const LIFECYCLE_STEPS = [
  { step: "01", title: "Interface Workflow", desc: "Real-Time Screen" },
  { step: "02", title: "Hardware Prototype", desc: "Edge Node Assembly" },
  { step: "03", title: "Data Traceability", desc: "Firestore Analytics" },
];

const ROTATION_INTERVAL_MS = 5000;

// ─── Animation Variants ────────────────────────────────────────────────────────

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: (delay: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1], delay },
  }),
};

// ─── Main TestimonialsSection Component ───────────────────────────────────────

export function TestimonialsSection() {
  const shouldReduceMotion = useReducedMotion();
  const [active, setActive] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // ─── Automatic 5-Second Rotation with Progress Tick ───
  const resetTimer = useCallback(() => {
    setProgress(0);
    if (timerRef.current) clearInterval(timerRef.current);
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);

    if (!isPaused && !shouldReduceMotion) {
      const stepMs = 50;
      const totalSteps = ROTATION_INTERVAL_MS / stepMs;

      progressIntervalRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) return 100;
          return prev + 100 / totalSteps;
        });
      }, stepMs);

      timerRef.current = setInterval(() => {
        setActive((prev) => (prev + 1) % OUTCOMES.length);
        setProgress(0);
      }, ROTATION_INTERVAL_MS);
    }
  }, [isPaused, shouldReduceMotion]);

  useEffect(() => {
    resetTimer();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (progressIntervalRef.current)
        clearInterval(progressIntervalRef.current);
    };
  }, [resetTimer, active]);

  // Keyboard navigation handler for tab controls
  const handleKeyDown = useCallback((e: React.KeyboardEvent, index: number) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const nextIndex = (index + 1) % OUTCOMES.length;
      setActive(nextIndex);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prevIndex = (index - 1 + OUTCOMES.length) % OUTCOMES.length;
      setActive(prevIndex);
    }
  }, []);

  const activeOutcome = OUTCOMES[active];
  const ActiveIcon = activeOutcome.icon;

  return (
    <section
      className="hp-section relative overflow-hidden"
      aria-label="ReckonBot V2X Verified Project Outcomes"
    >
      {/* Background Engineering Guide Grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--sys-text-primary) 1px, transparent 1px), linear-gradient(to bottom, var(--sys-text-primary) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
        aria-hidden="true"
      />

      <div className="hp-container relative z-10">
        <AnimatedSection>
          {/* Eyebrow */}
          <motion.div
            variants={fadeUp}
            className="flex items-center justify-center gap-2 mb-2"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_30%,transparent)] text-[var(--sys-accent)]">
              <ShieldCheck
                className="w-3.5 h-3.5 text-[var(--sys-accent)]"
                aria-hidden="true"
              />
              VERIFIED PROJECT OUTCOMES // ENGINEERING EVIDENCE
            </span>
          </motion.div>

          {/* Main Heading */}
          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="hp-heading hp-heading--center"
            style={{ marginBottom: "0.5rem" }}
          >
            Verified Project Outcomes
          </motion.h2>

          {/* Subheading */}
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="hp-subheading hp-subheading--center"
            style={{ marginBottom: "2.5rem" }}
          >
            Implementation outcomes demonstrated across the software interface,
            physical edge hardware, and cloud traceability subsystems of the
            ReckonBot V2X platform.
          </motion.p>

          {/* ── Active Outcome Navigation Selector Tabs ── */}
          <motion.div
            variants={fadeUp}
            custom={0.15}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-4xl mx-auto mb-6"
            role="tablist"
            aria-label="Outcome selector tabs"
          >
            {OUTCOMES.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = active === idx;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`tab-${item.id}`}
                  aria-selected={isSelected}
                  aria-controls={`panel-${item.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onKeyDown={(e) => handleKeyDown(e, idx)}
                  onClick={() => {
                    setActive(idx);
                    setProgress(0);
                  }}
                  className={`flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[var(--sys-bg-secondary)] border-[var(--sys-accent)] text-[var(--sys-accent)] ring-2 ring-[color-mix(in_srgb,var(--sys-accent)_20%,transparent)] shadow-md"
                      : "bg-[var(--sys-bg-primary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:border-[var(--sys-accent)]/50"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      isSelected
                        ? "bg-[var(--sys-accent)] text-white border-[var(--sys-accent)]"
                        : "bg-[var(--sys-bg-tertiary)] text-[var(--sys-text-secondary)] border-[var(--sys-border)]"
                    }`}
                    aria-hidden="true"
                  >
                    <Icon className="w-4 h-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-mono font-bold opacity-75 uppercase tracking-wider">
                      {item.num} / {item.status}
                    </div>
                    <div className="text-xs font-bold text-[var(--sys-text-primary)] truncate mt-0.5">
                      {item.title}
                    </div>
                  </div>
                </button>
              );
            })}
          </motion.div>

          {/* ── Featured Active Outcome Evidence Viewport ── */}
          <motion.div
            variants={fadeUp}
            custom={0.2}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="max-w-4xl mx-auto rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] p-6 sm:p-8 shadow-xl relative overflow-hidden"
            role="region"
            aria-label="Active outcome detailed report"
          >
            {/* Top Viewport Header: Status, Layer, and Auto-Rotate Pause Trigger */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-[var(--sys-border)] font-mono text-xs">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-2 h-2 rounded-full bg-[var(--sys-accent)] animate-pulse"
                  aria-hidden="true"
                />
                <span className="text-[11px] font-bold text-[var(--sys-accent)] uppercase tracking-wider">
                  RECKONBOT V2X // OUTCOME {activeOutcome.num}
                </span>
                <span className="hidden sm:inline text-[var(--sys-border)]">
                  •
                </span>
                <span className="hidden sm:inline text-[10px] text-[var(--sys-text-secondary)]">
                  {activeOutcome.systemArea}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[color-mix(in_srgb,var(--sys-success)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-success)_30%,transparent)] text-[var(--sys-success)] font-bold text-[10px]">
                  <CheckCircle2 className="w-3 h-3 text-[var(--sys-success)]" />
                  {activeOutcome.status}
                </span>

                {/* Auto-Rotation Pause/Play Toggle Button */}
                {!shouldReduceMotion && (
                  <button
                    type="button"
                    onClick={() => setIsPaused(!isPaused)}
                    className="p-1 rounded text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] transition-colors cursor-pointer"
                    title={
                      isPaused
                        ? "Resume 5s Auto-Rotation"
                        : "Pause Auto-Rotation"
                    }
                    aria-label={isPaused ? "Resume rotation" : "Pause rotation"}
                  >
                    {isPaused ? (
                      <Play className="w-3.5 h-3.5" />
                    ) : (
                      <Pause className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Main Outcome Content Body with Fluid Fade/Scale Transition */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeOutcome.id}
                initial={{ opacity: 0, y: 10, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.99 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                id={`panel-${activeOutcome.id}`}
                role="tabpanel"
                aria-labelledby={`tab-${activeOutcome.id}`}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
              >
                {/* Left Column: Icon, Title, Summary & Tags (8 cols) */}
                <div className="lg:col-span-8 space-y-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] text-[var(--sys-accent)] shadow-xs"
                      aria-hidden="true"
                    >
                      <ActiveIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-[var(--sys-text-primary)] tracking-tight">
                        {activeOutcome.title}
                      </h3>
                      <p className="text-xs font-mono text-[var(--sys-text-secondary)]">
                        {activeOutcome.role}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm text-[var(--sys-text-primary)] leading-relaxed bg-[var(--sys-bg-primary)] p-4 rounded-2xl border border-[var(--sys-border)] shadow-xs">
                    {activeOutcome.summary}
                  </p>

                  {/* Technical Evidence Tag Matrix */}
                  <div>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--sys-text-secondary)] block mb-2">
                      Verified Capabilities &amp; Components:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {activeOutcome.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-accent)] hover:border-[var(--sys-accent)]/40 transition-colors"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column: Engineering Validation Parameters (4 cols) */}
                <div className="lg:col-span-4 p-4 rounded-2xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] space-y-2.5 font-mono text-xs">
                  <div className="text-[10px] font-bold text-[var(--sys-accent)] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5" /> Engineering Specs
                  </div>

                  {activeOutcome.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="p-2 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col gap-0.5"
                    >
                      <span className="text-[10px] text-[var(--sys-text-secondary)]">
                        {spec.label}:
                      </span>
                      <strong className="text-[11px] text-[var(--sys-text-primary)]">
                        {spec.value}
                      </strong>
                    </div>
                  ))}

                  <div className="pt-2 border-t border-[var(--sys-border)] flex items-center justify-between text-[10px] text-[var(--sys-text-secondary)]">
                    <span>STATUS:</span>
                    <strong className="text-[var(--sys-success)]">
                      {activeOutcome.status}
                    </strong>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Bottom Progress Timer Line representing 5s Auto-Rotation */}
            {!shouldReduceMotion && (
              <div className="mt-8 pt-4 border-t border-[var(--sys-border)]">
                <div className="flex items-center justify-between text-[10px] font-mono text-[var(--sys-text-secondary)] mb-1.5">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[var(--sys-accent)]" />
                    <span>
                      CYCLE: 0{active + 1} / 0{OUTCOMES.length}
                    </span>
                  </span>
                  <span>{isPaused ? "PAUSED" : "AUTO-ROTATING"}</span>
                </div>

                <div className="w-full h-1.5 bg-[var(--sys-bg-tertiary)] rounded-full overflow-hidden border border-[var(--sys-border)]">
                  <div
                    className="h-full bg-[var(--sys-accent)] transition-all duration-75 ease-linear rounded-full"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            )}
          </motion.div>

          {/* ── Full Lifecycle Engineering Summary Strip ── */}
          <motion.div
            variants={fadeUp}
            custom={0.25}
            className="mt-8 max-w-4xl mx-auto p-4 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col sm:flex-row items-center justify-between gap-4 font-mono text-xs shadow-xs"
          >
            <div className="flex items-center gap-2">
              <Workflow className="w-4 h-4 text-[var(--sys-accent)]" />
              <span className="font-bold text-[var(--sys-text-primary)] uppercase">
                Lifecycle Pathway:
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 flex-1 text-center">
              {LIFECYCLE_STEPS.map((step, idx) => (
                <div
                  key={step.title}
                  className="p-2 rounded-xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] flex flex-col items-center justify-center"
                >
                  <span className="text-[9px] font-bold text-[var(--sys-accent)]">
                    {step.step}
                  </span>
                  <span className="text-[11px] font-bold text-[var(--sys-text-primary)]">
                    {step.title}
                  </span>
                  <span className="text-[9px] text-[var(--sys-text-secondary)]">
                    {step.desc}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatedSection>
      </div>
    </section>
  );
}

export default TestimonialsSection;
