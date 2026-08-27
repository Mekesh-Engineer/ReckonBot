"use client";

import React, { useState, useCallback } from "react";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import {
  Code2,
  Zap,
  Server,
  Database,
  BrainCircuit,
  Radio,
  Video,
  Cpu,
  ChevronDown,
  ChevronUp,
  Layers,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Workflow,
  Copy,
  Check,
} from "lucide-react";
import { AnimatedSection, fadeUp, staggerContainer } from "./shared";

// ─── Types & Technology Stack Data Contract ───────────────────────────────────

type TechCategory = "ALL" | "FRONTEND" | "BACKEND" | "AI" | "DATA" | "HARDWARE";

interface TechItem {
  id: string;
  num: string;
  name: string;
  desc: string;
  layer: string;
  category: TechCategory;
  roleBadge: string;
  icon: React.ComponentType<{ className?: string }>;
  systemPosition: string;
  keyResponsibilities: string[];
}

const TECH_STACK: TechItem[] = [
  {
    id: "tech-react",
    num: "01",
    name: "React 19 + TypeScript",
    desc: "Frontend UI and typed interactions",
    layer: "FRONTEND / APPLICATION",
    category: "FRONTEND",
    roleBadge: "APPLICATION",
    icon: Code2,
    systemPosition: "Client Browser → Next.js App Router Shell",
    keyResponsibilities: [
      "Declarative teleoperation cockpit and telemetry HUD",
      "Typed domain interfaces for motor control, GPS, and alerts",
      "Real-time Zustand state integration via SSE streams",
    ],
  },
  {
    id: "tech-vite",
    num: "02",
    name: "Vite",
    desc: "Fast dev/build pipeline",
    layer: "FRONTEND / BUILD",
    category: "FRONTEND",
    roleBadge: "BUILD TOOLCHAIN",
    icon: Zap,
    systemPosition: "Development Server & Production Bundling Pipeline",
    keyResponsibilities: [
      "Instant Hot Module Replacement (HMR) during prototyping",
      "Optimized ES module tree-shaking and production bundling",
      "Static asset and TypeScript compilation orchestration",
    ],
  },
  {
    id: "tech-express",
    num: "03",
    name: "Express + Node.js",
    desc: "API routing and server orchestration",
    layer: "BACKEND / API GATEWAY",
    category: "BACKEND",
    roleBadge: "GATEWAY / API",
    icon: Server,
    systemPosition: "Central Server Gateway (Port 5000) ↔ Microcontrollers",
    keyResponsibilities: [
      "Ingests 500ms telemetry payloads into thread-safe store",
      "Proxies ESP32-CAM MJPEG streams to bypass browser CORS",
      "Dispatches verified REST teleoperation commands to ESP32 DevKit",
    ],
  },
  {
    id: "tech-firebase",
    num: "04",
    name: "Firebase",
    desc: "Authentication and Firestore data layer",
    layer: "DATA / PERSISTENCE",
    category: "DATA",
    roleBadge: "AUTH & FIRESTORE",
    icon: Database,
    systemPosition: "Cloud Database & Authentication Infrastructure",
    keyResponsibilities: [
      "Role-Based Access Control (RBAC) via Firebase Custom Claims",
      "Encrypted Cloud Firestore persistence for inspection sessions",
      "Historical safety incident logs and audit event queries",
    ],
  },
  {
    id: "tech-fastapi",
    num: "05",
    name: "FastAPI + YOLOv8",
    desc: "Local AI inference service",
    layer: "BACKEND / AI INFERENCE",
    category: "AI",
    roleBadge: "LOCAL AI ENGINE",
    icon: BrainCircuit,
    systemPosition: "Python Microservice ↔ Stream Ingestion Worker",
    keyResponsibilities: [
      "Accelerated YOLOv8 object, human, and barrier localization",
      "Geometric monocular depth trigonometry (d = f·H / h)",
      "Asynchronous emergency stop command dispatch (< 50ms latency)",
    ],
  },
  {
    id: "tech-websocket",
    num: "06",
    name: "WebSocket",
    desc: "Low-latency real-time updates",
    layer: "DATA / REAL-TIME",
    category: "DATA",
    roleBadge: "REAL-TIME NETWORK",
    icon: Radio,
    systemPosition: "Full-Duplex Socket.IO / SSE Communication Bus",
    keyResponsibilities: [
      "10Hz real-time sensor and kinematics telemetry delivery",
      "Bi-directional joystick control command transmission",
      "Instant broadcast of auto-braking and geofence state changes",
    ],
  },
  {
    id: "tech-esp32cam",
    num: "07",
    name: "ESP32-CAM",
    desc: "Embedded camera hardware node",
    layer: "EDGE / VISION NODE",
    category: "HARDWARE",
    roleBadge: "VISION NODE",
    icon: Video,
    systemPosition: "Vehicle Chassis Mount (Port 81 MJPEG Server)",
    keyResponsibilities: [
      "OmniVision OV2640 2MP image sensor capture at VGA (640×480)",
      "Direct-to-PSRAM double frame buffering (4MB memory)",
      "Isolated Wi-Fi streaming decoupled from drive motor PWM core",
    ],
  },
  {
    id: "tech-arduino",
    num: "08",
    name: "Arduino Firmware",
    desc: "Hardware control and acquisition",
    layer: "EDGE / KINEMATICS",
    category: "HARDWARE",
    roleBadge: "DRIVE FIRMWARE",
    icon: Cpu,
    systemPosition: "ESP32 DevKit Master Controller ↔ L298N & Sensors",
    keyResponsibilities: [
      "LEDC hardware PWM generation for dual-channel differential drive",
      "UART2 NMEA GPS sentence parsing and Haversine geofence check",
      "HC-SR04 ultrasonic echo timing with deterministic <20cm cutoff",
    ],
  },
];

const CATEGORY_FILTERS: { id: TechCategory; label: string }[] = [
  { id: "ALL", label: "All Technologies" },
  { id: "FRONTEND", label: "Frontend" },
  { id: "BACKEND", label: "Backend" },
  { id: "AI", label: "AI & Vision" },
  { id: "DATA", label: "Data & Real-Time" },
  { id: "HARDWARE", label: "Hardware & Edge" },
];

const ARCHITECTURE_FLOW = [
  {
    tier: "01",
    name: "Frontend Client",
    tech: "React 19 + TypeScript",
    role: "Telemetry Cockpit & Virtual D-Pad",
  },
  {
    tier: "02",
    name: "Gateway Proxy",
    tech: "Express + Node.js",
    role: "CORS Video Proxy & REST Dispatcher",
  },
  {
    tier: "03",
    name: "AI Perception",
    tech: "FastAPI + YOLOv8",
    role: "Object Detection & Depth Trig",
  },
  {
    tier: "04",
    name: "Real-Time / Cloud",
    tech: "Firebase + WebSocket",
    role: "10Hz Telemetry & Firestore Logs",
  },
  {
    tier: "05",
    name: "Edge Nodes",
    tech: "ESP32-CAM & Arduino",
    role: "Dual-Node Vision & LEDC Drive PWM",
  },
];

// ─── Animation Variants ────────────────────────────────────────────────────────

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: (delay: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1], delay },
  }),
};

// ─── Main TechStackSection Component ──────────────────────────────────────────

export function TechStackSection() {
  const shouldReduceMotion = useReducedMotion();
  const [activeCategory, setActiveCategory] = useState<TechCategory>("ALL");
  const [expandedTechId, setExpandedTechId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showArchitectureFlow, setShowArchitectureFlow] = useState(false);

  const toggleExpand = useCallback((id: string) => {
    setExpandedTechId((prev) => (prev === id ? null : id));
  }, []);

  const handleCopyName = useCallback((name: string, id: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(name);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    }
  }, []);

  return (
    <section
      className="hp-section hp-section--tight relative overflow-hidden"
      style={{
        background: "var(--sys-bg-secondary)",
        borderTop: "1px solid var(--sys-border)",
        borderBottom: "1px solid var(--sys-border)",
      }}
      aria-label="ReckonBot V2X Technology Architecture"
    >
      {/* Background Engineering Guide Grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.025] dark:opacity-[0.04]"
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
              <Workflow
                className="w-3 h-3 text-[var(--sys-accent)]"
                aria-hidden="true"
              />
              TECHNOLOGY STACK // SYSTEM ARCHITECTURE
            </span>
          </motion.div>

          {/* Section Heading */}
          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="hp-heading hp-heading--center"
            style={{ marginBottom: "0.5rem" }}
          >
            Built with a Full-Stack Edge AI Architecture
          </motion.h2>

          {/* Subheading */}
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="hp-subheading hp-subheading--center"
            style={{ marginBottom: "2.25rem" }}
          >
            These are the technologies currently wired in the codebase and
            deployment flow, connecting hardware microcontrollers to real-time
            AI perception and cloud observability.
          </motion.p>

          {/* ── Category Filter Bar ── */}
          <motion.div
            variants={fadeUp}
            custom={0.15}
            className="flex items-center justify-center flex-wrap gap-1.5 mb-8 max-w-3xl mx-auto"
            role="toolbar"
            aria-label="Filter technologies by architectural layer"
          >
            {CATEGORY_FILTERS.map((filter) => {
              const isActive = activeCategory === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setActiveCategory(filter.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer border ${
                    isActive
                      ? "bg-[var(--sys-accent)] text-white border-[var(--sys-accent)] shadow-xs scale-[1.02]"
                      : "bg-[var(--sys-bg-primary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:bg-[var(--sys-bg-tertiary)]"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </motion.div>

          {/* ── 8-Card Technology Architecture Grid ── */}
          <motion.div
            variants={staggerContainer}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {TECH_STACK.map((tech, i) => {
              const Icon = tech.icon;
              const isDimmed =
                activeCategory !== "ALL" && tech.category !== activeCategory;
              const isExpanded = expandedTechId === tech.id;
              const isCopied = copiedId === tech.id;
              const panelId = `tech-panel-${tech.id}`;

              return (
                <motion.div
                  key={tech.id}
                  variants={cardVariants}
                  custom={i * 0.05}
                  whileHover={shouldReduceMotion ? {} : { y: -3 }}
                  transition={{ duration: 0.2 }}
                  className={`relative rounded-2xl bg-[var(--sys-bg-primary)] border p-4 flex flex-col justify-between transition-all duration-200 shadow-sm group ${
                    isDimmed ? "opacity-30 scale-[0.98]" : "opacity-100"
                  } ${
                    isExpanded
                      ? "border-[var(--sys-accent)] ring-2 ring-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] shadow-md"
                      : "border-[var(--sys-border)] hover:border-[color-mix(in_srgb,var(--sys-accent)_40%,transparent)]"
                  }`}
                >
                  <div>
                    {/* Header: Number Index & Layer Badge */}
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-[var(--sys-accent)] text-white shadow-xs">
                          {tech.num}
                        </span>
                        <span className="text-[9px] font-mono font-bold tracking-wider text-[var(--sys-text-secondary)] uppercase">
                          {tech.layer.split(" ")[0]}
                        </span>
                      </div>

                      <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-[color-mix(in_srgb,var(--sys-accent)_8%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_20%,transparent)] text-[var(--sys-accent)]">
                        {tech.roleBadge}
                      </span>
                    </div>

                    {/* Tech Title & Icon */}
                    <div className="flex items-start gap-3 mb-2">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-[color-mix(in_srgb,var(--sys-accent)_10%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_22%,transparent)] text-[var(--sys-accent)] group-hover:scale-105 transition-transform"
                        aria-hidden="true"
                      >
                        <Icon className="w-4 h-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <h3 className="text-sm font-bold text-[var(--sys-text-primary)] tracking-tight truncate group-hover:text-[var(--sys-accent)] transition-colors">
                            {tech.name}
                          </h3>

                          {/* Quick Copy Button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyName(tech.name, tech.id);
                            }}
                            className="p-1 rounded text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:bg-[var(--sys-bg-tertiary)] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            title="Copy technology name"
                            aria-label={`Copy ${tech.name}`}
                          >
                            {isCopied ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>

                        <p className="text-xs text-[var(--sys-text-secondary)] leading-relaxed mt-0.5">
                          {tech.desc}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Card Bottom: System Position & Expandable Breakdown */}
                  <div className="pt-3 border-t border-[var(--sys-border)] mt-3">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-[10px] text-[var(--sys-text-secondary)] flex items-center gap-1">
                        <CheckCircle2
                          className="w-3 h-3 text-emerald-400"
                          aria-hidden="true"
                        />
                        Active Layer
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleExpand(tech.id)}
                        aria-expanded={isExpanded}
                        aria-controls={panelId}
                        className="flex items-center gap-1 text-[11px] font-bold text-[var(--sys-accent)] hover:text-[var(--sys-accent-light)] transition-colors cursor-pointer"
                      >
                        <span>
                          {isExpanded ? "Hide Specs" : "Architecture"}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>
                    </div>

                    {/* Expandable Architecture Inspector Panel */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          id={panelId}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{
                            duration: 0.25,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="overflow-hidden mt-3"
                        >
                          <div className="p-3 rounded-xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-xs font-mono">
                            <div className="text-[10px] font-bold text-[var(--sys-accent)] uppercase tracking-wider mb-1.5 flex items-center gap-1">
                              <Sparkles className="w-3 h-3" /> System Position
                            </div>
                            <div className="text-[11px] text-[var(--sys-text-primary)] mb-2.5 pb-2 border-b border-[var(--sys-border)]">
                              {tech.systemPosition}
                            </div>

                            <div className="text-[10px] font-bold text-[var(--sys-text-secondary)] uppercase tracking-wider mb-1.5">
                              Core Functions
                            </div>
                            <ul className="space-y-1 text-[10px] text-[var(--sys-text-secondary)]">
                              {tech.keyResponsibilities.map((resp, rIdx) => (
                                <li
                                  key={rIdx}
                                  className="flex items-start gap-1.5 leading-normal"
                                >
                                  <span className="text-[var(--sys-accent)] font-bold shrink-0">
                                    ↳
                                  </span>
                                  <span>{resp}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>

          {/* ── Recruiter Full-Stack Architecture Dataflow Visualizer ── */}
          <motion.div
            variants={fadeUp}
            custom={0.25}
            className="mt-10 flex flex-col items-center"
          >
            <button
              type="button"
              onClick={() => setShowArchitectureFlow(!showArchitectureFlow)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--sys-bg-primary)] hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-xs font-mono font-bold text-[var(--sys-text-primary)] transition-all shadow-xs cursor-pointer group"
              aria-expanded={showArchitectureFlow}
            >
              <Layers
                className="w-3.5 h-3.5 text-[var(--sys-accent)]"
                aria-hidden="true"
              />
              <span>
                {showArchitectureFlow
                  ? "Hide Stack Architecture Flow"
                  : "View Full-Stack Dataflow Topology"}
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

            {/* Expandable Architecture Dataflow Topology Strip */}
            <AnimatePresence>
              {showArchitectureFlow && (
                <motion.div
                  initial={{ opacity: 0, height: 0, y: 8 }}
                  animate={{ opacity: 1, height: "auto", y: 0 }}
                  exit={{ opacity: 0, height: 0, y: 8 }}
                  transition={{ duration: 0.28 }}
                  className="w-full max-w-4xl mt-4 p-5 rounded-2xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] shadow-xl overflow-hidden font-mono text-xs"
                >
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--sys-border)]">
                    <span className="text-[10px] font-bold text-[var(--sys-accent)] uppercase tracking-wider">
                      ReckonBot V2X 5-Tier Dataflow Sequence
                    </span>
                    <span className="text-[10px] text-[var(--sys-text-secondary)]">
                      Coordinated Edge-to-Cloud Pipeline
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-center">
                    {ARCHITECTURE_FLOW.map((flow, fIdx) => (
                      <div
                        key={flow.tier}
                        className="p-3 rounded-xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col items-center justify-between gap-1"
                      >
                        <span className="text-[9px] font-bold text-[var(--sys-accent)] bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] px-1.5 py-0.2 rounded">
                          Tier {flow.tier}
                        </span>
                        <div className="text-xs font-bold text-[var(--sys-text-primary)] mt-1">
                          {flow.name}
                        </div>
                        <div className="text-[10px] text-[var(--sys-accent)] font-semibold">
                          {flow.tech}
                        </div>
                        <span className="text-[9px] text-[var(--sys-text-secondary)] leading-tight mt-1">
                          {flow.role}
                        </span>
                        {fIdx < ARCHITECTURE_FLOW.length - 1 && (
                          <span className="text-[var(--sys-border)] font-bold hidden lg:block absolute -right-2 top-1/2 -translate-y-1/2">
                            →
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Architecture Integrity Footnote */}
                  <div className="mt-4 pt-3 border-t border-[var(--sys-border)] flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] text-[var(--sys-text-secondary)]">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      Strict Decoupling: Video streaming runs on ESP32-CAM (Port
                      81), freeing the drive MCU for kinematics.
                    </span>
                    <span className="font-semibold text-[var(--sys-accent)]">
                      Deterministic Full-Stack Integration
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

export default TechStackSection;
