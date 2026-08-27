"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { HeaderBar } from "@/components/layouts/HeaderBar";
import {
  Bot,
  Cpu,
  Eye,
  Zap,
  Globe,
  Radio,
  Sparkles,
  ShieldCheck,
  Layers,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";

export function PublicHeader() {
  return <HeaderBar />;
}

// ─── Stack Signature Definition ───────────────────────────────────────────────

const STACK_SIGNATURE = [
  { name: "ESP32 FreeRTOS", category: "EDGE MCU", icon: Cpu },
  { name: "YOLOv8 Vision", category: "AI INFERENCE", icon: Eye },
  { name: "FastAPI Gateway", category: "BACKEND API", icon: Zap },
  { name: "Next.js 15 App", category: "WEB COCKPIT", icon: Globe },
];

const QUICK_LINKS = [
  { label: "Live Cockpit", href: "#demo" },
  { label: "Pipeline & Architecture", href: "#how-it-works" },
  { label: "Interface Showcase", href: "#showcase" },
  { label: "Capability Matrix", href: "#capabilities" },
  { label: "Full-Stack Tech", href: "#tech-stack" },
  { label: "Admin Mission Control", href: "/admin" },
];

// ─── Upgraded PublicFooter Component ──────────────────────────────────────────

export function PublicFooter() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <footer
      className="relative border-t border-[var(--sys-border)] bg-[var(--sys-bg-secondary)] text-[var(--sys-text-secondary)] text-xs transition-colors duration-300 overflow-hidden font-sans select-none"
      role="contentinfo"
      aria-label="ReckonBot V2X System Signature"
    >
      {/* ── Background Engineering HUD Grid Texture ── */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.025] dark:opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--sys-text-primary) 1px, transparent 1px), linear-gradient(to bottom, var(--sys-text-primary) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
        aria-hidden="true"
      />

      {/* ── Top System Signal Divider Track ── */}
      <div className="relative w-full h-px bg-[var(--sys-border)] overflow-hidden">
        {!shouldReduceMotion ? (
          <motion.div
            className="absolute top-1/2 -translate-y-1/2 w-8 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[var(--sys-accent)] to-transparent shadow-[0_0_8px_var(--sys-accent)]"
            animate={{ left: ["-10%", "110%"] }}
            transition={{
              duration: 5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            aria-hidden="true"
          />
        ) : (
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-full bg-[var(--sys-accent)]"
            aria-hidden="true"
          />
        )}
      </div>

      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-12 relative z-10">
        {/* ── Main Footer Grid (3 Columns) ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 pb-10">
          {/* Column 1: Brand & Autonomous System Mission (5 cols) */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] text-[var(--sys-accent)] shrink-0 shadow-xs"
                  aria-hidden="true"
                >
                  <Bot className="w-5 h-5 text-[var(--sys-accent)]" />
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-extrabold text-[var(--sys-text-primary)] tracking-tight">
                      ReckonBot V2X
                    </span>
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] text-[var(--sys-accent)] uppercase tracking-wider">
                      AUTONOMOUS ROBOTICS
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--sys-text-secondary)] font-mono">
                    Node 01 // Vision &amp; Kinematics Fleet
                  </p>
                </div>
              </div>

              <p className="text-xs text-[var(--sys-text-secondary)] leading-relaxed max-w-md mb-4">
                Autonomous robotics platform unifying monocular computer vision,
                ultrasonic obstacle evasion, dual ESP32 telemetry, and cloud
                auditing into one deterministic cockpit.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2 text-[11px] font-mono text-[var(--sys-text-secondary)]">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[color-mix(in_srgb,var(--sys-success)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-success)_30%,transparent)] text-[var(--sys-success)] font-bold text-[10px]">
                <CheckCircle2 className="w-3 h-3 text-[var(--sys-success)]" />
                PRODUCTION READY
              </span>
              <span className="text-[var(--sys-border)]">•</span>
              <span>10Hz Core Loop</span>
            </div>
          </div>

          {/* Column 2: System Navigation / Shortcuts (3 cols) */}
          <div className="lg:col-span-3">
            <h4 className="text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--sys-text-primary)] mb-3.5 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[var(--sys-accent)]" />
              <span>Platform Directory</span>
            </h4>
            <ul className="space-y-2 text-xs font-mono">
              {QUICK_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="inline-flex items-center gap-1 text-[var(--sys-text-secondary)] hover:text-[var(--sys-accent)] transition-colors group"
                  >
                    <span className="text-[var(--sys-accent)] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                      ↳
                    </span>
                    <span>{link.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Full-Stack Signature Badges (4 cols) */}
          <div className="lg:col-span-4 flex flex-col justify-between">
            <div>
              <h4 className="text-[11px] font-mono font-bold uppercase tracking-widest text-[var(--sys-text-primary)] mb-3.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--sys-accent)]" />
                <span>Full-Stack Signature</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STACK_SIGNATURE.map((tech) => {
                  const Icon = tech.icon;
                  return (
                    <div
                      key={tech.name}
                      className="p-2.5 rounded-xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] hover:border-[var(--sys-accent)] transition-all text-xs font-mono group shadow-2xs flex items-center gap-2.5"
                    >
                      <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-[color-mix(in_srgb,var(--sys-accent)_10%,transparent)] text-[var(--sys-accent)] shrink-0 group-hover:scale-105 transition-transform">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--sys-text-primary)] truncate text-[11px]">
                          {tech.name}
                        </div>
                        <div className="text-[9px] text-[var(--sys-text-secondary)] uppercase">
                          {tech.category}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-[var(--sys-border)] flex items-center justify-between text-[10px] font-mono text-[var(--sys-text-secondary)]">
              <span>SECURITY: RBAC / AES-256</span>
              <span className="text-[var(--sys-accent)] font-semibold">
                AUDIT LOGGED
              </span>
            </div>
          </div>
        </div>

        {/* ── Single Clean Bottom Bar Divider ── */}
        <div className="pt-6 border-t border-[var(--sys-border)] flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] font-mono text-[var(--sys-text-secondary)]">
          {/* System Interface Ready Status Badge */}
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="font-bold text-[var(--sys-text-primary)]">
              SYSTEM INTERFACE READY
            </span>
            <span className="text-[var(--sys-border)]">•</span>
            <span>V2X CORE ACTIVE</span>
          </div>

          {/* Dynamic Copyright Statement */}
          <div>
            © {new Date().getFullYear()} ReckonBot V2X. All rights reserved.
          </div>

          {/* Telemetry Architecture Protocol Footnote */}
          <div className="text-[10px] text-[var(--sys-text-secondary)] opacity-80">
            10Hz TELEMETRY STREAM // SUB-50MS BRAKING
          </div>
        </div>
      </div>
    </footer>
  );
}

export default PublicFooter;
