"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Activity,
  Shield,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Info,
} from "lucide-react";
import { useSystemStore } from "@/store/systemStore";

export function HealthScoreCard() {
  const { healthScore, healthBreakdown } = useSystemStore();

  const score = healthBreakdown?.score ?? healthScore ?? 85;
  const status = healthBreakdown?.status ?? (score >= 80 ? "OPTIMAL" : score >= 45 ? "DEGRADED" : "CRITICAL");
  const explanation = healthBreakdown?.explanation ?? "All edge hardware nodes and streaming pipelines are operating nominally.";

  const factors = healthBreakdown?.factors ?? {
    botMcu: { score: 40, max: 40, status: "ONLINE", detail: "14ms latency" },
    camVision: { score: 25, max: 30, status: "STREAMING", detail: "30 FPS @ VGA" },
    networkQuality: { score: 12, max: 15, status: "GOOD", detail: "-54 dBm RSSI" },
    batteryPower: { score: 8, max: 10, status: "NOMINAL", detail: "12.2V (84%)" },
    sensorArray: { score: 5, max: 5, status: "ACTIVE", detail: "Ultrasonic + 4x IR + GPS" },
  };

  const getScoreTheme = (s: number) => {
    if (s >= 80) {
      return {
        text: "text-emerald-400",
        border: "border-emerald-500/40",
        bg: "bg-emerald-500/10",
        stroke: "#10b981",
        label: "EXCELLENT / OPTIMAL",
      };
    }
    if (s >= 45) {
      return {
        text: "text-amber-400",
        border: "border-amber-500/40",
        bg: "bg-amber-500/10",
        stroke: "#f59e0b",
        label: "DEGRADED PERFORMANCE",
      };
    }
    return {
      text: "text-rose-400",
      border: "border-rose-500/40",
      bg: "bg-rose-500/10",
      stroke: "#f43f5e",
      label: "CRITICAL SYSTEM FAULT",
    };
  };

  const theme = getScoreTheme(score);
  const strokeDash = (score / 100) * 283; // 2 * PI * 45 ≈ 283

  return (
    <div className="rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] p-6 shadow-xl flex flex-col justify-between">
      <div>
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--sys-border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold font-mono tracking-tight text-[var(--sys-text-primary)]">
                SYSTEM HEALTH SCORE
              </h3>
              <p className="text-[11px] font-mono text-[var(--sys-text-secondary)]">
                Real-time composite reliability index
              </p>
            </div>
          </div>

          <span
            className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border ${theme.border} ${theme.bg} ${theme.text}`}
          >
            {theme.label}
          </span>
        </div>

        {/* Circular Gauge & Score Display */}
        <div className="flex flex-col sm:flex-row items-center gap-6 my-6">
          <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              {/* Background Track */}
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="var(--sys-border)"
                strokeWidth="8"
              />
              {/* Progress Arc */}
              <motion.circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke={theme.stroke}
                strokeWidth="8"
                strokeDasharray="283"
                initial={{ strokeDashoffset: 283 }}
                animate={{ strokeDashoffset: 283 - strokeDash }}
                transition={{ duration: 1.2, ease: "easeOut" }}
                strokeLinecap="round"
              />
            </svg>

            {/* Center Score Number */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-3xl font-extrabold font-mono tracking-tight ${theme.text}`}>
                {score}%
              </span>
              <span className="text-[9px] font-mono text-[var(--sys-text-secondary)] uppercase">
                HEALTH
              </span>
            </div>
          </div>

          {/* Explanation Text & Insights */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start gap-2 p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-xs font-mono">
              <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <p className="text-[var(--sys-text-primary)] leading-relaxed">
                {explanation}
              </p>
            </div>
          </div>
        </div>

        {/* Weighted Factor Breakdown Bars */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold font-mono text-[var(--sys-text-secondary)] uppercase tracking-wider">
            Weighted Factor Diagnostics
          </h4>

          {/* Bot MCU */}
          <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)]/70 border border-[var(--sys-border)] text-xs font-mono">
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-[var(--sys-text-primary)] font-semibold">
                ESP32 Bot Controller ({factors.botMcu.detail})
              </span>
              <span className="font-bold text-cyan-400">
                {factors.botMcu.score}/{factors.botMcu.max} pts
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[var(--sys-border)] overflow-hidden">
              <div
                className="h-full bg-cyan-400 rounded-full transition-all duration-500"
                style={{ width: `${(factors.botMcu.score / factors.botMcu.max) * 100}%` }}
              />
            </div>
          </div>

          {/* ESP32-CAM */}
          <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)]/70 border border-[var(--sys-border)] text-xs font-mono">
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-[var(--sys-text-primary)] font-semibold">
                ESP32-CAM Video Node ({factors.camVision.detail})
              </span>
              <span className="font-bold text-emerald-400">
                {factors.camVision.score}/{factors.camVision.max} pts
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[var(--sys-border)] overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${(factors.camVision.score / factors.camVision.max) * 100}%` }}
              />
            </div>
          </div>

          {/* Network Quality */}
          <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)]/70 border border-[var(--sys-border)] text-xs font-mono">
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-[var(--sys-text-primary)] font-semibold">
                Wi-Fi Signal Strength ({factors.networkQuality.detail})
              </span>
              <span className="font-bold text-purple-400">
                {factors.networkQuality.score}/{factors.networkQuality.max} pts
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[var(--sys-border)] overflow-hidden">
              <div
                className="h-full bg-purple-400 rounded-full transition-all duration-500"
                style={{ width: `${(factors.networkQuality.score / factors.networkQuality.max) * 100}%` }}
              />
            </div>
          </div>

          {/* Battery */}
          <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)]/70 border border-[var(--sys-border)] text-xs font-mono">
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-[var(--sys-text-primary)] font-semibold">
                3S Li-ion Battery Level ({factors.batteryPower.detail})
              </span>
              <span className="font-bold text-amber-400">
                {factors.batteryPower.score}/{factors.batteryPower.max} pts
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[var(--sys-border)] overflow-hidden">
              <div
                className="h-full bg-amber-400 rounded-full transition-all duration-500"
                style={{ width: `${(factors.batteryPower.score / factors.batteryPower.max) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
