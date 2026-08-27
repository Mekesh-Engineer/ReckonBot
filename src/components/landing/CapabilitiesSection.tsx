"use client";

import React, { useState, useRef, useCallback } from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import {
  Camera,
  Scan,
  Ruler,
  RotateCcw,
  ShieldCheck,
  LineChart,
  ChevronDown,
  ChevronUp,
  Layers,
  Sparkles,
  Radio,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Activity,
  Filter,
} from "lucide-react";
import { AnimatedSection, fadeUp, staggerContainer } from "./shared";

// ─── Capability Data Contracts & Specifications ───────────────────────────────

type SystemLayer =
  | "ALL"
  | "EDGE"
  | "AI"
  | "MEASUREMENT"
  | "CONTROL"
  | "SECURITY"
  | "DATA";

interface CapabilityItem {
  id: string;
  num: string;
  layer:
    | "EDGE / INPUT"
    | "AI / VISION"
    | "MEASUREMENT"
    | "CONTROL"
    | "SECURITY"
    | "DATA / ANALYTICS";
  filterCategory: SystemLayer;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  tags: string[];
  status: string;
  subPipeline: { step: string; detail: string }[];
  specs: { label: string; value: string }[];
}

const CAPABILITIES: CapabilityItem[] = [
  {
    id: "cap-capture",
    num: "01",
    layer: "EDGE / INPUT",
    filterCategory: "EDGE",
    title: "Live Multi-Source Capture",
    desc: "Supports both development webcam input and embedded ESP32-CAM streams in the same inspection flow.",
    icon: Camera,
    tags: ["Webcam", "ESP32-CAM", "Live Feed", "DVP DMA"],
    status: "INTEGRATED",
    subPipeline: [
      { step: "Camera Ingest", detail: "OV2640 2MP / USB" },
      { step: "PSRAM Buffer", detail: "4MB Direct-to-RAM" },
      { step: "Port 81 Stream", detail: "MJPEG 640×480" },
      { step: "Gateway Pipe", detail: "CORS Stream Relay" },
    ],
    specs: [
      { label: "Ingest Resolution", value: "VGA 640×480" },
      { label: "Stream Channel", value: "HTTP Port 81 / Web" },
    ],
  },
  {
    id: "cap-detection",
    num: "02",
    layer: "AI / VISION",
    filterCategory: "AI",
    title: "Dual Defect Detection",
    desc: "Runs circle and line detection pipelines together so different defect signatures are identified within one frame.",
    icon: Scan,
    tags: ["Circle Model", "Line Model", "Confidence", "YOLOv8n"],
    status: "AI PIPELINE",
    subPipeline: [
      { step: "Frame Decode", detail: "TurboJPEG Matrix" },
      { step: "Model Ingest", detail: "Dual Weight Forward" },
      { step: "NMS Filter", detail: "Confidence >= 50%" },
      { step: "BBox Overlay", detail: "Defect Tagging" },
    ],
    specs: [
      { label: "Inference Engine", value: "FastAPI + ONNX" },
      { label: "Detection Scope", value: "Dual Circle/Line" },
    ],
  },
  {
    id: "cap-measurement",
    num: "03",
    layer: "MEASUREMENT",
    filterCategory: "MEASUREMENT",
    title: "Integrated Measurement Overlay",
    desc: "Displays live dimensional context and calibration-aware px/mm values directly on top of detected objects.",
    icon: Ruler,
    tags: ["px/mm", "Calibration", "Overlay", "Depth Trig"],
    status: "MEASUREMENT",
    subPipeline: [
      { step: "Target BBox", detail: "Coordinate Matrix" },
      { step: "Focal Length", detail: "f ≈ 500px Camera Matrix" },
      { step: "px/mm Calibrator", detail: "Real-World Ratio" },
      { step: "HUD Readout", detail: "Live Dimension Tag" },
    ],
    specs: [
      { label: "Depth Estimation", value: "d = (f·H)/h Formula" },
      { label: "Overlay Accuracy", value: "Calibrated px/mm" },
    ],
  },
  {
    id: "cap-control",
    num: "04",
    layer: "CONTROL",
    filterCategory: "CONTROL",
    title: "Operator Control Loop",
    desc: "Capture, reset, inspect, and calibrate actions are exposed in the live page for fast operator decision cycles.",
    icon: RotateCcw,
    tags: ["Capture", "Reset", "Control", "LEDC PWM"],
    status: "CONTROL",
    subPipeline: [
      { step: "Operator Control", detail: "Local Transport Interface" },
      { step: "Safety Interlock", detail: "Sonar Auto-Brake Guard" },
      { step: "LEDC PWM", detail: "1kHz Hardware Motor Pulse" },
      { step: "Telemetry Sync", detail: "10Hz Real-Time Return" },
    ],
    specs: [
      { label: "Safety Overrides", value: "HC-SR04 Auto-Brake < 20cm" },
      { label: "Kinematic Speeds", value: "255 Full / 100 Restricted" },
    ],
  },
  {
    id: "cap-security",
    num: "05",
    layer: "SECURITY",
    filterCategory: "SECURITY",
    title: "Secure Session Access",
    desc: "Firebase authentication and route protection keep inspection and settings views accessible only to signed-in users.",
    icon: ShieldCheck,
    tags: ["Firebase Auth", "Protected Routes", "RBAC Ready", "JWT Claims"],
    status: "SECURED",
    subPipeline: [
      { step: "User Login", detail: "Firebase SDK Auth" },
      { step: "JWT Token", detail: "HMAC-SHA256 Bearer" },
      { step: "Custom Claims", detail: "Role Matrix Enforcement" },
      { step: "Edge Guard", detail: "Next.js Middleware" },
    ],
    specs: [
      { label: "Auth Strategy", value: "Firebase Custom Claims" },
      { label: "Access Roles", value: "Operator/Admin/Supervisor" },
    ],
  },
  {
    id: "cap-analytics",
    num: "06",
    layer: "DATA / ANALYTICS",
    filterCategory: "DATA",
    title: "Traceable Analytics",
    desc: "Inspection counts, defect rates, and session outcomes are persisted for dashboard summaries and historical review.",
    icon: LineChart,
    tags: ["Firestore", "History", "KPIs", "Audit Logs"],
    status: "TRACEABLE",
    subPipeline: [
      { step: "Event Trigger", detail: "Incident / Session End" },
      { step: "SSE Broadcast", detail: "500ms Push to Clients" },
      { step: "Firestore Write", detail: "Encrypted Persistence" },
      { step: "Report Worker", detail: "BullMQ PDF Exporter" },
    ],
    specs: [
      { label: "Telemetry Stream", value: "Server-Sent Events (SSE)" },
      { label: "Audit Retention", value: "Rolling Event Buffer" },
    ],
  },
];

const LAYER_FILTERS: { id: SystemLayer; label: string }[] = [
  { id: "ALL", label: "All Modules" },
  { id: "EDGE", label: "Edge Input" },
  { id: "AI", label: "AI Vision" },
  { id: "MEASUREMENT", label: "Measurement" },
  { id: "CONTROL", label: "Control" },
  { id: "SECURITY", label: "Security" },
  { id: "DATA", label: "Analytics" },
];

const DATA_FLOW_STAGES = [
  { step: "01", title: "Capture", layer: "Edge Input" },
  { step: "02", title: "Detect", layer: "AI Vision" },
  { step: "03", title: "Measure", layer: "px/mm Depth" },
  { step: "04", title: "Control", layer: "Kinematics" },
  { step: "05", title: "Secure", layer: "RBAC Guard" },
  { step: "06", title: "Analyze", layer: "Cloud Logs" },
];

// ─── Individual Capability Module Card (With Spring 3D Tilt) ───────────────────

function CapCard({
  cap,
  index,
  isDimmed,
  isExpanded,
  onToggleExpand,
}: {
  cap: CapabilityItem;
  index: number;
  isDimmed: boolean;
  isExpanded: boolean;
  onToggleExpand: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  // Mouse-driven 3D card tilt physics
  const rxBase = useMotionValue(0);
  const ryBase = useMotionValue(0);
  const rotateX = useSpring(rxBase, { stiffness: 280, damping: 26 });
  const rotateY = useSpring(ryBase, { stiffness: 280, damping: 26 });

  const handleMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (shouldReduceMotion) return;
      const rect = ref.current?.getBoundingClientRect();
      if (!rect) return;
      const dx = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
      const dy = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);
      ryBase.set(dx * 4);
      rxBase.set(-dy * 4);
    },
    [rxBase, ryBase, shouldReduceMotion],
  );

  const handleLeave = useCallback(() => {
    rxBase.set(0);
    ryBase.set(0);
  }, [rxBase, ryBase]);

  const Icon = cap.icon;
  const panelId = `cap-panel-${cap.id}`;

  return (
    <motion.div
      ref={ref}
      variants={fadeUp}
      custom={index * 0.06}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        rotateX: shouldReduceMotion ? 0 : rotateX,
        rotateY: shouldReduceMotion ? 0 : rotateY,
        transformStyle: "preserve-3d",
        perspective: 800,
        willChange: "transform",
      }}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className={`hp-cap-card group relative flex flex-col justify-between p-5 rounded-2xl bg-[var(--sys-bg-secondary)] border transition-all duration-200 shadow-sm ${
        isDimmed ? "opacity-35 scale-[0.98]" : "opacity-100"
      } ${
        isExpanded
          ? "border-[var(--sys-accent)] ring-2 ring-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] shadow-md"
          : "border-[var(--sys-border)] hover:border-[color-mix(in_srgb,var(--sys-accent)_40%,transparent)]"
      }`}
    >
      <div>
        {/* Top Header: Number, System Layer & Technical Icon */}
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-[var(--sys-accent)] text-white shadow-xs">
              {cap.num}
            </span>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--sys-text-secondary)] opacity-80">
              {cap.layer}
            </span>
          </div>

          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] text-[var(--sys-accent)] group-hover:scale-105 transition-transform"
            aria-hidden="true"
          >
            <Icon className="w-4 h-4" />
          </div>
        </div>

        {/* Title & Description */}
        <h3 className="hp-cap-card__title text-base font-bold text-[var(--sys-text-primary)] mb-1.5 tracking-tight group-hover:text-[var(--sys-accent)] transition-colors">
          {cap.title}
        </h3>
        <p className="hp-cap-card__desc text-xs text-[var(--sys-text-secondary)] leading-relaxed mb-4">
          {cap.desc}
        </p>

        {/* Technical Data Tags */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {cap.tags.map((tag) => (
            <span
              key={tag}
              className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-[color-mix(in_srgb,var(--sys-accent)_8%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_18%,transparent)] text-[var(--sys-text-secondary)] group-hover:text-[var(--sys-accent)] transition-colors"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Card Footer: Status & Expandable Inspection Details Trigger */}
      <div className="pt-3 border-t border-[var(--sys-border)] mt-auto">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--sys-success)]">
            <CheckCircle2
              className="w-3 h-3 text-[var(--sys-success)]"
              aria-hidden="true"
            />
            {cap.status}
          </span>

          <button
            type="button"
            onClick={onToggleExpand}
            aria-expanded={isExpanded}
            aria-controls={panelId}
            className="flex items-center gap-1 text-[11px] font-bold text-[var(--sys-accent)] hover:text-[var(--sys-accent-light)] transition-colors cursor-pointer"
          >
            <span>{isExpanded ? "Hide Pipeline" : "Inspect Module"}</span>
            {isExpanded ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>
        </div>

        {/* Expandable Module Sub-Pipeline Details */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              id={panelId}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden mt-3"
            >
              <div className="p-3 rounded-xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] text-xs font-mono">
                <div className="text-[10px] font-bold text-[var(--sys-accent)] uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Activity className="w-3 h-3" /> Execution Sub-Pipeline
                </div>

                <div className="space-y-1.5 mb-3">
                  {cap.subPipeline.map((item, idx) => (
                    <div
                      key={item.step}
                      className="flex items-center justify-between text-[10px]"
                    >
                      <span className="text-[var(--sys-text-primary)]">
                        {idx + 1}. {item.step}
                      </span>
                      <span className="text-[var(--sys-text-secondary)] opacity-85">
                        {item.detail}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-[var(--sys-border)] space-y-1">
                  {cap.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="flex items-center justify-between text-[10px]"
                    >
                      <span className="text-[var(--sys-text-secondary)]">
                        {spec.label}:
                      </span>
                      <strong className="text-[var(--sys-text-primary)]">
                        {spec.value}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// ─── Main CapabilitiesSection Component ───────────────────────────────────────

export function CapabilitiesSection() {
  const [activeFilter, setActiveFilter] = useState<SystemLayer>("ALL");
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [showArchitectureStrip, setShowArchitectureStrip] = useState(false);

  const toggleCardExpand = (id: string) => {
    setExpandedCardId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      className="hp-section relative overflow-hidden"
      aria-label="ReckonBot V2X Capability Systems Matrix"
    >
      {/* Ambient Engineering Grid Texture */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.05]"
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
              <Sparkles
                className="w-3 h-3 text-[var(--sys-accent)]"
                aria-hidden="true"
              />
              CAPABILITY MATRIX // V2X PLATFORM
            </span>
          </motion.div>

          {/* Main Heading */}
          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="hp-heading hp-heading--center"
            style={{ marginBottom: "0.5rem" }}
          >
            What ReckonBot V2X Delivers Today
          </motion.h2>

          {/* Subheading */}
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="hp-subheading hp-subheading--center"
            style={{ marginBottom: "2.5rem" }}
          >
            Six integrated capabilities connect edge hardware, computer vision,
            measurement, operator control, security, and analytics into one
            deterministic inspection workflow.
          </motion.p>

          {/* ── System Layer Filter Buttons ── */}
          <motion.div
            variants={fadeUp}
            custom={0.15}
            className="flex items-center justify-center flex-wrap gap-1.5 mb-8 max-w-3xl mx-auto"
            role="toolbar"
            aria-label="Filter capability cards by system layer"
          >
            {LAYER_FILTERS.map((f) => {
              const isActive = activeFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer border ${
                    isActive
                      ? "bg-[var(--sys-accent)] text-white border-[var(--sys-accent)] shadow-xs"
                      : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:bg-[var(--sys-bg-tertiary)]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </motion.div>

          {/* ── 6-Card Capability Matrix Grid (2x3 or 3x2) ── */}
          <motion.div
            variants={staggerContainer}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {CAPABILITIES.map((cap, i) => {
              const isDimmed =
                activeFilter !== "ALL" && cap.filterCategory !== activeFilter;
              return (
                <CapCard
                  key={cap.id}
                  cap={cap}
                  index={i}
                  isDimmed={isDimmed}
                  isExpanded={expandedCardId === cap.id}
                  onToggleExpand={() => toggleCardExpand(cap.id)}
                />
              );
            })}
          </motion.div>

          {/* ── Recruiter Dataflow Summary Strip ── */}
          <motion.div
            variants={fadeUp}
            custom={0.25}
            className="mt-10 flex flex-col items-center"
          >
            <button
              type="button"
              onClick={() => setShowArchitectureStrip(!showArchitectureStrip)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--sys-bg-secondary)] hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-xs font-mono font-bold text-[var(--sys-text-primary)] transition-all shadow-xs cursor-pointer group"
              aria-expanded={showArchitectureStrip}
            >
              <Layers
                className="w-3.5 h-3.5 text-[var(--sys-accent)]"
                aria-hidden="true"
              />
              <span>
                {showArchitectureStrip
                  ? "Hide Pipeline Dataflow"
                  : "View Continuous Inspection Pipeline"}
              </span>
              <ArrowRight
                className={`w-3.5 h-3.5 text-[var(--sys-accent)] transition-transform ${
                  showArchitectureStrip
                    ? "-rotate-90"
                    : "group-hover:translate-x-0.5"
                }`}
                aria-hidden="true"
              />
            </button>

            {/* Expandable Architecture Workflow Strip */}
            <AnimatePresence>
              {showArchitectureStrip && (
                <motion.div
                  initial={{ opacity: 0, height: 0, y: 8 }}
                  animate={{ opacity: 1, height: "auto", y: 0 }}
                  exit={{ opacity: 0, height: 0, y: 8 }}
                  transition={{ duration: 0.25 }}
                  className="w-full max-w-4xl mt-4 p-4 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-lg overflow-hidden font-mono text-xs"
                >
                  <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-[var(--sys-border)]">
                    <span className="text-[10px] font-bold text-[var(--sys-accent)] uppercase tracking-wider">
                      Continuous Inspection Pipeline
                    </span>
                    <span className="text-[10px] text-[var(--sys-text-secondary)]">
                      Deterministic Multi-Tier Execution
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-center">
                    {DATA_FLOW_STAGES.map((stage, sIdx) => (
                      <div
                        key={stage.title}
                        className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col items-center justify-between"
                      >
                        <span className="text-[9px] font-bold text-[var(--sys-accent)] bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] px-1.5 rounded">
                          {stage.step}
                        </span>
                        <strong className="text-xs text-[var(--sys-text-primary)] mt-1">
                          {stage.title}
                        </strong>
                        <span className="text-[9px] text-[var(--sys-text-secondary)]">
                          {stage.layer}
                        </span>
                        {sIdx < DATA_FLOW_STAGES.length - 1 && (
                          <span className="text-[var(--sys-border)] font-bold hidden lg:block absolute -right-2 top-1/2 -translate-y-1/2">
                            →
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </AnimatedSection>
      </div>
    </section>
  );
}

export default CapabilitiesSection;
