"use client";

import React, { useState, useEffect } from "react";
import { useSystemStore } from "@/store/systemStore";
import { useAlertStore } from "@/store/alertStore";
import { useControlStore } from "@/store/controlStore";
import { controlManagerClient } from "@/services/controlManager.client";
import { LiveVideoPlayer } from "@/components/video/LiveVideoPlayer";
import { StatusBanner } from "@/components/alerts/StatusBanner";
import { ControlModeSelector } from "@/components/control/ControlModeSelector";
import { BluetoothControllerHUD } from "@/components/control/BluetoothControllerHUD";
import { AIAutopilotHUD } from "@/components/control/AIAutopilotHUD";
import { AIDetectionControlBar } from "@/components/control/AIDetectionControlBar";
import {
  Lightbulb,
  Cpu,
  Gauge,
  Compass,
  Layers,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";

export default function AdminVehicleControlPage() {
  const { telemetry, connectionStatus } = useSystemStore();
  const { isAutoBrakeActive } = useAlertStore();
  const { mode } = useControlStore();

  const [lightState, setLightState] = useState(false);

  // Initialize control manager client background sync & autonomous loop
  useEffect(() => {
    controlManagerClient.init();
    return () => {
      controlManagerClient.destroy();
    };
  }, []);

  const toggleLight = async () => {
    const next = !lightState;
    setLightState(next);
    try {
      await fetch("/api/bot1/light", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activate: next }),
      });
    } catch (e) {
      console.error("Failed to dispatch light command:", e);
    }
  };

  const isRestricted = telemetry?.geofence.insideRestrictedZone ?? false;
  const speedKmh = telemetry?.gps.speedKmh ?? 0;
  const batterySoc = telemetry?.battery.percentEstimate ?? 0;
  const ultrasonicCm = telemetry?.ultrasonic.distanceCm ?? 0;
  const isOnline = connectionStatus === "connected";

  return (
    <div className="flex flex-col gap-4 max-w-[1700px] mx-auto w-full font-sans select-none pb-8">
      {/* ── 1. Safety Status Banner ── */}
      <StatusBanner
        mode={
          connectionStatus === "disconnected"
            ? "DISCONNECTED"
            : isAutoBrakeActive
              ? "EMERGENCY_BRAKE"
              : isRestricted
                ? "RESTRICTED_ZONE"
                : "NORMAL"
        }
        zoneName={telemetry?.geofence.nearestZoneName}
        distanceToZone={telemetry?.geofence.distanceToZoneM}
      />

      {/* ── 2. Authoritative Control Mode Selector Bar (Automatic vs. Manual) ── */}
      <ControlModeSelector />

      {/* ── 3. Authoritative AI Detection Lifecycle Bar (Detect / Pause / Resume / Stop) ── */}
      <AIDetectionControlBar />

      {/* ── 3. Primary Cockpit Workspace (Camera Viewport + Dynamic Mode Controller HUD) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left / Center: Live Camera Feed & Telemetry HUD (8 Cols on Desktop) */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          <div className="relative w-full h-[480px] sm:h-[560px] lg:h-[620px] rounded-3xl overflow-hidden border border-[var(--sys-border)] shadow-xl bg-[var(--sys-bg-primary)]">
            <LiveVideoPlayer streamUrl="/api/bot1/stream" />

            {/* Floating Top-Right Live Diagnostics HUD */}
            <div className="absolute top-14 right-4 z-20 flex flex-col gap-2 p-3.5 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-xs font-mono text-[var(--sys-text-primary)] shadow-2xl pointer-events-auto">
              <div className="flex items-center justify-between gap-4 pb-1 border-b border-[var(--sys-border)]">
                <span className="text-[10px] text-[var(--sys-text-secondary)] font-bold uppercase tracking-wider">
                  TELEMETRY
                </span>
                <span
                  className={`text-xs font-bold flex items-center gap-1.5 ${
                    isOnline ? "text-emerald-500" : "text-rose-500"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isOnline ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                    }`}
                  />
                  {isOnline ? "ONLINE" : "OFFLINE"}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[var(--sys-text-secondary)]">SPEED:</span>
                <strong className="text-[var(--sys-text-primary)]">
                  {speedKmh.toFixed(1)} km/h
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[var(--sys-text-secondary)]">BATTERY:</span>
                <strong className="text-emerald-500">{batterySoc}% SOC</strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[var(--sys-text-secondary)]">SONAR:</span>
                <strong
                  className={
                    ultrasonicCm < 20
                      ? "text-rose-500 animate-pulse"
                      : "text-[var(--sys-accent)]"
                  }
                >
                  {ultrasonicCm < 900 ? `${ultrasonicCm} cm` : "CLEAR"}
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[var(--sys-text-secondary)]">GEOFENCE:</span>
                <strong
                  className={
                    isRestricted
                      ? "text-amber-500 font-bold"
                      : "text-[var(--sys-text-secondary)]"
                  }
                >
                  {telemetry?.geofence.nearestZoneName || "OPEN FIELD"}
                </strong>
              </div>
            </div>

            {/* Floating Bottom-Right Auxiliary Control (Headlights Toggle) */}
            <div className="absolute bottom-4 right-4 z-20 flex items-center gap-3 p-2.5 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-2xl">
              <button
                type="button"
                onClick={toggleLight}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all cursor-pointer font-mono text-xs font-semibold ${
                  lightState
                    ? "bg-amber-400/20 border-amber-400 text-amber-500 shadow-[0_0_15px_rgba(251,191,36,0.4)]"
                    : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
                }`}
                title="Toggle Headlights via Wi-Fi"
              >
                <Lightbulb className="w-4 h-4" />
                <span>{lightState ? "HEADLIGHTS ON" : "HEADLIGHTS OFF"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Dynamic Controller HUD & Quick Links (4 Cols on Desktop) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Dynamic Controller HUD: Bluetooth Manual Mode vs. AI Autopilot Automatic Mode */}
          {mode === "AUTOMATIC" ? (
            <AIAutopilotHUD />
          ) : (
            <BluetoothControllerHUD
              lightState={lightState}
              onToggleLight={toggleLight}
            />
          )}

          {/* Diagnostic Cockpits Navigation Card */}
          <div className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-3">
            <h3 className="text-xs font-bold text-[var(--sys-text-primary)] font-mono uppercase tracking-wider">
              Diagnostic Cockpits
            </h3>
            <p className="text-xs text-[var(--sys-text-secondary)]">
              Real-time hardware status, sensor telemetry, and geofence tracking:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1 font-mono text-xs">
              <Link
                href="/admin/hardware"
                className="flex items-center justify-between p-3 rounded-xl bg-[var(--sys-bg-primary)] hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] transition-all group"
              >
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-[var(--sys-accent)]" />
                  <span>Hardware Node</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--sys-text-secondary)] group-hover:text-[var(--sys-accent)] transition-colors" />
              </Link>

              <Link
                href="/admin/telemetry"
                className="flex items-center justify-between p-3 rounded-xl bg-[var(--sys-bg-primary)] hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] transition-all group"
              >
                <div className="flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-[var(--sys-accent)]" />
                  <span>Telemetry HUD</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--sys-text-secondary)] group-hover:text-[var(--sys-accent)] transition-colors" />
              </Link>

              <Link
                href="/admin/geofence"
                className="flex items-center justify-between p-3 rounded-xl bg-[var(--sys-bg-primary)] hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] transition-all group"
              >
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-[var(--sys-accent)]" />
                  <span>Geofence GIS</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--sys-text-secondary)] group-hover:text-[var(--sys-accent)] transition-colors" />
              </Link>

              <Link
                href="/admin/vision"
                className="flex items-center justify-between p-3 rounded-xl bg-[var(--sys-bg-primary)] hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] transition-all group"
              >
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[var(--sys-accent)]" />
                  <span>AI Perception</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[var(--sys-text-secondary)] group-hover:text-[var(--sys-accent)] transition-colors" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
