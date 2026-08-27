"use client";

import React, { useRef, useState } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import {
  Video,
  BrainCircuit,
  Database,
  Sparkles,
  ArrowRight,
  ArrowDown,
  Play,
  Layers,
  Activity,
  ShieldCheck,
  Zap,
  Gauge,
  Workflow,
  Crosshair,
} from "lucide-react";
import {
  fadeUp,
  fadeIn,
  titleStagger,
  FloatingOrb,
  SplitChars,
  SplitWords,
} from "./shared";

// ─── Technical Data & Capabilities ──────────────────────────────────────────

const MARQUEE_ITEMS = [
  { icon: Video, label: "ESP32-CAM + Webcam Input" },
  { icon: Crosshair, label: "Dual Detection: Circle + Line" },
  { icon: Gauge, label: "Measurement Overlay (px/mm)" },
  { icon: Activity, label: "Real-time Inspection HUD" },
  { icon: Database, label: "Firebase Auth + Firestore" },
  { icon: Workflow, label: "Express API + WebSocket" },
  { icon: BrainCircuit, label: "YOLOv8 Local Inference" },
  { icon: Layers, label: "Dashboard Analytics & History" },
];

const PLATFORM_PILLARS = [
  { title: "Live Inspection", icon: Video, tech: "ESP32-CAM Stream" },
  { title: "Dual AI Detection", icon: BrainCircuit, tech: "YOLOv8 + OpenCV" },
  { title: "Measurement Engine", icon: Gauge, tech: "Calibrated px/mm" },
  { title: "Firebase Auth", icon: ShieldCheck, tech: "JWT & Custom Claims" },
  { title: "Analytics", icon: Activity, tech: "Real-Time KPIs" },
  { title: "System Health", icon: Zap, tech: "Hardware Heartbeats" },
];

// ─── Capability Telemetry Marquee Component ──────────────────────────────────

function CapabilityMarquee({
  isPaused,
  onHover,
}: {
  isPaused: boolean;
  onHover: (hovered: boolean) => void;
}) {
  const shouldReduceMotion = useReducedMotion();
  const items = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <div
      className="relative overflow-hidden py-3 border-y border-[var(--sys-border)] bg-[var(--sys-bg-secondary)]"
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      role="region"
      aria-label="Platform capabilities feed"
    >
      {/* Edge gradient masks */}
      <div className="absolute left-0 top-0 bottom-0 w-16 bg-gradient-to-r from-[var(--sys-bg-primary)] to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-16 bg-gradient-to-l from-[var(--sys-bg-primary)] to-transparent z-10 pointer-events-none" />

      <motion.div
        className="flex items-center gap-8 whitespace-nowrap"
        animate={
          shouldReduceMotion || isPaused ? { x: 0 } : { x: ["0%", "-50%"] }
        }
        transition={{
          duration: 32,
          repeat: Infinity,
          ease: "linear",
        }}
      >
        {items.map((item, i) => {
          const Icon = item.icon;
          return (
            <div
              key={`${item.label}-${i}`}
              className="inline-flex items-center gap-2 text-xs font-mono font-medium text-[var(--sys-text-secondary)] hover:text-[var(--sys-accent)] transition-colors cursor-default"
            >
              <Icon
                className="w-3.5 h-3.5 text-[var(--sys-accent)] shrink-0"
                aria-hidden="true"
              />
              <span>{item.label}</span>
              <span
                className="w-1 h-1 rounded-full bg-[var(--sys-border)] mx-2"
                aria-hidden="true"
              />
            </div>
          );
        })}
      </motion.div>
    </div>
  );
}

// ─── Main HeroSection Component ───────────────────────────────────────────────

export function HeroSection() {
  const heroRef = useRef<HTMLElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const [isMarqueeHovered, setIsMarqueeHovered] = useState(false);

  // Parallax Scroll Tracking
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const heroY = useTransform(
    scrollYProgress,
    [0, 1],
    [0, shouldReduceMotion ? 0 : 60],
  );
  const heroOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  const orb1Y = useTransform(
    scrollYProgress,
    [0, 1],
    [0, shouldReduceMotion ? 0 : -140],
  );
  const orb2Y = useTransform(
    scrollYProgress,
    [0, 1],
    [0, shouldReduceMotion ? 0 : -45],
  );
  const orb3Y = useTransform(
    scrollYProgress,
    [0, 1],
    [0, shouldReduceMotion ? 0 : -90],
  );

  const handleScrollToPipeline = (e: React.MouseEvent) => {
    e.preventDefault();
    const target =
      document.getElementById("demo") || document.querySelector(".hp-section");
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section
      ref={heroRef}
      className="hp-hero relative text-center overflow-hidden pt-28 pb-16 min-h-[92vh] flex flex-col justify-between"
      aria-label="ReckonBot V2X Command Hero"
    >
      {/* ── Background Engineering HUD Grid & Corner Annotations ── */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--sys-text-primary) 1px, transparent 1px), linear-gradient(to bottom, var(--sys-text-primary) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
        aria-hidden="true"
      />

      {/* Subtle Central HUD Radar Circle */}
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[680px] rounded-full border border-[var(--sys-accent)] opacity-[0.05] pointer-events-none"
        aria-hidden="true"
      />

      {/* Ambient Parallax Glow Orbs */}
      <FloatingOrb
        parallaxY={orb1Y}
        style={{
          top: "-10%",
          left: "-8%",
          width: "42%",
          height: "42%",
          background: "radial-gradient(circle, color-mix(in srgb, var(--sys-accent) 14%, transparent) 0%, transparent 70%)",
        }}
        delay={0}
      />
      <FloatingOrb
        parallaxY={orb2Y}
        style={{
          top: "20%",
          right: "-10%",
          width: "35%",
          height: "35%",
          background: "radial-gradient(circle, color-mix(in srgb, var(--sys-info) 12%, transparent) 0%, transparent 70%)",
        }}
        delay={2}
      />
      <FloatingOrb
        parallaxY={orb3Y}
        style={{
          bottom: "-5%",
          left: "28%",
          width: "30%",
          height: "30%",
          background: "radial-gradient(circle, color-mix(in srgb, var(--sys-accent) 8%, transparent) 0%, transparent 70%)",
        }}
        delay={1}
      />

      {/* Technical Corner Annotations (Visible on Desktop) */}
      <div
        className="hidden lg:flex justify-between items-center absolute top-24 inset-x-8 text-[10px] font-mono text-[var(--sys-text-secondary)] opacity-50 select-none pointer-events-none"
        aria-hidden="true"
      >
        <span className="flex items-center gap-1">
          <Crosshair className="w-3 h-3 text-[var(--sys-accent)]" /> SYS //
          V2X.CORE
        </span>
        <span>PERCEPTION // YOLOv8n</span>
      </div>

      <div
        className="hidden lg:flex justify-between items-center absolute bottom-24 inset-x-8 text-[10px] font-mono text-[var(--sys-text-secondary)] opacity-50 select-none pointer-events-none"
        aria-hidden="true"
      >
        <span>EDGE // ESP32-CAM (PORT 81)</span>
        <span>CLOUD // FIRESTORE 10Hz</span>
      </div>

      {/* ── Main Hero Content Container ── */}
      <motion.div
        className="hp-container relative z-10 my-auto"
        style={{ y: heroY, opacity: heroOpacity }}
      >
        {/* Status System Badge */}
        <motion.div
          variants={fadeUp}
          custom={0}
          className="flex justify-center mb-4"
        >
          <div className="hp-hero__badge flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[color-mix(in_srgb,var(--sys-accent)_35%,transparent)] bg-[color-mix(in_srgb,var(--sys-accent)_12%,var(--sys-bg-secondary))] text-[var(--sys-accent)] shadow-xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--sys-accent)] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--sys-accent)]" />
            </span>
            <span className="text-[11px] font-mono font-bold tracking-wider uppercase">
              V2X PLATFORM · VISION + KINEMATICS CORE
            </span>
          </div>
        </motion.div>

        {/* Hero Title with Staggered Character & Word Reveal */}
        <motion.h1
          className="hp-hero__title text-balance text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[var(--sys-text-primary)] mb-4"
          variants={titleStagger}
          initial="hidden"
          animate="visible"
        >
          <SplitChars text="Inspect Smarter," />{" "}
          <span className="bg-gradient-to-r from-[var(--sys-accent)] via-[var(--sys-accent-light)] to-[var(--sys-accent)] bg-clip-text text-transparent inline-block">
            <SplitWords text="In Real Time." />
          </span>
          <br />
          <span className="text-xl sm:text-2xl lg:text-3xl font-semibold text-[var(--sys-text-secondary)] mt-2 block tracking-normal">
            Built for the ReckonBot V2X Workflow.
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          className="hp-hero__subtitle max-w-2xl mx-auto text-sm sm:text-base text-[var(--sys-text-secondary)] leading-relaxed mb-8 text-balance"
          variants={fadeUp}
          custom={0.2}
        >
          ReckonBot V2X unites dedicated ESP32-CAM video streaming, dual-node
          kinematics, YOLOv8 vision intelligence, and calibrated measurement
          overlays into a single mission-control cockpit.
        </motion.p>

        {/* Action CTAs */}
        <motion.div
          variants={fadeUp}
          custom={0.25}
          className="flex items-center justify-center gap-3.5 flex-wrap mb-8"
        >
          <a
            href="/admin"
            className="hp-btn hp-btn--primary hp-glow-pulse group inline-flex items-center gap-2 px-6 py-3 rounded-xl font-mono text-xs font-bold text-white shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Sparkles className="w-4 h-4 text-white" aria-hidden="true" />
            <span>Open Admin Dashboard</span>
            <ArrowRight
              className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform"
              aria-hidden="true"
            />
          </a>

          <a
            href="#demo"
            className="hp-btn hp-btn--ghost inline-flex items-center gap-2 px-5 py-3 rounded-xl font-mono text-xs font-semibold bg-[var(--sys-bg-secondary)] hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Play
              className="w-3.5 h-3.5 text-[var(--sys-accent)] fill-current"
              aria-hidden="true"
            />
            <span>View Live Inspection</span>
          </a>
        </motion.div>

        {/* Explore System Anchor */}
        <motion.div
          variants={fadeIn}
          custom={0.3}
          className="flex justify-center mb-6"
        >
          <button
            type="button"
            onClick={handleScrollToPipeline}
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--sys-text-secondary)] hover:text-[var(--sys-accent)] transition-colors cursor-pointer group"
          >
            <span>Explore System Architecture</span>
            <ArrowDown className="w-3.5 h-3.5 group-hover:translate-y-0.5 transition-transform text-[var(--sys-accent)]" />
          </button>
        </motion.div>
      </motion.div>

      {/* ── Capability Marquee Strip ── */}
      <motion.div variants={fadeIn} custom={0.35} className="w-full mt-auto">
        <CapabilityMarquee
          isPaused={isMarqueeHovered}
          onHover={setIsMarqueeHovered}
        />
      </motion.div>

      {/* ── Core Platform Pillars Modules ── */}
      <motion.div
        variants={fadeIn}
        custom={0.4}
        className="hp-container relative z-10 mt-6 pt-6 border-t border-[var(--sys-border)]"
      >
        <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[var(--sys-text-secondary)] text-center mb-3">
          Core Platform Engineering Pillars
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {PLATFORM_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="flex flex-col items-center p-2.5 rounded-xl bg-[var(--sys-bg-secondary)] hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] hover:border-[var(--sys-accent)] transition-all group text-center cursor-default shadow-xs"
              >
                <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-[color-mix(in_srgb,var(--sys-accent)_10%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_20%,transparent)] text-[var(--sys-accent)] group-hover:scale-105 transition-transform mb-1.5">
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
                <span className="text-xs font-bold text-[var(--sys-text-primary)] group-hover:text-[var(--sys-accent)] transition-colors">
                  {pillar.title}
                </span>
                <span className="text-[10px] font-mono text-[var(--sys-text-secondary)] mt-0.5">
                  {pillar.tech}
                </span>
              </div>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}

export default HeroSection;
