"use client";

import React, { useState, useEffect } from "react";
import { useControlStore } from "@/store/controlStore";
import { useSystemStore } from "@/store/systemStore";
import {
  Navigation,
  Compass,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Zap,
  Gauge,
  Layers,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Radio,
  Cpu,
} from "lucide-react";

export interface AIDecisionData {
  action: string;
  cmd: string;
  target_pwm: number;
  steering_bias: number;
  confidence: number;
  reason: string;
  hazard_level: "SAFE" | "CAUTION" | "CRITICAL";
  timestamp: string;
}

export interface SectorData {
  name: string;
  obstacle_count: number;
  min_distance_m: number | null;
  has_critical_hazard: boolean;
  has_warning_hazard: boolean;
  has_pedestrian: boolean;
  free_space_score: number;
}

export interface SpatialSectorsData {
  left_sector: SectorData;
  center_sector: SectorData;
  right_sector: SectorData;
  best_evasion_sector: string;
  nearest_overall_distance_m: number | null;
  is_path_clear: boolean;
}

export function AIDecisionHUD() {
  const { mode } = useControlStore();
  const { telemetry } = useSystemStore();

  const isAutomatic = mode === "AUTOMATIC";

  // Simulated / live stream decision hook
  const [decision, setDecision] = useState<AIDecisionData>({
    action: "CLEAR_CRUISE",
    cmd: "FORWARD",
    target_pwm: 180,
    steering_bias: 0.0,
    confidence: 0.96,
    reason: "Forward corridor clear (100% clearance). Cruising at 180 PWM.",
    hazard_level: "SAFE",
    timestamp: new Date().toISOString(),
  });

  const [sectors, setSectors] = useState<SpatialSectorsData>({
    left_sector: {
      name: "LEFT",
      obstacle_count: 0,
      min_distance_m: null,
      has_critical_hazard: false,
      has_warning_hazard: false,
      has_pedestrian: false,
      free_space_score: 1.0,
    },
    center_sector: {
      name: "CENTER",
      obstacle_count: 0,
      min_distance_m: null,
      has_critical_hazard: false,
      has_warning_hazard: false,
      has_pedestrian: false,
      free_space_score: 1.0,
    },
    right_sector: {
      name: "RIGHT",
      obstacle_count: 0,
      min_distance_m: null,
      has_critical_hazard: false,
      has_warning_hazard: false,
      has_pedestrian: false,
      free_space_score: 1.0,
    },
    best_evasion_sector: "CENTER",
    nearest_overall_distance_m: null,
    is_path_clear: true,
  });

  // Fetch or listen to real-time AI decision events
  useEffect(() => {
    let isMounted = true;

    const pollMetrics = async () => {
      try {
        const res = await fetch("/api/ai/metrics", { cache: "no-store" });
        if (res.ok && isMounted) {
          const data = await res.json();
          if (data.latest_decision) {
            setDecision(data.latest_decision);
          }
          if (data.spatial_sectors) {
            setSectors(data.spatial_sectors);
          }
        }
      } catch {
        // Fallback to local sensor telemetry extrapolation if AI service is on standard port
      }
    };

    const interval = setInterval(pollMetrics, 300);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const getHazardStyles = (level: string) => {
    switch (level) {
      case "CRITICAL":
        return {
          badge: "bg-rose-500/20 text-rose-400 border-rose-500/50 animate-pulse",
          glow: "shadow-[0_0_20px_rgba(244,63,94,0.3)]",
          icon: ShieldAlert,
        };
      case "CAUTION":
        return {
          badge: "bg-amber-500/20 text-amber-400 border-amber-500/50",
          glow: "shadow-[0_0_20px_rgba(245,158,11,0.25)]",
          icon: AlertTriangle,
        };
      default:
        return {
          badge: "bg-emerald-500/20 text-emerald-400 border-emerald-500/50",
          glow: "shadow-[0_0_20px_rgba(16,185,129,0.25)]",
          icon: CheckCircle2,
        };
    }
  };

  const hazardStyle = getHazardStyles(decision.hazard_level);
  const HazardIcon = hazardStyle.icon;

  const steeringPercent = Math.round((decision.steering_bias + 1.0) * 50); // 0% = Full Left, 50% = Center, 100% = Full Right

  return (
    <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-4 font-sans">
      {/* ─── 1. Header & Live Mode Badge ─── */}
      <div className="flex items-center justify-between pb-3 border-b border-[var(--sys-border)]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-[var(--sys-text-primary)] font-mono uppercase tracking-wider">
              Autonomous Decision Engine
            </h3>
            <p className="text-[10px] text-[var(--sys-text-secondary)] font-mono">
              Real-time YOLOv8s & Spatial Path Planner
            </p>
          </div>
        </div>

        <span
          className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border flex items-center gap-1.5 ${
            isAutomatic
              ? "bg-purple-500/20 text-purple-400 border-purple-500/50"
              : "bg-slate-800/80 text-slate-400 border-slate-700"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isAutomatic ? "bg-purple-400 animate-pulse" : "bg-slate-500"
            }`}
          />
          {isAutomatic ? "AUTONOMOUS ENGAGED" : "AI ADVISORY ONLY"}
        </span>
      </div>

      {/* ─── 2. Current Directive Card ─── */}
      <div
        className={`p-4 rounded-2xl bg-[var(--sys-bg-primary)] border transition-all ${hazardStyle.badge} ${hazardStyle.glow}`}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <HazardIcon className="w-4 h-4" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider">
              {decision.action.replace(/_/g, " ")}
            </span>
          </div>
          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-black/40 border border-white/10">
            {decision.cmd} ({decision.target_pwm} PWM)
          </span>
        </div>
        <p className="text-xs font-mono text-[var(--sys-text-primary)] leading-relaxed">
          {decision.reason}
        </p>
      </div>

      {/* ─── 3. 3-Sector Spatial Radar Grid ─── */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-[10px] font-mono text-[var(--sys-text-secondary)]">
          <span>SPATIAL RADAR SECTORS</span>
          <span>BEST PATH: {sectors.best_evasion_sector}</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {/* Left Sector */}
          <div
            className={`p-2.5 rounded-xl border flex flex-col gap-1.5 font-mono text-[10px] ${
              sectors.left_sector.has_critical_hazard
                ? "bg-rose-500/10 border-rose-500/40 text-rose-300"
                : sectors.left_sector.has_warning_hazard
                  ? "bg-amber-500/10 border-amber-500/40 text-amber-300"
                  : "bg-[var(--sys-bg-primary)] border-[var(--sys-border)] text-[var(--sys-text-primary)]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold">LEFT [0-213]</span>
              <ArrowLeft className="w-3 h-3 text-[var(--sys-text-secondary)]" />
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full transition-all duration-300"
                style={{ width: `${Math.round(sectors.left_sector.free_space_score * 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-[9px] text-[var(--sys-text-secondary)]">
              <span>{Math.round(sectors.left_sector.free_space_score * 100)}% CLEAR</span>
              <span>{sectors.left_sector.min_distance_m ? `${sectors.left_sector.min_distance_m}m` : "OPEN"}</span>
            </div>
          </div>

          {/* Center Sector */}
          <div
            className={`p-2.5 rounded-xl border flex flex-col gap-1.5 font-mono text-[10px] ${
              sectors.center_sector.has_critical_hazard
                ? "bg-rose-500/10 border-rose-500/40 text-rose-300"
                : sectors.center_sector.has_warning_hazard
                  ? "bg-amber-500/10 border-amber-500/40 text-amber-300"
                  : "bg-[var(--sys-bg-primary)] border-[var(--sys-border)] text-[var(--sys-text-primary)]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold">CENTER [214-426]</span>
              <ArrowUp className="w-3 h-3 text-cyan-400" />
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="h-full bg-cyan-400 rounded-full transition-all duration-300"
                style={{ width: `${Math.round(sectors.center_sector.free_space_score * 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-[9px] text-[var(--sys-text-secondary)]">
              <span>{Math.round(sectors.center_sector.free_space_score * 100)}% CLEAR</span>
              <span>{sectors.center_sector.min_distance_m ? `${sectors.center_sector.min_distance_m}m` : "OPEN"}</span>
            </div>
          </div>

          {/* Right Sector */}
          <div
            className={`p-2.5 rounded-xl border flex flex-col gap-1.5 font-mono text-[10px] ${
              sectors.right_sector.has_critical_hazard
                ? "bg-rose-500/10 border-rose-500/40 text-rose-300"
                : sectors.right_sector.has_warning_hazard
                  ? "bg-amber-500/10 border-amber-500/40 text-amber-300"
                  : "bg-[var(--sys-bg-primary)] border-[var(--sys-border)] text-[var(--sys-text-primary)]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold">RIGHT [427-640]</span>
              <ArrowRight className="w-3 h-3 text-[var(--sys-text-secondary)]" />
            </div>
            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full transition-all duration-300"
                style={{ width: `${Math.round(sectors.right_sector.free_space_score * 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-[9px] text-[var(--sys-text-secondary)]">
              <span>{Math.round(sectors.right_sector.free_space_score * 100)}% CLEAR</span>
              <span>{sectors.right_sector.min_distance_m ? `${sectors.right_sector.min_distance_m}m` : "OPEN"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ─── 4. Steering Bias Curvature Gauge ─── */}
      <div className="p-3 rounded-2xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] flex flex-col gap-2 font-mono text-xs">
        <div className="flex items-center justify-between text-[10px] text-[var(--sys-text-secondary)]">
          <span>STEERING BIAS VECTOR</span>
          <span className="font-bold text-[var(--sys-text-primary)]">
            {decision.steering_bias > 0
              ? `+${decision.steering_bias.toFixed(2)} (RIGHT)`
              : decision.steering_bias < 0
                ? `${decision.steering_bias.toFixed(2)} (LEFT)`
                : "0.00 (CENTER STRAIGHT)"}
          </span>
        </div>

        <div className="relative w-full h-3 bg-slate-800 rounded-full overflow-hidden flex items-center">
          {/* Center alignment notch */}
          <div className="absolute left-1/2 -translate-x-1/2 w-0.5 h-full bg-slate-500 z-10" />

          {/* Steering pointer indicator */}
          <div
            className="absolute h-full w-4 bg-cyan-400 rounded-full shadow-[0_0_10px_rgba(56,189,248,0.8)] -translate-x-1/2 transition-all duration-200"
            style={{ left: `${steeringPercent}%` }}
          />
        </div>

        <div className="flex justify-between text-[9px] text-[var(--sys-text-secondary)]">
          <span>◀ FULL LEFT (-1.0)</span>
          <span>STRAIGHT (0.0)</span>
          <span>FULL RIGHT (+1.0) ▶</span>
        </div>
      </div>

      {/* ─── 5. Model & Confidence Footer ─── */}
      <div className="grid grid-cols-2 gap-2 text-xs font-mono">
        <div className="p-2.5 rounded-xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] flex flex-col">
          <span className="text-[10px] text-[var(--sys-text-secondary)]">DECISION CONFIDENCE</span>
          <strong className="text-purple-400 font-bold">{Math.round(decision.confidence * 100)}%</strong>
        </div>

        <div className="p-2.5 rounded-xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] flex flex-col">
          <span className="text-[10px] text-[var(--sys-text-secondary)]">THROTTLE LEVEL</span>
          <strong className="text-cyan-400 font-bold">{decision.target_pwm} / 255 PWM</strong>
        </div>
      </div>
    </div>
  );
}
