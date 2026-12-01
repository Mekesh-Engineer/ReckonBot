"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useSystemStore } from "@/store/systemStore";
import { useAlertStore } from "@/store/alertStore";
import { useControlStore } from "@/store/controlStore";
import { controlManagerClient } from "@/services/controlManager.client";
import { LiveVideoPlayer } from "@/components/video/LiveVideoPlayer";
import { StatusBanner } from "@/components/alerts/StatusBanner";
import { ControlModeSelector } from "@/components/control/ControlModeSelector";
import { AIAutopilotHUD } from "@/components/control/AIAutopilotHUD";
import { AIDetectionControlBar } from "@/components/control/AIDetectionControlBar";
import {
  Lightbulb,
  Cpu,
  Gauge,
  Compass,
  Layers,
  ArrowUpRight,
  Wifi,
  WifiOff,
  Volume2,
  VolumeX,
  Zap,
  Activity,
  Shield,
  ShieldAlert,
  Sliders,
  Terminal,
  RotateCcw,
  RotateCw,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Square,
  Radio,
  Settings,
} from "lucide-react";
import Link from "next/link";
import type { ControlCommand } from "@/shared/types";

export default function AdminVehicleControlPage() {
  const { telemetry, connectionStatus } = useSystemStore();
  const { isAutoBrakeActive } = useAlertStore();
  const { mode, dispatchCommand, isEmergencyStopped, arbitrationError } = useControlStore();

  const [lightState, setLightState] = useState(false);
  const [activePwm, setActivePwm] = useState(220);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [lastDispatchedVerb, setLastDispatchedVerb] = useState<string>("STOP");
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [customEspIp, setCustomEspIp] = useState<string>("");
  const [showIpConfig, setShowIpConfig] = useState(false);
  const [commandLog, setCommandLog] = useState<Array<{ verb: string; time: string; ok: boolean }>>([]);

  const isRestricted = telemetry?.geofence.insideRestrictedZone ?? false;
  const isQuietZone = telemetry?.geofence.isHornBlocked ?? false;
  const speedKmh = telemetry?.gps.speedKmh ?? 0;
  const batterySoc = telemetry?.battery.percentEstimate ?? 0;
  const batteryVolts = telemetry?.battery.voltage ?? 12.2;
  const ultrasonicCm = telemetry?.ultrasonic.distanceCm ?? 0;
  const isOnline = connectionStatus === "connected";

  // Load custom ESP32 direct IP if saved in localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedIp = localStorage.getItem("reckonbot_esp32_ip");
      if (savedIp) setCustomEspIp(savedIp);
    }
  }, []);

  const saveCustomIp = (ip: string) => {
    setCustomEspIp(ip);
    if (typeof window !== "undefined") {
      localStorage.setItem("reckonbot_esp32_ip", ip.trim());
    }
  };

  // Initialize control manager client background sync & autonomous loop
  useEffect(() => {
    controlManagerClient.init();
    return () => {
      controlManagerClient.destroy();
    };
  }, []);

  // Dispatch Movement Command via Wi-Fi (Supports Direct ESP32 IP or Gateway Proxy)
  const sendWifiCommand = useCallback(
    async (cmd: ControlCommand, keyName: string, pwmOverride?: number) => {
      setActiveKey(keyName);
      setLastDispatchedVerb(cmd);
      const pwm = pwmOverride ?? activePwm;
      const startTime = performance.now();

      // If user provided a direct local ESP32 IP, attempt direct sub-50ms dispatch
      if (customEspIp && customEspIp.trim().length > 6) {
        try {
          const directUrl = `http://${customEspIp.trim()}/control?cmd=${cmd}&pwm=${pwm}`;
          fetch(directUrl, { method: "GET", mode: "no-cors", cache: "no-store" }).catch(() => {});
        } catch {
          // ignore direct fetch cors fallback
        }
      }

      // Authoritative gateway dispatch
      const success = await dispatchCommand(cmd, pwm, "WIFI");
      const elapsed = Math.round(performance.now() - startTime);
      setPingMs(elapsed);

      setCommandLog((prev) =>
        [
          {
            verb: `${cmd} (${pwm} PWM)`,
            time: new Date().toLocaleTimeString(),
            ok: success,
          },
          ...prev,
        ].slice(0, 10)
      );
    },
    [activePwm, customEspIp, dispatchCommand]
  );

  // Stop Command Handler
  const sendStopCommand = useCallback(
    async (keyName?: string) => {
      if (keyName && activeKey !== keyName) return;
      setActiveKey(null);
      setLastDispatchedVerb("STOP");

      if (customEspIp && customEspIp.trim().length > 6) {
        try {
          fetch(`http://${customEspIp.trim()}/control?cmd=STOP&pwm=0`, {
            method: "GET",
            mode: "no-cors",
            cache: "no-store",
          }).catch(() => {});
        } catch {}
      }

      await dispatchCommand("STOP", 0, "WIFI");
    },
    [activeKey, customEspIp, dispatchCommand]
  );

  // Global Keyboard Teleoperation Listener
  useEffect(() => {
    if (mode !== "MANUAL") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;

      const key = e.key.toLowerCase();
      switch (key) {
        case "w":
        case "arrowup":
          e.preventDefault();
          sendWifiCommand("FORWARD", "FWD");
          break;
        case "s":
        case "arrowdown":
          e.preventDefault();
          sendWifiCommand("BACKWARD", "REV");
          break;
        case "a":
        case "arrowleft":
          e.preventDefault();
          sendWifiCommand("LEFT", "LEFT");
          break;
        case "d":
        case "arrowright":
          e.preventDefault();
          sendWifiCommand("RIGHT", "RIGHT");
          break;
        case "q":
          e.preventDefault();
          sendWifiCommand("PIVOT_LEFT", "PIV_L");
          break;
        case "e":
          e.preventDefault();
          sendWifiCommand("PIVOT_RIGHT", "PIV_R");
          break;
        case " ":
          e.preventDefault();
          sendStopCommand();
          break;
        case "h":
          e.preventDefault();
          if (!isQuietZone) handleHorn();
          break;
        case "l":
          e.preventDefault();
          toggleLight();
          break;
        default:
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;

      const key = e.key.toLowerCase();
      if (["w", "s", "a", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
        sendStopCommand();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [mode, isQuietZone, sendWifiCommand, sendStopCommand]);

  // Headlights Toggle Handler
  const toggleLight = async () => {
    const next = !lightState;
    setLightState(next);
    try {
      if (customEspIp && customEspIp.trim().length > 6) {
        fetch(`http://${customEspIp.trim()}/light?state=${next ? 1 : 0}`, {
          method: "GET",
          mode: "no-cors",
        }).catch(() => {});
      }
      await fetch("/api/bot1/light", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activate: next }),
      });
    } catch (e) {
      console.error("Failed to dispatch light command:", e);
    }
  };

  // Horn Trigger Handler
  const handleHorn = async () => {
    try {
      if (customEspIp && customEspIp.trim().length > 6) {
        fetch(`http://${customEspIp.trim()}/horn`, { method: "GET", mode: "no-cors" }).catch(() => {});
      }
      await dispatchCommand("HORN_TRIGGER", undefined, "WIFI");
    } catch (e) {
      console.error("Failed to sound horn:", e);
    }
  };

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

      {/* ── 3. Authoritative AI Detection Lifecycle Bar ── */}
      <AIDetectionControlBar />

      {/* ── 4. Primary Cockpit Workspace (Camera Viewport + Wi-Fi Teleoperation HUD) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left / Center: Live Camera Feed & Telemetry HUD (8 Cols on Desktop) */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          <div className="relative w-full h-[480px] sm:h-[560px] lg:h-[620px] rounded-3xl overflow-hidden border border-[var(--sys-border)] shadow-xl bg-[var(--sys-bg-primary)]">
            <LiveVideoPlayer streamUrl="/api/bot1/stream" />

            {/* Floating Top-Right Live Diagnostics HUD */}
            <div className="absolute top-14 right-4 z-20 flex flex-col gap-2 p-3.5 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-xs font-mono text-[var(--sys-text-primary)] shadow-2xl pointer-events-auto">
              <div className="flex items-center justify-between gap-4 pb-1 border-b border-[var(--sys-border)]">
                <span className="text-[10px] text-[var(--sys-text-secondary)] font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <Wifi className="w-3.5 h-3.5 text-sky-400" />
                  WI-FI TELEMETRY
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
                  {isOnline ? "WI-FI LINKED" : "OFFLINE"}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[var(--sys-text-secondary)]">SPEED:</span>
                <strong className="text-[var(--sys-text-primary)]">{speedKmh.toFixed(1)} km/h</strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[var(--sys-text-secondary)]">BATTERY:</span>
                <strong className="text-emerald-500">
                  {batteryVolts.toFixed(1)}V ({batterySoc}%)
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[var(--sys-text-secondary)]">SONAR:</span>
                <strong
                  className={
                    ultrasonicCm < 20 ? "text-rose-500 animate-pulse" : "text-[var(--sys-accent)]"
                  }
                >
                  {ultrasonicCm < 900 ? `${ultrasonicCm} cm` : "CLEAR"}
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[var(--sys-text-secondary)]">LATENCY:</span>
                <strong className="text-sky-400">{pingMs !== null ? `${pingMs} ms` : "<50 ms"}</strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[var(--sys-text-secondary)]">GEOFENCE:</span>
                <strong
                  className={
                    isRestricted ? "text-amber-500 font-bold" : "text-[var(--sys-text-secondary)]"
                  }
                >
                  {telemetry?.geofence.nearestZoneName || "OPEN FIELD"}
                </strong>
              </div>
            </div>

            {/* Floating Bottom-Left Direct ESP32 IP Quick Badge */}
            <div className="absolute bottom-4 left-4 z-20 flex items-center gap-2 p-2 px-3 rounded-xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-xs font-mono text-[var(--sys-text-secondary)] shadow-xl">
              <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
              <span>
                BOT IP: <strong className="text-[var(--sys-text-primary)]">{customEspIp || "Auto-Gateway"}</strong>
              </span>
              <button
                type="button"
                onClick={() => setShowIpConfig(!showIpConfig)}
                className="ml-1 p-1 hover:text-[var(--sys-text-primary)] text-[var(--sys-accent)] cursor-pointer"
                title="Configure ESP32 Direct IP"
              >
                <Settings className="w-3 h-3" />
              </button>
            </div>

            {/* Floating Bottom-Right Auxiliary Control (Headlights Toggle) */}
            <div className="absolute bottom-4 right-4 z-20 flex items-center gap-3 p-2.5 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-2xl">
              <button
                type="button"
                onClick={toggleLight}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border transition-all cursor-pointer font-mono text-xs font-semibold ${
                  lightState
                    ? "bg-amber-400/20 border-amber-400 text-amber-500 shadow-[0_0_15px_rgba(251,191,36,0.4)]"
                    : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
                }`}
                title="Toggle Headlights via Wi-Fi"
              >
                <Lightbulb className="w-4 h-4" />
                <span>{lightState ? "LIGHTS ON" : "HEADLIGHTS"}</span>
              </button>
            </div>
          </div>

          {/* Optional Direct IP Configuration Bar */}
          {showIpConfig && (
            <div className="p-4 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-wrap items-center gap-3 text-xs font-mono">
              <span className="text-[var(--sys-text-secondary)]">Direct ESP32 IP:</span>
              <input
                type="text"
                placeholder="e.g. 10.105.234.166 or 192.168.1.150"
                value={customEspIp}
                onChange={(e) => saveCustomIp(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] focus:outline-none focus:border-[var(--sys-accent)] w-60"
              />
              <span className="text-[10px] text-[var(--sys-text-secondary)]">
                (Provides instant local sub-20ms direct Wi-Fi dispatch)
              </span>
            </div>
          )}
        </div>

        {/* Right Column: Dynamic Controller HUD & Teleoperation Pad (4 Cols on Desktop) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {mode === "AUTOMATIC" ? (
            <AIAutopilotHUD />
          ) : (
            /* ── Dedicated Wi-Fi Manual Controller HUD ── */
            <div className="flex flex-col gap-4 p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl">
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-[var(--sys-border)]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center">
                    <Wifi className="w-4 h-4 text-sky-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--sys-text-primary)] font-mono">
                      Wi-Fi Teleoperation
                    </h3>
                    <p className="text-[11px] text-[var(--sys-text-secondary)]">
                      Dual-Core Real-Time Drive Loop
                    </p>
                  </div>
                </div>
                <div className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-sky-500/10 text-sky-400 border border-sky-500/30">
                  {lastDispatchedVerb}
                </div>
              </div>

              {/* Arbitration / Warning Alerts */}
              {arbitrationError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-mono flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{arbitrationError}</span>
                </div>
              )}

              {/* 3x3 Virtual Touch / Click D-Pad Grid */}
              <div className="grid grid-cols-3 gap-2.5 w-full aspect-square max-w-[280px] mx-auto my-2">
                {/* Row 1 */}
                <button
                  type="button"
                  onClick={() => sendWifiCommand("FORWARD_LEFT", "FL")}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border font-mono text-xs font-bold transition-all cursor-pointer shadow-md ${
                    activeKey === "FL"
                      ? "bg-sky-500 text-slate-950 border-sky-400 scale-95 shadow-sky-500/50"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:border-sky-500/50"
                  }`}
                  title="Forward-Left (Q)"
                >
                  <RotateCcw className="w-5 h-5" />
                  <span className="text-[9px] text-[var(--sys-text-secondary)] mt-0.5">FL (Q)</span>
                </button>

                <button
                  type="button"
                  onClick={() => sendWifiCommand("FORWARD", "FWD")}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border font-mono text-xs font-bold transition-all cursor-pointer shadow-md ${
                    activeKey === "FWD"
                      ? "bg-sky-500 text-slate-950 border-sky-400 scale-95 shadow-sky-500/50"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:border-sky-500/50"
                  }`}
                  title="Move Forward (W / Up Arrow)"
                >
                  <ArrowUp className="w-6 h-6 text-sky-400" />
                  <span className="text-[9px] text-[var(--sys-text-secondary)] mt-0.5">FWD (W)</span>
                </button>

                <button
                  type="button"
                  onClick={() => sendWifiCommand("FORWARD_RIGHT", "FR")}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border font-mono text-xs font-bold transition-all cursor-pointer shadow-md ${
                    activeKey === "FR"
                      ? "bg-sky-500 text-slate-950 border-sky-400 scale-95 shadow-sky-500/50"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:border-sky-500/50"
                  }`}
                  title="Forward-Right (E)"
                >
                  <RotateCw className="w-5 h-5" />
                  <span className="text-[9px] text-[var(--sys-text-secondary)] mt-0.5">FR (E)</span>
                </button>

                {/* Row 2 */}
                <button
                  type="button"
                  onClick={() => sendWifiCommand("LEFT", "LEFT")}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border font-mono text-xs font-bold transition-all cursor-pointer shadow-md ${
                    activeKey === "LEFT"
                      ? "bg-sky-500 text-slate-950 border-sky-400 scale-95 shadow-sky-500/50"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:border-sky-500/50"
                  }`}
                  title="Turn Left (A / Left Arrow)"
                >
                  <ArrowLeft className="w-6 h-6 text-sky-400" />
                  <span className="text-[9px] text-[var(--sys-text-secondary)] mt-0.5">LEFT (A)</span>
                </button>

                <button
                  type="button"
                  onClick={() => sendStopCommand()}
                  className="flex flex-col items-center justify-center p-3 rounded-2xl bg-rose-500/20 border-2 border-rose-500 text-rose-500 hover:bg-rose-500 hover:text-white font-mono text-xs font-extrabold transition-all cursor-pointer shadow-lg shadow-rose-500/20 active:scale-90"
                  title="Emergency Stop (Spacebar)"
                >
                  <Square className="w-6 h-6 fill-current" />
                  <span className="text-[10px] mt-0.5 tracking-wider">STOP</span>
                </button>

                <button
                  type="button"
                  onClick={() => sendWifiCommand("RIGHT", "RIGHT")}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border font-mono text-xs font-bold transition-all cursor-pointer shadow-md ${
                    activeKey === "RIGHT"
                      ? "bg-sky-500 text-slate-950 border-sky-400 scale-95 shadow-sky-500/50"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:border-sky-500/50"
                  }`}
                  title="Turn Right (D / Right Arrow)"
                >
                  <ArrowRight className="w-6 h-6 text-sky-400" />
                  <span className="text-[9px] text-[var(--sys-text-secondary)] mt-0.5">RIGHT (D)</span>
                </button>

                {/* Row 3 */}
                <button
                  type="button"
                  onClick={() => sendWifiCommand("BACKWARD_LEFT", "BL")}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border font-mono text-xs font-bold transition-all cursor-pointer shadow-md ${
                    activeKey === "BL"
                      ? "bg-sky-500 text-slate-950 border-sky-400 scale-95 shadow-sky-500/50"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:border-sky-500/50"
                  }`}
                  title="Backward-Left"
                >
                  <RotateCcw className="w-5 h-5 text-[var(--sys-text-secondary)]" />
                  <span className="text-[9px] text-[var(--sys-text-secondary)] mt-0.5">BL</span>
                </button>

                <button
                  type="button"
                  onClick={() => sendWifiCommand("BACKWARD", "REV")}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border font-mono text-xs font-bold transition-all cursor-pointer shadow-md ${
                    activeKey === "REV"
                      ? "bg-sky-500 text-slate-950 border-sky-400 scale-95 shadow-sky-500/50"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:border-sky-500/50"
                  }`}
                  title="Move Backward (S / Down Arrow)"
                >
                  <ArrowDown className="w-6 h-6 text-sky-400" />
                  <span className="text-[9px] text-[var(--sys-text-secondary)] mt-0.5">REV (S)</span>
                </button>

                <button
                  type="button"
                  onClick={() => sendWifiCommand("BACKWARD_RIGHT", "BR")}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border font-mono text-xs font-bold transition-all cursor-pointer shadow-md ${
                    activeKey === "BR"
                      ? "bg-sky-500 text-slate-950 border-sky-400 scale-95 shadow-sky-500/50"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:border-sky-500/50"
                  }`}
                  title="Backward-Right"
                >
                  <RotateCw className="w-5 h-5 text-[var(--sys-text-secondary)]" />
                  <span className="text-[9px] text-[var(--sys-text-secondary)] mt-0.5">BR</span>
                </button>
              </div>

              {/* Speed Slider Card */}
              <div className="flex flex-col gap-2.5 p-3.5 rounded-2xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)]">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[var(--sys-text-secondary)] flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-sky-400" />
                    MOTOR SPEED PWM
                  </span>
                  <strong className="text-sky-400 font-bold">
                    {activePwm} PWM ({Math.round((activePwm / 255) * 100)}%)
                  </strong>
                </div>
                <input
                  type="range"
                  min={0}
                  max={255}
                  value={activePwm}
                  onChange={(e) => setActivePwm(Number(e.target.value))}
                  className="w-full accent-sky-400 cursor-pointer h-2 bg-slate-800 rounded-lg"
                />
                <div className="grid grid-cols-4 gap-1.5 text-[10px] font-mono font-bold">
                  {[80, 130, 200, 255].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setActivePwm(preset)}
                      className={`py-1 rounded-lg border transition-all cursor-pointer ${
                        activePwm === preset
                          ? "bg-sky-500/20 border-sky-400 text-sky-400 font-extrabold"
                          : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
                      }`}
                    >
                      {Math.round((preset / 255) * 100)}%
                    </button>
                  ))}
                </div>
              </div>

              {/* Horn & Auxiliary Bar */}
              <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                <button
                  type="button"
                  onClick={handleHorn}
                  disabled={isQuietZone}
                  className={`flex items-center justify-center gap-2 p-3 rounded-xl border transition-all cursor-pointer font-bold ${
                    isQuietZone
                      ? "bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed"
                      : "bg-[var(--sys-bg-primary)] border-[var(--sys-border)] text-sky-400 hover:bg-sky-500/10 hover:border-sky-400"
                  }`}
                  title={isQuietZone ? "Horn Suppressed inside Quiet Zone" : "Sound Acoustic Buzzer (H)"}
                >
                  {isQuietZone ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  <span>{isQuietZone ? "HORN MUTED" : "HORN (H)"}</span>
                </button>

                <button
                  type="button"
                  onClick={toggleLight}
                  className={`flex items-center justify-center gap-2 p-3 rounded-xl border transition-all cursor-pointer font-bold ${
                    lightState
                      ? "bg-amber-400/20 border-amber-400 text-amber-500"
                      : "bg-[var(--sys-bg-primary)] border-[var(--sys-border)] text-[var(--sys-text-primary)] hover:border-amber-400/50"
                  }`}
                  title="Toggle Headlights (L)"
                >
                  <Lightbulb className="w-4 h-4" />
                  <span>{lightState ? "LIGHTS ON" : "LIGHTS OFF"}</span>
                </button>
              </div>

              {/* Recent Command Stream Log */}
              <div className="flex flex-col gap-1.5 pt-2 border-t border-[var(--sys-border)] font-mono text-[11px]">
                <div className="flex items-center justify-between text-[10px] text-[var(--sys-text-secondary)] font-bold uppercase">
                  <span className="flex items-center gap-1">
                    <Terminal className="w-3 h-3 text-sky-400" />
                    Wi-Fi Command Feed
                  </span>
                  <span>{commandLog.length} Sent</span>
                </div>
                <div className="flex flex-col gap-1 max-h-20 overflow-y-auto pr-1">
                  {commandLog.length === 0 ? (
                    <span className="text-[10px] text-[var(--sys-text-secondary)] italic">
                      Ready for teleoperation commands...
                    </span>
                  ) : (
                    commandLog.map((log, idx) => (
                      <div key={idx} className="flex justify-between items-center text-[10px]">
                        <span className="text-sky-300 font-bold">{log.verb}</span>
                        <span className="text-[var(--sys-text-secondary)]">{log.time}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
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
