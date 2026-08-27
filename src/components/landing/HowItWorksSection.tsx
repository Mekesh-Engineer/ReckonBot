"use client";

import React, { useState, useRef, useCallback } from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import {
  Cpu,
  Video,
  BrainCircuit,
  Database,
  ChevronDown,
  ChevronUp,
  Layers,
  Activity,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Radio,
  Sliders,
  ShieldAlert,
} from "lucide-react";
import { AnimatedSection, fadeUp, staggerContainer } from "./shared";

// ─── Animation Variants ────────────────────────────────────────────────────────

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: (delay: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1], delay },
  }),
};

const expansionVariants: Variants = {
  hidden: { opacity: 0, height: 0, marginTop: 0 },
  visible: {
    opacity: 1,
    height: "auto",
    marginTop: 14,
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    height: 0,
    marginTop: 0,
    transition: { duration: 0.2, ease: "easeInOut" },
  },
};

// ─── Technical Data & Pipeline Definitions ─────────────────────────────────────

interface PipelineStep {
  num: string;
  stageBadge: string;
  phaseLabel: "INPUT" | "PROCESS" | "INFERENCE" | "OUTPUT";
  title: string;
  desc: string;
  detail: string;
  icon: React.ComponentType<{ className?: string }>;
  tags: string[];
  statusLabel: string;
  tooltipText: string;
  subPipeline: { label: string; sub: string }[];
  specs: { label: string; value: string }[];
}

const STEPS: PipelineStep[] = [
  {
    num: "01",
    stageBadge: "HARDWARE ACQUISITION",
    phaseLabel: "INPUT",
    title: "Assemble Hardware Node",
    desc: "Set up the ESP32-CAM with dual SG90 servo motors, battery pack, and optional 16x2 LCD status display.",
    detail:
      "Decoupled drive & vision architecture provides dedicated pan/tilt articulation.",
    icon: Cpu,
    tags: [
      "ESP32-CAM",
      "Dual SG90 Servos",
      "3S Li-ion (11.1V)",
      "16×2 I2C LCD",
    ],
    statusLabel: "HARDWARE READY",
    tooltipText:
      "Dedicated Xtensa LX6 dual-core module isolated from motor PWM interrupts",
    subPipeline: [
      { label: "3S Li-ion Rail", sub: "11.1V Nom." },
      { label: "L298N 5V Regulator", sub: "Low-Noise Rail" },
      { label: "OV2640 Sensor", sub: "DVP DMA" },
      { label: "4MB PSRAM", sub: "Zero-Drop Buffer" },
    ],
    specs: [
      { label: "Controller", value: "ESP32-CAM AI Thinker" },
      { label: "Sensor", value: "OV2640 2-Megapixel" },
      { label: "Power", value: "3S 18650 Li-ion" },
    ],
  },
  {
    num: "02",
    stageBadge: "STREAM INGESTION",
    phaseLabel: "PROCESS",
    title: "Stream to Live Inspection",
    desc: "Open the ReckonBot V2X dashboard and connect either webcam or ESP32-CAM feed for real-time visual monitoring.",
    detail:
      "Proxy gateway resolves CORS and mixed-content restrictions over high-speed Wi-Fi.",
    icon: Video,
    tags: ["MJPEG / Port 81", "640×480 VGA", "CORS Proxy", "Direct-to-PSRAM"],
    statusLabel: "STREAM READY",
    tooltipText:
      "Motion JPEG video stream buffered directly in external PSRAM over Port 81",
    subPipeline: [
      { label: "Camera Core", sub: "VGA Capture" },
      { label: "Port 81 Server", sub: "MJPEG Feed" },
      { label: "Express Proxy", sub: "/api/bot1/stream" },
      { label: "React Viewport", sub: "24+ FPS View" },
    ],
    specs: [
      { label: "Resolution", value: "VGA 640×480" },
      { label: "Protocol", value: "HTTP Multipart Stream" },
      { label: "Latency", value: "< 100 ms (Local LAN)" },
    ],
  },
  {
    num: "03",
    stageBadge: "EDGE AI INFERENCE",
    phaseLabel: "INFERENCE",
    title: "Run Dual AI Detection",
    desc: "ReckonBot V2X processes each frame with circle and line models, then overlays class labels and confidence values.",
    detail:
      "Monocular geometric depth trigonometry detects critical collision proximity (< 0.5m).",
    icon: BrainCircuit,
    tags: ["YOLOv8n ONNX", "OpenCV", "Monocular Depth", "8-Class Taxonomy"],
    statusLabel: "AI READY",
    tooltipText:
      "Local FastAPI service executing accelerated neural network bounding box regression",
    subPipeline: [
      { label: "Frame Decode", sub: "TurboJPEG BGR" },
      { label: "YOLOv8 Forward", sub: "TensorRT / ONNX" },
      { label: "NMS Filter", sub: "Conf >= 50%" },
      { label: "Depth Trig", sub: "d = (f·H)/h" },
    ],
    specs: [
      { label: "Inference Engine", value: "FastAPI + ONNX Runtime" },
      { label: "Accuracy", value: "88.4% mAP@50" },
      { label: "Safety Cutoff", value: "< 0.5 m E-Stop Trigger" },
    ],
  },
  {
    num: "04",
    stageBadge: "TRACEABILITY & CLOUD",
    phaseLabel: "OUTPUT",
    title: "Measure, Store, and Review",
    desc: "Measurement data, detection summaries, and inspection sessions are synced to Firebase for analytics and history.",
    detail:
      "Operators calibrate px/mm, capture frames, and track historical quality trends.",
    icon: Database,
    tags: [
      "px/mm Calibration",
      "Cloud Firestore",
      "10Hz Telemetry",
      "Audit Logs",
    ],
    statusLabel: "ANALYTICS READY",
    tooltipText:
      "Deterministic cloud persistence for historical audit trails, incidents, and KPI dashboards",
    subPipeline: [
      { label: "px/mm Calibrator", sub: "Dimension Overlay" },
      { label: "SSE Broker", sub: "10Hz Stream" },
      { label: "Firestore Sync", sub: "Encrypted Records" },
      { label: "PDF Exporter", sub: "BullMQ Worker" },
    ],
    specs: [
      { label: "Database", value: "Cloud Firestore" },
      { label: "Auth System", value: "Firebase JWT + RBAC" },
      { label: "Telemetry Rate", value: "500 ms (2 Hz / 10 Hz)" },
    ],
  },
];

const ARCHITECTURE_DATAFLOW = [
  { step: "01", title: "ESP32-CAM", tech: "OV2640 VGA", type: "Hardware Node" },
  {
    step: "02",
    title: "MJPEG Stream",
    tech: "Port 81 Proxy",
    type: "Ingestion",
  },
  {
    step: "03",
    title: "FastAPI / AI",
    tech: "YOLOv8 + OpenCV",
    type: "Perception",
  },
  {
    step: "04",
    title: "Measurement",
    tech: "px/mm Depth",
    type: "Spatial Engine",
  },
  {
    step: "05",
    title: "Cloud Firestore",
    tech: "Session Store",
    type: "Persistence",
  },
  {
    step: "06",
    title: "Command HUD",
    tech: "React 19 Dashboard",
    type: "Telemetry UI",
  },
];

// ─── Main HowItWorksSection Component ──────────────────────────────────────────

export function HowItWorksSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  // Scroll Progress calculations for the connected data-bus line
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 80%", "center 45%"],
  });

  const pathLength = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const pathOpacity = useTransform(scrollYProgress, [0, 0.15], [0, 1]);

  // Interactive State
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [expandedStep, setExpandedStep] = useState<number | null>(null);
  const [showArchitectureFlow, setShowArchitectureFlow] = useState(false);

  const toggleExpand = useCallback((index: number) => {
    setExpandedStep((prev) => (prev === index ? null : index));
  }, []);

  return (
    <section
      className="hp-section relative overflow-hidden"
      ref={sectionRef}
      aria-label="ReckonBot V2X Autonomous Inspection Pipeline"
      style={{
        background:
          "radial-gradient(ellipse at 50% 10%, color-mix(in srgb, var(--sys-accent) 6%, var(--sys-bg-primary)) 0%, var(--sys-bg-primary) 75%)",
      }}
    >
      {/* Background Ambient Grid & Structural Markers */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--sys-text-primary) 1px, transparent 1px), linear-gradient(to bottom, var(--sys-text-primary) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
        aria-hidden="true"
      />

      <div className="hp-container relative z-10">
        <AnimatedSection>
          {/* Section Eyebrow */}
          <motion.div
            variants={fadeUp}
            className="flex items-center justify-center gap-2 mb-2"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_30%,transparent)] text-[var(--sys-accent)]">
              <Radio
                className="w-3 h-3 animate-pulse text-[var(--sys-accent)]"
                aria-hidden="true"
              />
              4-STAGE INSPECTION PIPELINE / RECKONBOT V2X
            </span>
          </motion.div>

          {/* Section Heading */}
          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="hp-heading hp-heading--center"
          >
            From Hardware to Intelligent Inspection
          </motion.h2>

          {/* Subheading */}
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="hp-subheading hp-subheading--center"
            style={{ marginBottom: "2.5rem" }}
          >
            A multi-tier engineering pipeline transitioning from embedded
            physical acquisition to edge AI perception, spatial trigonometry,
            and cloud telemetry.
          </motion.p>

          {/* ── Progress Status Tracker Strip ── */}
          <motion.div
            variants={fadeUp}
            custom={0.15}
            className="max-w-3xl mx-auto mb-10 p-2 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] hidden sm:flex items-center justify-between gap-2 shadow-xs"
            aria-hidden="true"
          >
            {STEPS.map((step, idx) => {
              const isCurrent = activeStep === idx || expandedStep === idx;
              return (
                <div
                  key={step.num}
                  className={`flex-1 flex items-center gap-2 px-3 py-1.5 rounded-xl text-[11px] font-mono transition-all ${
                    isCurrent
                      ? "bg-[color-mix(in_srgb,var(--sys-accent)_15%,transparent)] text-[var(--sys-accent)] font-bold border border-[color-mix(in_srgb,var(--sys-accent)_35%,transparent)]"
                      : "text-[var(--sys-text-secondary)]"
                  }`}
                >
                  <span className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                    {step.num}
                  </span>
                  <span className="truncate">
                    {step.stageBadge.split(" ")[0]}
                  </span>
                  {idx < STEPS.length - 1 && (
                    <span className="ms-auto text-[var(--sys-border)]">→</span>
                  )}
                </div>
              );
            })}
          </motion.div>

          {/* ── Main Connected 4-Step Pipeline ── */}
          <motion.div
            variants={staggerContainer}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 relative items-start"
          >
            {/* Desktop Horizontal Data-Bus Connection Line */}
            {!shouldReduceMotion && (
              <svg
                viewBox="0 0 1000 30"
                preserveAspectRatio="none"
                aria-hidden="true"
                className="hidden lg:block absolute top-7 left-[6%] w-[88%] h-7 z-0 pointer-events-none overflow-visible"
              >
                <defs>
                  <linearGradient
                    id="pipelineLineGrad"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="0%"
                  >
                    <stop
                      offset="0%"
                      stopColor="var(--sys-accent)"
                      stopOpacity="0.2"
                    />
                    <stop
                      offset="35%"
                      stopColor="var(--sys-accent)"
                      stopOpacity="0.9"
                    />
                    <stop
                      offset="65%"
                      stopColor="var(--sys-accent)"
                      stopOpacity="0.9"
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--sys-accent)"
                      stopOpacity="0.2"
                    />
                  </linearGradient>
                </defs>

                {/* Base dashed line */}
                <line
                  x1="0"
                  y1="15"
                  x2="1000"
                  y2="15"
                  stroke="var(--sys-border)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />

                {/* Scroll-Illuminated Active Line */}
                <motion.path
                  d="M 0,15 L 1000,15"
                  fill="none"
                  stroke="url(#pipelineLineGrad)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  style={{ pathLength, opacity: pathOpacity }}
                />

                {/* Subtle Moving Signal Packet */}
                <motion.circle
                  r="3.5"
                  fill="var(--sys-accent)"
                  style={{
                    offsetPath: 'path("M 0,15 L 1000,15")',
                    offsetDistance: useTransform(
                      pathLength,
                      (v) => `${v * 100}%`,
                    ) as never,
                    opacity: pathOpacity,
                    filter: "drop-shadow(0 0 6px var(--sys-accent))",
                  }}
                />
              </svg>
            )}

            {/* Individual System Step Nodes */}
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              const isExpanded = expandedStep === index;
              const isHovered = activeStep === index;
              const stepId = `step-expansion-${step.num}`;

              return (
                <motion.div
                  key={step.num}
                  variants={cardVariants}
                  custom={index * 0.08}
                  onMouseEnter={() => setActiveStep(index)}
                  onMouseLeave={() => setActiveStep(null)}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.2 }}
                  className={`hp-cap-card group relative flex flex-col justify-between p-5 rounded-2xl bg-[var(--sys-bg-secondary)] border transition-all duration-200 shadow-sm z-10 ${
                    isHovered || isExpanded
                      ? "border-[color-mix(in_srgb,var(--sys-accent)_50%,transparent)] shadow-md shadow-[color-mix(in_srgb,var(--sys-accent)_10%,transparent)]"
                      : "border-[var(--sys-border)]"
                  }`}
                >
                  {/* Top Node Header: Number, Phase Label, and Technical Icon */}
                  <div>
                    <div className="flex items-center justify-between mb-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md bg-[var(--sys-accent)] text-white shadow-xs">
                          {step.num}
                        </span>
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--sys-text-secondary)] opacity-80">
                          {step.phaseLabel}
                        </span>
                      </div>

                      <div
                        className="w-8 h-8 rounded-xl flex items-center justify-center bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] text-[var(--sys-accent)] group-hover:scale-105 transition-transform"
                        title={step.tooltipText}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>

                    {/* Step Stage Badge */}
                    <div className="text-[10px] font-mono font-bold tracking-wider text-[var(--sys-accent)] uppercase mb-1">
                      {step.stageBadge}
                    </div>

                    {/* Title & Description */}
                    <h3 className="text-sm font-bold text-[var(--sys-text-primary)] mb-1.5 tracking-tight group-hover:text-[var(--sys-accent)] transition-colors">
                      {step.title}
                    </h3>
                    <p className="text-xs text-[var(--sys-text-secondary)] leading-relaxed mb-3">
                      {step.desc}
                    </p>

                    {/* Secondary Technical Detail */}
                    <div className="text-[11px] font-mono text-[var(--sys-text-secondary)] bg-[var(--sys-bg-tertiary)] p-2.5 rounded-xl border border-[var(--sys-border)] leading-normal mb-3">
                      <span className="text-[var(--sys-accent)] font-bold">
                        ↳{" "}
                      </span>
                      {step.detail}
                    </div>

                    {/* Technical Data Chips */}
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {step.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-[color-mix(in_srgb,var(--sys-accent)_8%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_18%,transparent)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-accent)] transition-colors"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Area: Status & Expandable Sub-Pipeline Trigger */}
                  <div className="pt-3 border-t border-[var(--sys-border)] mt-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-[var(--sys-success)]">
                        <CheckCircle2
                          className="w-3 h-3 text-[var(--sys-success)]"
                          aria-hidden="true"
                        />
                        {step.statusLabel}
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleExpand(index)}
                        aria-expanded={isExpanded}
                        aria-controls={stepId}
                        className="flex items-center gap-1 text-[11px] font-mono font-bold text-[var(--sys-accent)] hover:text-[var(--sys-accent-light)] cursor-pointer transition-colors"
                      >
                        <span>{isExpanded ? "Hide Specs" : "Deep Dive"}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>
                    </div>

                    {/* Expandable Technical Deep Dive Details */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          id={stepId}
                          variants={expansionVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          className="overflow-hidden"
                        >
                          <div className="p-3 rounded-xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] text-xs font-mono">
                            <div className="text-[10px] font-bold text-[var(--sys-accent)] uppercase tracking-wider mb-2 flex items-center gap-1">
                              <Activity className="w-3 h-3" /> Execution
                              Sub-Pipeline
                            </div>

                            {/* Sub-pipeline Flow Steps */}
                            <div className="space-y-1.5 mb-3">
                              {step.subPipeline.map((subItem, sIdx) => (
                                <div
                                  key={subItem.label}
                                  className="flex items-center justify-between text-[10px]"
                                >
                                  <span className="text-[var(--sys-text-primary)]">
                                    {sIdx + 1}. {subItem.label}
                                  </span>
                                  <span className="text-[var(--sys-text-secondary)] opacity-80">
                                    {subItem.sub}
                                  </span>
                                </div>
                              ))}
                            </div>

                            {/* Key Hardware & Model Specs */}
                            <div className="pt-2 border-t border-[var(--sys-border)] space-y-1">
                              {step.specs.map((spec) => (
                                <div
                                  key={spec.label}
                                  className="flex justify-between text-[10px]"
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
            })}
          </motion.div>

          {/* ── Recruiter & Engineering Architecture Flow Toggle ── */}
          <motion.div
            variants={fadeUp}
            custom={0.25}
            className="mt-10 flex flex-col items-center"
          >
            <button
              type="button"
              onClick={() => setShowArchitectureFlow(!showArchitectureFlow)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--sys-bg-secondary)] hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-xs font-mono font-bold text-[var(--sys-text-primary)] transition-all shadow-xs cursor-pointer group"
              aria-expanded={showArchitectureFlow}
            >
              <Layers
                className="w-3.5 h-3.5 text-[var(--sys-accent)]"
                aria-hidden="true"
              />
              <span>
                {showArchitectureFlow
                  ? "Hide Engineering Dataflow"
                  : "View Complete Technical Architecture Flow"}
              </span>
              <ArrowRight
                className={`w-3.5 h-3.5 text-[var(--sys-accent)] transition-transform ${
                  showArchitectureFlow
                    ? "-rotate-90"
                    : "group-hover:translate-x-0.5"
                }`}
                aria-hidden="true"
              />
            </button>

            {/* Recruiter-First High-Density Dataflow Visualizer */}
            <AnimatePresence>
              {showArchitectureFlow && (
                <motion.div
                  initial={{ opacity: 0, height: 0, y: 10 }}
                  animate={{ opacity: 1, height: "auto", y: 0 }}
                  exit={{ opacity: 0, height: 0, y: 10 }}
                  transition={{ duration: 0.3 }}
                  className="w-full max-w-4xl mt-5 p-5 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl overflow-hidden font-mono"
                >
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--sys-border)]">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[var(--sys-accent)]" />
                      <span className="text-xs font-bold text-[var(--sys-text-primary)] uppercase tracking-wider">
                        ReckonBot V2X Full-Stack Dataflow Topology
                      </span>
                    </div>
                    <span className="text-[10px] text-[var(--sys-text-secondary)]">
                      End-to-End Latency &lt; 100 ms
                    </span>
                  </div>

                  {/* 6-Node Architecture Block Flow */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-center">
                    {ARCHITECTURE_DATAFLOW.map((node, nIdx) => (
                      <div
                        key={node.title}
                        className="p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col items-center justify-between gap-1"
                      >
                        <span className="text-[9px] font-bold text-[var(--sys-accent)] bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] px-1.5 py-0.2 rounded">
                          {node.step}
                        </span>
                        <div className="text-xs font-bold text-[var(--sys-text-primary)] mt-1">
                          {node.title}
                        </div>
                        <div className="text-[10px] text-[var(--sys-text-secondary)]">
                          {node.tech}
                        </div>
                        <span className="text-[9px] text-[var(--sys-accent)] opacity-75 mt-1">
                          {node.type}
                        </span>
                        {nIdx < ARCHITECTURE_DATAFLOW.length - 1 && (
                          <span className="text-[var(--sys-border)] font-bold hidden lg:block absolute -right-2 top-1/2 -translate-y-1/2">
                            →
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Architectural Safety Footnote */}
                  <div className="mt-4 pt-3 border-t border-[var(--sys-border)] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[var(--sys-text-secondary)]">
                    <span className="flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-[var(--sys-warning)]" />
                      Hardware Determinism: Ultrasonic auto-brake (&lt;20cm)
                      executes locally even if Wi-Fi drops.
                    </span>
                    <span className="font-semibold text-[var(--sys-accent)]">
                      Deterministic Multi-Tier Safety
                    </span>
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
