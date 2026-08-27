'use client';

import React from 'react';
import { useControlStore } from '@/store/controlStore';
import { useSystemStore } from '@/store/systemStore';
import {
  Bot,
  Sparkles,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Radar,
  Lock,
  Layers,
  Cpu,
  Gauge,
  Octagon,
  Eye,
  Activity,
  CheckCircle2,
} from 'lucide-react';

export function AIAutopilotHUD() {
  const { aiAutopilotState, emergencyStop, lastCommand } = useControlStore();
  const { telemetry } = useSystemStore();

  const ultrasonicCm = telemetry?.ultrasonic.distanceCm ?? 999;
  const isAutoBrakeActive = ultrasonicCm < 20;

  return (
    <div className="flex flex-col gap-4">
      {/* ── Card 1: AI Autopilot Engagement & Mission Status ── */}
      <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-3.5">
        <div className="flex items-center justify-between pb-2.5 border-b border-[var(--sys-border)]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-400">
              <Bot className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-[var(--sys-text-primary)] font-mono uppercase tracking-wider">
                AI Autopilot Engine
              </h2>
              <p className="text-[11px] text-[var(--sys-text-secondary)]">
                YOLOv8 Perception & Multi-Sensor Guard
              </p>
            </div>
          </div>

          <span
            className={`px-2.5 py-1 rounded-full font-mono text-[10px] font-bold border uppercase tracking-wider flex items-center gap-1 ${
              aiAutopilotState.hazardLevel === 'CRITICAL' || isAutoBrakeActive
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-400 animate-pulse'
                : aiAutopilotState.hazardLevel === 'CAUTION'
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                  : 'bg-sky-500/15 border-sky-500/40 text-sky-400'
            }`}
          >
            {aiAutopilotState.hazardLevel === 'CRITICAL' || isAutoBrakeActive ? (
              <>
                <ShieldAlert className="w-3 h-3 text-rose-400" /> E-BRAKE ENGAGED
              </>
            ) : aiAutopilotState.hazardLevel === 'CAUTION' ? (
              <>
                <Activity className="w-3 h-3 text-amber-400" /> AVOIDING OBSTACLE
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3 h-3 text-sky-400" /> AUTOPILOT ENGAGED
              </>
            )}
          </span>
        </div>

        {/* Manual Lockout Banner */}
        <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-2.5 text-xs text-amber-300 font-mono">
          <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong>MANUAL BLUETOOTH LOCKED:</strong> AI holds exclusive drive authority. Manual input commands will be rejected to prevent conflict.
          </div>
        </div>

        {/* Live Autonomous Decision Display */}
        <div className="p-3.5 rounded-2xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] flex flex-col gap-1.5 font-mono">
          <div className="flex items-center justify-between text-[10px] text-[var(--sys-text-secondary)] uppercase tracking-wider">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-sky-400" />
              LATEST AI DECISION
            </span>
            <span className="text-[9px] text-[var(--sys-text-secondary)] font-bold">
              {aiAutopilotState.lastDecisionTimestamp || 'LIVE'}
            </span>
          </div>

          <p className="text-xs font-bold text-[var(--sys-text-primary)] leading-snug">
            {aiAutopilotState.latestDecision}
          </p>

          <div className="flex items-center justify-between pt-1 border-t border-[var(--sys-border)] text-[11px] text-[var(--sys-text-secondary)]">
            <span>ACTION:</span>
            <strong className="text-sky-400">{aiAutopilotState.currentAction}</strong>
          </div>
        </div>
      </div>

      {/* ── Card 2: AI Perception & Radar Horizon ── */}
      <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-4">
        <h3 className="text-xs font-bold text-[var(--sys-text-primary)] font-mono uppercase tracking-wider">
          Perception Horizon & Proximity Radar
        </h3>

        <div className="grid grid-cols-2 gap-2 font-mono text-xs">
          <div className="p-3 rounded-2xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] flex flex-col gap-1">
            <span className="text-[10px] text-[var(--sys-text-secondary)] uppercase">TARGET SPEED</span>
            <strong className="text-sky-400 text-sm">{aiAutopilotState.targetSpeedPwm} PWM (~70%)</strong>
          </div>

          <div className="p-3 rounded-2xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] flex flex-col gap-1">
            <span className="text-[10px] text-[var(--sys-text-secondary)] uppercase">SONAR CLEARANCE</span>
            <strong
              className={`text-sm ${
                ultrasonicCm < 20
                  ? 'text-rose-500 animate-pulse'
                  : ultrasonicCm < 50
                    ? 'text-amber-400'
                    : 'text-emerald-400'
              }`}
            >
              {ultrasonicCm < 900 ? `${ultrasonicCm} cm` : 'CLEAR (>200cm)'}
            </strong>
          </div>
        </div>

        {/* AI Model Architecture & Telemetry Specs */}
        <div className="flex flex-col gap-2 font-mono text-xs">
          <span className="text-[10px] font-bold text-[var(--sys-text-secondary)] uppercase tracking-wider">
            Active Vision Pipeline
          </span>

          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <div className="p-2 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex justify-between items-center">
              <span className="text-[var(--sys-text-secondary)]">Model:</span>
              <span className="font-bold text-sky-400">YOLOv8n Guard</span>
            </div>
            <div className="p-2 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex justify-between items-center">
              <span className="text-[var(--sys-text-secondary)]">Confidence:</span>
              <span className="font-bold text-emerald-400">{(aiAutopilotState.confidence * 100).toFixed(0)}%</span>
            </div>
            <div className="p-2 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex justify-between items-center">
              <span className="text-[var(--sys-text-secondary)]">Safe Horizon:</span>
              <span className="font-bold text-[var(--sys-text-primary)]">&gt; 0.50m</span>
            </div>
            <div className="p-2 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex justify-between items-center">
              <span className="text-[var(--sys-text-secondary)]">Auto-Brake:</span>
              <span className="font-bold text-rose-400">&lt; 0.20m</span>
            </div>
          </div>
        </div>

        {/* Emergency Stop Override */}
        <button
          type="button"
          onClick={() => emergencyStop('AUTOPILOT_MANUAL_OVERRIDE')}
          className="flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/50 text-rose-300 font-mono text-xs font-bold active:scale-95 transition-all cursor-pointer shadow-md"
        >
          <Octagon className="w-4 h-4 fill-current" />
          <span>HALT AUTOPILOT (EMERGENCY BRAKE)</span>
        </button>

        {/* Safety Safeguards */}
        <div className="p-3 rounded-2xl bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs font-mono flex items-center gap-2">
          <Shield className="w-4 h-4 shrink-0" />
          <span>Sub-50ms Perception E-Stop Dispatch Active</span>
        </div>
      </div>
    </div>
  );
}
