"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  motion,
  AnimatePresence,
  useInView,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import {
  Crosshair,
  Maximize2,
  Minimize2,
  Activity,
  Zap,
  Info,
  Layers,
  X,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Radio,
  Sparkles,
  Eye,
  Shield,
  HelpCircle,
  Video,
} from "lucide-react";
import inspectorInterfaceImage from "@/assets/image.png";
import { AnimatedSection, fadeUp } from "./shared";

// ─── Detection Bounding Box Definitions ────────────────────────────────────────

export interface DetectionBox {
  id: string;
  label: string;
  shortLabel: string;
  className: string;
  confidence: number;
  variant: "ok" | "defect" | "warning";
  distanceM: number;
  style: { top: string; left: string; width: string; height: string };
  delay: number;
  description: string;
}

const DETECTION_BOXES: DetectionBox[] = [
  {
    id: "det-01",
    label: "ROBOT UNIT · 73.5%",
    shortLabel: "ROBOT · 73.5%",
    className: "Autonomous Rover Unit",
    confidence: 0.735,
    variant: "ok",
    distanceM: 2.8,
    style: { top: "35%", left: "55%", width: "12%", height: "24%" },
    delay: 0.2,
    description:
      "Active 4WD differential drive mobile robot unit on navigation lane.",
  },
  {
    id: "det-02",
    label: "WORKER · 91.2%",
    shortLabel: "WORKER · 91.2%",
    className: "Pedestrian / Human",
    confidence: 0.912,
    variant: "ok",
    distanceM: 3.4,
    style: { top: "38%", left: "67%", width: "4%", height: "18%" },
    delay: 0.35,
    description:
      "Living pedestrian identified; safety speed throttling and quiet zone active.",
  },
  {
    id: "det-03",
    label: "PALLET · 85.0%",
    shortLabel: "PALLET · 85.0%",
    className: "Storage Pallet",
    confidence: 0.85,
    variant: "ok",
    distanceM: 2.2,
    style: { top: "50%", left: "71%", width: "8%", height: "18%" },
    delay: 0.5,
    description: "Floor staging pallet detected outside collision perimeter.",
  },
  {
    id: "det-04",
    label: "STORAGE RACK · 68.1%",
    shortLabel: "RACK · 68.1%",
    className: "Industrial Storage Rack",
    confidence: 0.681,
    variant: "ok",
    distanceM: 4.1,
    style: { top: "22%", left: "70%", width: "13%", height: "48%" },
    delay: 0.65,
    description: "Fixed structural warehouse fixture; boundary mapping active.",
  },
  {
    id: "det-05",
    label: "OBSTACLE · 52.4%",
    shortLabel: "OBSTACLE · 52.4%",
    className: "Collision Hazard",
    confidence: 0.524,
    variant: "defect",
    distanceM: 1.45,
    style: { top: "44%", left: "85%", width: "12%", height: "28%" },
    delay: 0.8,
    description:
      "Proximity obstacle in path; ultrasonic rangefinder primed for auto-brake.",
  },
];

const TELEMETRY_METRICS = [
  {
    id: "sonar",
    label: "Sonar Clearance",
    value: "1.45 m",
    status: "OPTIMAL",
    variant: "ok",
    tooltip:
      "HC-SR04 ultrasonic microsecond echo clearance. Auto-brake arms at < 0.20m.",
  },
  {
    id: "latency",
    label: "Inference Latency",
    value: "18 ms",
    status: "ACCELERATED",
    variant: "ok",
    tooltip:
      "YOLOv8n ONNX Runtime execution latency per VGA (640x480) frame on local service.",
  },
  {
    id: "signal",
    label: "Signal Quality",
    value: "98%",
    status: "EXCELLENT",
    variant: "ok",
    tooltip: "2.4 GHz Wi-Fi RSSI link quality between ESP32 nodes and gateway.",
  },
  {
    id: "power",
    label: "Battery Pack",
    value: "11.8 V",
    status: "NOMINAL",
    variant: "ok",
    tooltip: "3S Li-ion series power bank voltage. Safe range: 9.0V to 12.6V.",
  },
];

const AI_PIPELINE_STEPS = [
  { step: "01", title: "ESP32-CAM", desc: "OV2640 VGA Frame" },
  { step: "02", title: "TurboJPEG", desc: "BGR Array Decode" },
  { step: "03", title: "YOLOv8n", desc: "Forward Pass" },
  { step: "04", title: "NMS Filter", desc: "Confidence >= 50%" },
  { step: "05", title: "Depth Trig", desc: "d = (f·H)/h" },
  { step: "06", title: "Safety Cutoff", desc: "< 0.5m Auto-Stop" },
];

const SAFETY_LAYERS = [
  { name: "AI Vision Guard", threshold: "< 0.50m E-Stop", state: "Armed" },
  { name: "Ultrasonic Sonar", threshold: "< 0.20m Cutoff", state: "Active" },
  { name: "Geofence Clamp", threshold: "100 PWM Limit", state: "Enabled" },
  { name: "IR Proximity", threshold: "0–5cm Perimeter", state: "Active" },
];

// ─── Main ViewportSection Component ───────────────────────────────────────────

export function ViewportSection() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const shouldReduceMotion = useReducedMotion();

  // Visual Interactive State
  const [hoveredBoxIndex, setHoveredBoxIndex] = useState<number | null>(null);
  const [selectedBox, setSelectedBox] = useState<DetectionBox | null>(null);
  const [showAiPipeline, setShowAiPipeline] = useState(false);
  const [enableScanline, setEnableScanline] = useState(true);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "vision" | "telemetry" | "safety" | "system"
  >("vision");

  // Keyboard shortcut listener (Escape to close focus/modals)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedBox(null);
        setIsFocusMode(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const toggleFocusMode = useCallback(() => {
    setIsFocusMode((prev) => !prev);
  }, []);

  return (
    <section
      id="demo"
      className="hp-section hp-section--tight relative overflow-hidden"
      aria-label="ReckonBot V2X Live Inspection Viewport"
    >
      <div className="hp-container relative z-10">
        {/* ── Section Header ── */}
        <AnimatedSection>
          <motion.div
            variants={fadeUp}
            className="flex items-center justify-center gap-2 mb-2"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_30%,transparent)] text-[var(--sys-accent)]">
              <Radio
                className="w-3 h-3 animate-pulse text-[var(--sys-accent)]"
                aria-hidden="true"
              />
              LIVE INSPECTION // MISSION CONTROL
            </span>
          </motion.div>

          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="hp-heading hp-heading--center"
          >
            ReckonBot V2X — Real-Time Vision & Kinematics Cockpit
          </motion.h2>

          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="hp-subheading hp-subheading--center"
            style={{ marginBottom: "2.25rem" }}
          >
            The mission control viewport integrates live camera acquisition,
            YOLOv8 object bounding boxes, real-time sonar clearance, and
            automated geofence speed limits in a single view.
          </motion.p>
        </AnimatedSection>

        {/* ── Main Viewport Mission Control Shell ── */}
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 35 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className={`hp-viewport hp-glow-pulse relative transition-all duration-300 ${
            isFocusMode
              ? "fixed inset-4 sm:inset-8 z-[500] max-w-none max-h-none overflow-y-auto bg-[var(--sys-bg-primary)] shadow-2xl rounded-3xl border-2 border-[var(--sys-accent)]"
              : ""
          }`}
        >
          {/* Top Mission Control Bar */}
          <div className="hp-viewport__bar flex items-center justify-between px-4 py-2.5 bg-[var(--sys-bg-tertiary)] border-b border-[var(--sys-border)] text-xs font-mono">
            <div className="flex items-center gap-3">
              {/* Traffic Light Dot Accents */}
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
              </div>
              <span className="text-[11px] font-bold text-[var(--sys-text-primary)]">
                RECKONBOT V2X // NODE 01
              </span>
              <span className="hidden md:inline-block text-[10px] text-[var(--sys-text-secondary)] px-2 py-0.5 rounded bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)]">
                YOLOv8-N (8-CLASS)
              </span>
            </div>

            {/* Viewport Action Controls */}
            <div className="flex items-center gap-2">
              {/* FX Scanline Toggle Button */}
              <button
                type="button"
                onClick={() => setEnableScanline(!enableScanline)}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer border ${
                  enableScanline
                    ? "bg-[color-mix(in_srgb,var(--sys-accent)_15%,transparent)] border-[var(--sys-accent)] text-[var(--sys-accent)]"
                    : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)]"
                }`}
                title="Toggle AI Vision Scanline Effect"
              >
                <Activity className="w-3 h-3" />
                <span className="hidden sm:inline">FX SCAN</span>
              </button>

              {/* How AI Works Pipeline Toggle */}
              <button
                type="button"
                onClick={() => setShowAiPipeline(!showAiPipeline)}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer border ${
                  showAiPipeline
                    ? "bg-[color-mix(in_srgb,var(--sys-accent)_15%,transparent)] border-[var(--sys-accent)] text-[var(--sys-accent)]"
                    : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)]"
                }`}
                title="View AI Detection & Depth Pipeline"
              >
                <HelpCircle className="w-3 h-3" />
                <span className="hidden sm:inline">AI PIPELINE</span>
              </button>

              {/* Focus / Fullscreen Presentation Mode Button */}
              <button
                type="button"
                onClick={toggleFocusMode}
                className="p-1 rounded-lg bg-[var(--sys-bg-secondary)] hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] transition-colors cursor-pointer"
                title={
                  isFocusMode
                    ? "Exit Focus Mode (Esc)"
                    : "Expand Viewport to Focus Mode"
                }
                aria-label={isFocusMode ? "Exit Focus Mode" : "Expand Viewport"}
              >
                {isFocusMode ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>

              {/* Live/Ready Status Indicator */}
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[color-mix(in_srgb,var(--sys-success)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-success)_30%,transparent)] text-[var(--sys-success)] font-bold text-[10px]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sys-success)] animate-pulse" />
                <span>INSPECTION SIMULATION</span>
              </div>
            </div>
          </div>

          {/* ── Collapsible "How AI Sees This" Pipeline Strip ── */}
          <AnimatePresence>
            {showAiPipeline && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25 }}
                className="bg-[var(--sys-bg-primary)] border-b border-[var(--sys-border)] px-4 py-3 font-mono text-xs overflow-hidden"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-bold text-[var(--sys-accent)] uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> YOLOv8 Spatial
                    Inference Pipeline
                  </span>
                  <span className="text-[10px] text-[var(--sys-text-secondary)]">
                    Local FastAPI Service · Resolution 640×480
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-center">
                  {AI_PIPELINE_STEPS.map((step, idx) => (
                    <div
                      key={step.title}
                      className="p-2 rounded-xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col items-center justify-between"
                    >
                      <span className="text-[9px] font-bold text-[var(--sys-accent)] bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] px-1 rounded">
                        {step.step}
                      </span>
                      <strong className="text-[11px] text-[var(--sys-text-primary)] mt-0.5">
                        {step.title}
                      </strong>
                      <span className="text-[9px] text-[var(--sys-text-secondary)]">
                        {step.desc}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Main Camera & AI Viewport Screen ── */}
          <div className="hp-viewport__feed relative w-full min-h-[380px] max-h-[580px] bg-[#000000] overflow-hidden select-none">
            {/* Real Captured Image Asset */}
            <img
              src={
                typeof inspectorInterfaceImage === "string"
                  ? inspectorInterfaceImage
                  : (inspectorInterfaceImage as { src: string }).src
              }
              alt="ReckonBot V2X command interface with real-time YOLOv8 object detection overlays"
              className="w-full h-full object-cover block"
            />

            {/* AI Scanline Visual Effect */}
            {enableScanline && !shouldReduceMotion && (
              <div
                className="absolute inset-0 pointer-events-none z-10 opacity-30"
                style={{
                  background:
                    "linear-gradient(180deg, transparent 0%, rgba(56, 189, 248, 0.15) 50%, transparent 100%)",
                  backgroundSize: "100% 32px",
                  animation: "hp-scanline 4s linear infinite",
                }}
                aria-hidden="true"
              />
            )}

            {/* Top-Left Floating Insights Card */}
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.15, duration: 0.45, ease: "easeOut" }}
              className="hp-viewport__insights hidden sm:block pointer-events-auto bg-[#090e18] border border-slate-700"
            >
              <p className="hp-viewport__insights-title flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-[var(--sys-accent)]" /> Active
                Perception Core
              </p>
              <ul className="hp-viewport__insights-list">
                <li className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--sys-accent)]" />
                  <span>
                    Interactive BBoxes: Hover target to focus; click for
                    inspection.
                  </span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--sys-warning)]" />
                  <span>
                    Sonar Distance Monitor: 1.45m forward clearance array.
                  </span>
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--sys-success)]" />
                  <span>
                    Dual ESP32 Telemetry: 11.8V battery & GPS geofence active.
                  </span>
                </li>
              </ul>
            </motion.div>

            {/* ── Interactive Bounding Boxes ── */}
            {DETECTION_BOXES.map((box, i) => {
              const isHovered = hoveredBoxIndex === i;
              const isAnyHovered = hoveredBoxIndex !== null;
              const isDefect = box.variant === "defect";

              return (
                <motion.div
                  key={box.id}
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={
                    inView
                      ? {
                          opacity: isAnyHovered && !isHovered ? 0.35 : 1,
                          scale: 1,
                        }
                      : {}
                  }
                  transition={{
                    delay: box.delay,
                    duration: 0.35,
                    ease: "backOut",
                  }}
                  onMouseEnter={() => setHoveredBoxIndex(i)}
                  onMouseLeave={() => setHoveredBoxIndex(null)}
                  onClick={() => setSelectedBox(box)}
                  style={box.style}
                  className={`hp-viewport__overlay-box absolute cursor-pointer transition-all duration-200 pointer-events-auto group ${
                    isDefect
                      ? "hp-viewport__overlay-box--defect"
                      : "hp-viewport__overlay-box--ok"
                  } ${
                    isHovered
                      ? isDefect
                        ? "ring-2 ring-rose-400 shadow-[0_0_20px_rgba(239,68,68,0.6)] scale-[1.02]"
                        : "ring-2 ring-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.6)] scale-[1.02]"
                      : ""
                  }`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect ${box.className}`}
                >
                  {/* Bounding Box Tag */}
                  <span
                    className={`hp-viewport__overlay-tag ${
                      isDefect
                        ? "hp-viewport__overlay-tag--defect"
                        : "hp-viewport__overlay-tag--ok"
                    } group-hover:scale-105 transition-transform flex items-center gap-1`}
                  >
                    <Crosshair className="w-2.5 h-2.5" />
                    <span className="hidden sm:inline">{box.label}</span>
                    <span className="sm:hidden">{box.shortLabel}</span>
                  </span>

                  {/* Distance Sub-Tag on Hover */}
                  {isHovered && (
                    <span className="absolute -bottom-5 left-0 font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/90 text-white border border-slate-700 whitespace-nowrap z-20">
                      RANGE: {box.distanceM.toFixed(1)}m · {box.className}
                    </span>
                  )}
                </motion.div>
              );
            })}

            {/* Bottom-Left Live HUD Chips */}
            <motion.div
              className="hp-viewport__hud bg-black/90 border border-slate-700"
            >
              <div className="hp-viewport__hud-chip flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>60 FPS</span>
              </div>
              <div className="hp-viewport__hud-chip flex items-center gap-1">
                <Zap className="w-3 h-3 text-[var(--sys-accent)]" />
                <span>18 ms</span>
              </div>
              <div className="hp-viewport__hud-chip hidden sm:flex items-center gap-1">
                <Sliders className="w-3 h-3 text-[var(--sys-accent)]" />
                <span>YOLOv8-N (8-Class)</span>
              </div>
              <div className="hp-viewport__hud-chip hidden md:flex items-center gap-1">
                <Radio className="w-3 h-3 text-amber-400" />
                <span>SONAR: 1.45m</span>
              </div>
            </motion.div>

            {/* Viewport Corner Brackets */}
            {(
              ["top-left", "top-right", "bottom-left", "bottom-right"] as const
            ).map((pos) => (
              <div
                key={pos}
                style={{
                  position: "absolute",
                  [pos.includes("top") ? "top" : "bottom"]: 12,
                  [pos.includes("left") ? "left" : "right"]: 12,
                  borderTop: pos.includes("top")
                    ? "2px solid rgba(56,189,248,0.5)"
                    : "none",
                  borderBottom: pos.includes("bottom")
                    ? "2px solid rgba(56,189,248,0.5)"
                    : "none",
                  borderLeft: pos.includes("left")
                    ? "2px solid rgba(56,189,248,0.5)"
                    : "none",
                  borderRight: pos.includes("right")
                    ? "2px solid rgba(56,189,248,0.5)"
                    : "none",
                  width: 14,
                  height: 14,
                }}
                aria-hidden="true"
              />
            ))}
          </div>

          {/* ── Object Inspection Modal / Card (When Box Clicked) ── */}
          <AnimatePresence>
            {selectedBox && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.2 }}
                className="p-4 bg-[var(--sys-bg-primary)] border-t border-[var(--sys-border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white ${
                      selectedBox.variant === "defect"
                        ? "bg-rose-500"
                        : "bg-sky-500"
                    }`}
                  >
                    <Crosshair className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[var(--sys-text-primary)]">
                        {selectedBox.className}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-accent)]">
                        Confidence: {(selectedBox.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--sys-text-secondary)] mt-0.5">
                      {selectedBox.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 ms-auto">
                  <div className="text-right">
                    <div className="text-[10px] text-[var(--sys-text-secondary)]">
                      ESTIMATED RANGE
                    </div>
                    <div className="font-bold text-[var(--sys-accent)]">
                      {selectedBox.distanceM.toFixed(2)} meters
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedBox(null)}
                    className="p-1.5 rounded-lg bg-[var(--sys-bg-secondary)] hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] cursor-pointer"
                    aria-label="Close Object Inspection Panel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── High-Contrast Telemetry Metrics Grid ── */}
          <div className="hp-viewport__metrics grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3 p-3 sm:p-4 bg-[var(--sys-bg-tertiary)] border-t border-[var(--sys-border)]">
            {TELEMETRY_METRICS.map((m) => (
              <div
                key={m.id}
                className="p-2.5 sm:p-3 rounded-xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-left group hover:border-[var(--sys-accent)] transition-colors flex flex-col justify-between min-w-0"
                title={m.tooltip}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="hp-viewport__metric-label text-[10px] text-[var(--sys-text-secondary)] font-mono uppercase truncate">
                    {m.label}
                  </span>
                  <Info className="w-3 h-3 text-[var(--sys-text-secondary)] opacity-60 group-hover:opacity-100 shrink-0" />
                </div>
                <div className="text-lg sm:text-xl font-bold font-mono text-[var(--sys-text-primary)] tracking-tight truncate my-0.5">
                  {m.value}
                </div>
                <div className="text-[10px] font-mono text-[var(--sys-accent)] font-semibold mt-0.5 flex items-center gap-1 truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--sys-accent)] animate-pulse shrink-0" />
                  {m.status}
                </div>
              </div>
            ))}
          </div>

          {/* ── System Details & Multi-Tier Safety Layer ── */}
          <div className="hp-viewport__details grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-[var(--sys-bg-secondary)] border-t border-[var(--sys-border)]">
            {/* System Details & Specs Chips */}
            <div className="hp-viewport__details-card p-4 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
              <p className="hp-viewport__details-title text-xs font-bold font-mono uppercase text-[var(--sys-accent)] mb-2 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" /> Multi-Tier Safety Layer
                Matrix
              </p>

              <div className="space-y-2 font-mono text-[11px] mb-3">
                {SAFETY_LAYERS.map((layer) => (
                  <div
                    key={layer.name}
                    className="flex items-center justify-between p-1.5 rounded-lg bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)]"
                  >
                    <span className="flex items-center gap-1.5 text-[var(--sys-text-primary)]">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      {layer.name}
                    </span>
                    <span className="text-[var(--sys-text-secondary)]">
                      {layer.threshold}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/40 px-1.5 py-0.2 rounded border border-emerald-500/30">
                      {layer.state}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-[var(--sys-border)] flex flex-wrap gap-1.5 text-[10px] font-mono">
                <span className="px-2 py-0.5 rounded bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
                  VGA 640×480 · 60 FPS
                </span>
                <span className="px-2 py-0.5 rounded bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
                  1.45m Sonar Range
                </span>
                <span className="px-2 py-0.5 rounded bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
                  ESP32 11.8V
                </span>
              </div>
            </div>

            {/* Recruiter "Why This Matters" Narrative Card */}
            <div className="hp-viewport__details-card hp-viewport__details-card--narrative p-4 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col justify-between">
              <div>
                <p className="hp-viewport__details-title text-xs font-bold font-mono uppercase text-[var(--sys-accent)] mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Engineering Purpose &amp;
                  Impact
                </p>
                <p className="hp-viewport__details-copy text-xs text-[var(--sys-text-secondary)] leading-relaxed mb-3">
                  Instead of manual teleoperation without spatial context,
                  operators receive real-time object detection overlays, sonar
                  distance telemetry, and automated geofence speed limits
                  directly on the live camera stream — guaranteeing maximum
                  safety, obstacle evasion, and deterministic fail-safe
                  response.
                </p>
              </div>

              {/* Data-flow architecture breadcrumb */}
              <div className="pt-2.5 border-t border-[var(--sys-border)] flex items-center justify-between text-[10px] font-mono text-[var(--sys-text-secondary)]">
                <span>CAMERA → AI → SAFETY → DATA → ANALYTICS</span>
                <span className="text-[var(--sys-accent)] font-bold">
                  10Hz Loop
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default ViewportSection;
