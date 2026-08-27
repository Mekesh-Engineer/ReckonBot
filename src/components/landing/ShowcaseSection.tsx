"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import {
  Video,
  Crosshair,
  Gamepad2,
  Database,
  Maximize2,
  Minimize2,
  Sparkles,
  ShieldCheck,
  Zap,
  Info,
  CheckCircle2,
  Layers,
  X,
  Radio,
  Sliders,
  ExternalLink,
  ArrowRight,
} from "lucide-react";
import inspectorInterfaceImage from "@/assets/image.png";
import { AnimatedSection, fadeUp, staggerContainer } from "./shared";

// ─── Component Interfaces & Showcase Data ──────────────────────────────────────

interface ShowcaseItem {
  id: string;
  src: typeof inspectorInterfaceImage | string;
  label: string;
  category: string;
  pos: string;
  icon: React.ComponentType<{ className?: string }>;
  tagline: string;
  desc: string;
  chips: string[];
  specs: { label: string; value: string }[];
  hotspots: { title: string; desc: string; top: string; left: string }[];
}

const SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    id: "workspace-vision",
    src: inspectorInterfaceImage,
    label: "Live Inspection Interface",
    category: "PERCEPTION / VISION",
    pos: "top left",
    icon: Video,
    tagline:
      "Real-time ESP32-CAM MJPEG stream with YOLOv8 object & human bounding boxes.",
    desc: "Provides continuous 24+ FPS VGA camera acquisition over a proxy-routed HTTP stream, eliminating browser CORS restrictions while running edge detection.",
    chips: [
      "VGA 640×480",
      "MJPEG / Port 81",
      "YOLOv8n ONNX",
      "Sub-50ms E-Stop",
    ],
    specs: [
      { label: "Camera Core", value: "OmniVision OV2640" },
      { label: "Buffer Architecture", value: "4MB Direct-to-PSRAM" },
      { label: "Latency Budget", value: "< 100 ms (Local Subnet)" },
    ],
    hotspots: [
      {
        title: "YOLOv8 BBox",
        desc: "88.4% mAP@50 object localization",
        top: "38%",
        left: "60%",
      },
      {
        title: "Status HUD",
        desc: "Real-time FPS and latency counter",
        top: "82%",
        left: "15%",
      },
    ],
  },
  {
    id: "workspace-measurement",
    src: inspectorInterfaceImage,
    label: "Detection + Measurement Overlay",
    category: "SPATIAL / DEPTH",
    pos: "center center",
    icon: Crosshair,
    tagline: "Monocular depth estimation and px/mm spatial calibration array.",
    desc: "Combines geometric ground-plane trigonometry with calibrated camera intrinsics to estimate real-world distance (meters) and surface defect dimensions.",
    chips: [
      "px/mm Calibration",
      "Depth Trig: d=(f·H)/h",
      "Confidence Filtering",
      "Defect Tagging",
    ],
    specs: [
      { label: "Depth Formula", value: "Pin-hole Monocular Model" },
      { label: "Safety Threshold", value: "< 0.50 m Auto-Brake Trigger" },
      { label: "Taxonomy", value: "8-Class Indoor Object Set" },
    ],
    hotspots: [
      {
        title: "Depth Vector",
        desc: "Distance estimate tag",
        top: "48%",
        left: "72%",
      },
      {
        title: "Target Box",
        desc: "Class confidence tag",
        top: "35%",
        left: "55%",
      },
    ],
  },
  {
    id: "workspace-teleop",
    src: inspectorInterfaceImage,
    label: "Operator Control Workspace",
    category: "KINEMATICS / CONTROL",
    pos: "bottom left",
    icon: Gamepad2,
    tagline:
      "8-way virtual D-Pad, LEDC PWM speed throttling, and emergency braking.",
    desc: "Connects operators to the L298N dual H-Bridge driver with automated speed capping (255 → 100 PWM) inside GPS quiet zones and instant ultrasonic auto-braking.",
    chips: [
      "Virtual 8-Way D-Pad",
      "LEDC PWM (0–255)",
      "Geofence Clamp",
      "Sonar Auto-Brake",
    ],
    specs: [
      { label: "Drive MCU", value: "ESP32 DevKit Dual-Core" },
      { label: "PWM Kinematics", value: "1 kHz LEDC Hardware PWM" },
      { label: "Hardware Braking", value: "HC-SR04 < 20 cm Cutoff" },
    ],
    hotspots: [
      {
        title: "Sonar Clearance",
        desc: "1.45m ultrasonic distance",
        top: "75%",
        left: "40%",
      },
      {
        title: "PWM Gauge",
        desc: "Dual-channel motor telemetry",
        top: "20%",
        left: "25%",
      },
    ],
  },
  {
    id: "workspace-analytics",
    src: inspectorInterfaceImage,
    label: "Session Analytics Source",
    category: "CLOUD / PERSISTENCE",
    pos: "bottom right",
    icon: Database,
    tagline:
      "Cloud Firestore telemetry persistence, incident audit trails, and PDF reports.",
    desc: "Captures 10Hz sensor data, geofence boundary transitions, blocked horn attempts, and battery discharge curves for traceable compliance auditing.",
    chips: [
      "Cloud Firestore",
      "10Hz Telemetry Stream",
      "Incident Event Log",
      "PDF/CSV Exporter",
    ],
    specs: [
      { label: "Database Service", value: "Cloud Firestore" },
      { label: "Event Logging", value: "Rolling 50-Sample Buffer" },
      { label: "Report Worker", value: "BullMQ Background Queue" },
    ],
    hotspots: [
      {
        title: "Event Audit",
        desc: "Timestamped safety log entry",
        top: "80%",
        left: "70%",
      },
      {
        title: "Battery State",
        desc: "11.8V 3S Li-ion monitoring",
        top: "15%",
        left: "80%",
      },
    ],
  },
];

// ─── Animation Variants ────────────────────────────────────────────────────────

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: (delay: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1], delay },
  }),
};

// ─── Main ShowcaseSection Component ───────────────────────────────────────────

export function ShowcaseSection() {
  const shouldReduceMotion = useReducedMotion();
  const [selectedItem, setSelectedItem] = useState<ShowcaseItem>(
    SHOWCASE_ITEMS[0],
  );
  const [activeModalItem, setActiveModalItem] = useState<ShowcaseItem | null>(
    null,
  );
  const [hoveredHotspot, setHoveredHotspot] = useState<string | null>(null);

  // Close focus modal on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveModalItem(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const getImageSrc = useCallback((src: ShowcaseItem["src"]) => {
    return typeof src === "string" ? src : (src as { src: string }).src;
  }, []);

  return (
    <section
      className="hp-section hp-section--tight relative overflow-hidden"
      style={{ background: "var(--sys-bg-secondary)" }}
      aria-label="ReckonBot V2X Interface Showcase"
    >
      {/* Background Ambient Guide Texture */}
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
          {/* Eyebrow Badge */}
          <motion.div
            variants={fadeUp}
            className="flex items-center justify-center gap-2 mb-2"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_30%,transparent)] text-[var(--sys-accent)]">
              <Sparkles
                className="w-3 h-3 text-[var(--sys-accent)]"
                aria-hidden="true"
              />
              INTEGRATED COMMAND COCKPIT WORKSPACES
            </span>
          </motion.div>

          {/* Section Heading */}
          <motion.h2
            variants={fadeUp}
            custom={0.05}
            className="hp-heading hp-heading--center"
            style={{ marginBottom: "0.5rem" }}
          >
            Built Around the Real ReckonBot Interface
          </motion.h2>

          {/* Subheading */}
          <motion.p
            variants={fadeUp}
            custom={0.1}
            className="hp-subheading hp-subheading--center"
            style={{ marginBottom: "2.5rem" }}
          >
            Explore the 4 core sub-interfaces powering the mission control
            platform: live camera perception, calibrated spatial overlays,
            teleoperation kinematics, and cloud analytics.
          </motion.p>

          {/* ── Interactive Workspace Mode Switcher ── */}
          <motion.div
            variants={fadeUp}
            custom={0.15}
            className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-6 max-w-4xl mx-auto"
            role="tablist"
            aria-label="Workspace view selector"
          >
            {SHOWCASE_ITEMS.map((item) => {
              const Icon = item.icon;
              const isSelected = selectedItem.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`panel-${item.id}`}
                  onClick={() => setSelectedItem(item)}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-mono font-bold transition-all cursor-pointer text-left ${
                    isSelected
                      ? "bg-[var(--sys-bg-primary)] border-[var(--sys-accent)] text-[var(--sys-accent)] shadow-md shadow-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] scale-[1.01]"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:border-[var(--sys-accent)]/50"
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                      isSelected
                        ? "bg-[var(--sys-accent)] text-white border-[var(--sys-accent)]"
                        : "bg-[var(--sys-bg-secondary)] text-[var(--sys-text-secondary)] border-[var(--sys-border)]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  </div>
                  <span className="truncate">{item.label.split(" ")[0]}</span>
                </button>
              );
            })}
          </motion.div>

          {/* ── Active Hero Workspace Interactive Preview Card ── */}
          <motion.div
            key={selectedItem.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            id={`panel-${selectedItem.id}`}
            role="tabpanel"
            className="mb-8 rounded-3xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] overflow-hidden shadow-xl"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
              {/* Left Column: Interactive Image Viewport with Hotspots (7 Columns) */}
              <div className="lg:col-span-7 relative bg-black min-h-[320px] sm:min-h-[380px] overflow-hidden group">
                <img
                  src={getImageSrc(selectedItem.src)}
                  alt={selectedItem.label}
                  className="w-full h-full object-cover block transition-transform duration-500 group-hover:scale-[1.02]"
                  style={{ objectPosition: selectedItem.pos }}
                />

                {/* Ambient Visual Scanline Effect */}
                <div
                  className="absolute inset-0 pointer-events-none opacity-25"
                  style={{
                    backgroundImage:
                      "linear-gradient(rgba(56, 189, 248, 0.1) 1px, transparent 1px)",
                    backgroundSize: "100% 24px",
                  }}
                  aria-hidden="true"
                />

                {/* Top Category Badge */}
                <div className="absolute top-4 left-4 z-10">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider bg-black text-[var(--sys-accent)] border border-[var(--sys-border)]">
                    <Radio className="w-3 h-3 animate-pulse text-[var(--sys-accent)]" />
                    {selectedItem.category}
                  </span>
                </div>

                {/* Focus Lightbox Modal Button */}
                <button
                  type="button"
                  onClick={() => setActiveModalItem(selectedItem)}
                  className="absolute top-4 right-4 z-10 p-2 rounded-xl bg-black hover:bg-slate-900 border border-slate-700 text-slate-200 hover:text-white transition-all cursor-pointer shadow-md"
                  title="Expand to Fullscreen Focus Lightbox"
                  aria-label="Expand workspace view"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>

                {/* Interactive Hotspot Radar Pins */}
                {selectedItem.hotspots.map((spot, sIdx) => {
                  const isHovered =
                    hoveredHotspot === `${selectedItem.id}-${sIdx}`;
                  return (
                    <div
                      key={spot.title}
                      style={{ top: spot.top, left: spot.left }}
                      className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                      onMouseEnter={() =>
                        setHoveredHotspot(`${selectedItem.id}-${sIdx}`)
                      }
                      onMouseLeave={() => setHoveredHotspot(null)}
                    >
                      <button
                        type="button"
                        className="relative flex items-center justify-center w-6 h-6 rounded-full bg-[var(--sys-accent)] text-white shadow-lg cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-400"
                        aria-label={`Hotspot: ${spot.title}`}
                      >
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--sys-accent)] opacity-60" />
                        <Crosshair className="w-3 h-3 relative z-10" />
                      </button>

                      {/* Tooltip on Hotspot Hover */}
                      <AnimatePresence>
                        {isHovered && (
                          <motion.div
                            initial={{ opacity: 0, y: 4, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 4, scale: 0.95 }}
                            transition={{ duration: 0.15 }}
                            className="absolute bottom-8 left-1/2 -translate-x-1/2 w-48 p-2.5 rounded-xl bg-black border border-slate-700 text-white font-mono text-[10px] shadow-2xl pointer-events-none z-30"
                          >
                            <div className="font-bold text-[var(--sys-accent)] uppercase mb-0.5">
                              {spot.title}
                            </div>
                            <p className="text-slate-300 leading-tight">
                              {spot.desc}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>

              {/* Right Column: Detailed Workspace Specifications & Deep-Dive (5 Columns) */}
              <div className="lg:col-span-5 p-6 flex flex-col justify-between bg-[var(--sys-bg-primary)]">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-2 h-2 rounded-full bg-[var(--sys-accent)]" />
                    <span className="text-[10px] font-mono font-bold tracking-widest text-[var(--sys-text-secondary)] uppercase">
                      Workspace Detail
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-[var(--sys-text-primary)] mb-2 tracking-tight">
                    {selectedItem.label}
                  </h3>

                  <p className="text-xs text-[var(--sys-text-secondary)] leading-relaxed mb-4">
                    {selectedItem.desc}
                  </p>

                  {/* Technical Chips Grid */}
                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {selectedItem.chips.map((chip) => (
                      <span
                        key={chip}
                        className="text-[10px] font-mono font-semibold px-2.5 py-1 rounded-lg bg-[color-mix(in_srgb,var(--sys-accent)_8%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_20%,transparent)] text-[var(--sys-accent)]"
                      >
                        {chip}
                      </span>
                    ))}
                  </div>

                  {/* Technical Architecture Specs Table */}
                  <div className="space-y-2 p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] font-mono text-xs mb-4">
                    <div className="text-[10px] font-bold text-[var(--sys-text-secondary)] uppercase tracking-wider mb-1">
                      Engine Parameters
                    </div>
                    {selectedItem.specs.map((spec) => (
                      <div
                        key={spec.label}
                        className="flex items-center justify-between text-[11px]"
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

                {/* Subsystem Action CTA */}
                <div className="pt-3 border-t border-[var(--sys-border)] flex items-center justify-between">
                  <a
                    href="/admin"
                    className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[var(--sys-accent)] hover:text-[var(--sys-accent-light)] transition-colors group"
                  >
                    <span>Launch in Command HUD</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </a>
                  <span className="text-[10px] font-mono text-[var(--sys-text-secondary)]">
                    10Hz Verified
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* ── 4-Card Responsive Grid (Preserving All Original 4 Workspaces) ── */}
          <motion.div
            variants={staggerContainer}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {SHOWCASE_ITEMS.map((item, i) => {
              const Icon = item.icon;
              const isSelected = selectedItem.id === item.id;
              return (
                <motion.div
                  key={item.id}
                  variants={cardVariants}
                  custom={i * 0.08}
                  whileHover={shouldReduceMotion ? {} : { y: -4 }}
                  transition={{ duration: 0.25 }}
                  onClick={() => setSelectedItem(item)}
                  className={`relative rounded-2xl overflow-hidden border bg-[var(--sys-bg-primary)] p-4 flex flex-col justify-between cursor-pointer transition-all duration-200 shadow-sm ${
                    isSelected
                      ? "border-[var(--sys-accent)] ring-2 ring-[color-mix(in_srgb,var(--sys-accent)_30%,transparent)] shadow-md"
                      : "border-[var(--sys-border)] hover:border-[var(--sys-accent)]/60"
                  }`}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      setSelectedItem(item);
                    }
                  }}
                  aria-label={`Select workspace ${item.label}`}
                >
                  <div>
                    {/* Thumbnail Image Container */}
                    <div className="relative w-full h-36 rounded-xl overflow-hidden mb-3 border border-[var(--sys-border)] bg-black">
                      <img
                        src={getImageSrc(item.src)}
                        alt={item.label}
                        className="w-full h-full object-cover block transition-transform duration-300 hover:scale-105"
                        style={{ objectPosition: item.pos }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />
                      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
                        <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded bg-black/80 border border-slate-700 text-white">
                          {item.category.split(" ")[0]}
                        </span>
                        <div className="w-5 h-5 rounded-full bg-[var(--sys-accent)] text-white flex items-center justify-center">
                          <Icon className="w-3 h-3" />
                        </div>
                      </div>
                    </div>

                    <h4 className="text-xs font-bold text-[var(--sys-text-primary)] mb-1 tracking-tight">
                      {item.label}
                    </h4>
                    <p className="text-[11px] text-[var(--sys-text-secondary)] line-clamp-2 leading-relaxed mb-3">
                      {item.tagline}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[var(--sys-border)] flex items-center justify-between text-[10px] font-mono text-[var(--sys-accent)] font-bold">
                    <span>{isSelected ? "● ACTIVE VIEW" : "SWITCH VIEW"}</span>
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </AnimatedSection>
      </div>

      {/* ── Focus Mode Fullscreen Modal ── */}
      <AnimatePresence>
        {activeModalItem && (
          <div
            className="fixed inset-0 z-[600] flex items-center justify-center p-4 sm:p-6 bg-black/85 animate-fade-in"
            onClick={() => setActiveModalItem(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Workspace inspection lightbox"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.25 }}
              className="relative w-full max-w-5xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] rounded-3xl overflow-hidden shadow-2xl flex flex-col font-sans"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--sys-border)] bg-[var(--sys-bg-tertiary)]">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--sys-accent)] animate-pulse" />
                  <h3 className="font-bold text-sm text-[var(--sys-text-primary)] font-mono uppercase">
                    {activeModalItem.label} // FULL FOCUS
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModalItem(null)}
                  className="p-1.5 rounded-lg bg-[var(--sys-bg-secondary)] hover:bg-[var(--sys-bg-tertiary)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] transition-colors cursor-pointer"
                  aria-label="Close focus view"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body: Large Image & Technical Breakdown */}
              <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 rounded-2xl overflow-hidden bg-black border border-[var(--sys-border)] max-h-[500px]">
                  <img
                    src={getImageSrc(activeModalItem.src)}
                    alt={activeModalItem.label}
                    className="w-full h-full object-contain block"
                  />
                </div>

                <div className="lg:col-span-4 flex flex-col justify-between font-mono text-xs">
                  <div>
                    <div className="text-[10px] font-bold text-[var(--sys-accent)] uppercase tracking-wider mb-1">
                      {activeModalItem.category}
                    </div>
                    <p className="text-xs text-[var(--sys-text-secondary)] leading-relaxed mb-4">
                      {activeModalItem.desc}
                    </p>

                    <div className="space-y-2 mb-4">
                      {activeModalItem.specs.map((s) => (
                        <div
                          key={s.label}
                          className="p-2 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex justify-between"
                        >
                          <span className="text-[var(--sys-text-secondary)]">
                            {s.label}:
                          </span>
                          <strong className="text-[var(--sys-text-primary)]">
                            {s.value}
                          </strong>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveModalItem(null)}
                    className="w-full py-2.5 rounded-xl bg-[var(--sys-accent)] hover:bg-[var(--sys-accent-light)] text-white font-bold text-xs transition-colors cursor-pointer"
                  >
                    Return to Mission Dashboard
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default ShowcaseSection;
