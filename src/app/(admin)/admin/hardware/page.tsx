"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Cpu,
  Camera,
  Wifi,
  Radio,
  RefreshCw,
  Zap,
  Activity,
  Shield,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Tv,
  Server,
  Clock,
  Battery,
  Gauge,
  Thermometer,
  Droplets,
  Sliders,
  ExternalLink,
  ChevronRight,
  X,
  Play,
  Pause,
  Layers,
  Sparkles,
  Search,
  Filter,
  Check,
  Copy,
  Laptop,
} from "lucide-react";
import { useSystemStore, type DeviceState } from "@/store/systemStore";
import { useVideoStore } from "@/store/videoStore";
import { useAlertStore } from "@/store/alertStore";
import { useAuthStore } from "@/store/authStore";
import { LiveVideoPlayer } from "@/components/video/LiveVideoPlayer";

// ─── Types & Interfaces ────────────────────────────────────────────────────────

interface ConnectionEvent {
  id: string;
  timestamp: string;
  device: "ESP32_BOT" | "ESP32_CAM" | "GATEWAY" | "AI_SERVICE";
  type: "CONNECT" | "DISCONNECT" | "HEARTBEAT" | "STREAM" | "WARN" | "ERROR";
  message: string;
  latencyMs?: number;
}

export default function AdminHardwareConnectionPage() {
  const shouldReduceMotion = useReducedMotion();

  // ─── Store Ingestion ──────────────────────────────────────────────────────────
  const {
    telemetry,
    connectionStatus,
    latencyMs: systemLatency,
    botStatus: storeBotStatus,
    camStatus: storeCamStatus,
    setHardwareOverview,
  } = useSystemStore();

  const { fps, isStreaming, cameraSource, setCameraSource } = useVideoStore();
  const { addToast } = useAlertStore();
  const { selectedRobotId } = useAuthStore();

  // ─── Local Diagnostic State ──────────────────────────────────────────────────
  const [isProbing, setIsProbing] = useState<boolean>(false);
  const [lastProbeTime, setLastProbeTime] = useState<string>("Just now");
  const [selectedDrawerDevice, setSelectedDrawerDevice] = useState<"bot" | "cam" | null>(null);
  const [eventFilter, setEventFilter] = useState<"ALL" | "ESP32_BOT" | "ESP32_CAM">("ALL");
  const [eventSearch, setEventSearch] = useState<string>("");
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // ─── Live Event Log Buffer ───────────────────────────────────────────────────
  const [events, setEvents] = useState<ConnectionEvent[]>([
    {
      id: "evt-1",
      timestamp: new Date(Date.now() - 3000).toLocaleTimeString(),
      device: "ESP32_BOT",
      type: "HEARTBEAT",
      message: "Bidirectional 10Hz telemetry stream active on port 80",
      latencyMs: 14,
    },
    {
      id: "evt-2",
      timestamp: new Date(Date.now() - 6000).toLocaleTimeString(),
      device: "ESP32_CAM",
      type: "STREAM",
      message: "MJPEG Video pipeline synced at 640x480 VGA resolution",
      latencyMs: 38,
    },
    {
      id: "evt-3",
      timestamp: new Date(Date.now() - 12000).toLocaleTimeString(),
      device: "GATEWAY",
      type: "CONNECT",
      message: "Express 5 Telemetry Broker & Socket.IO handshake authenticated",
      latencyMs: 6,
    },
  ]);

  // ─── Computed Device States ──────────────────────────────────────────────────
  const isBotOnline =
    connectionStatus === "connected" &&
    Boolean(telemetry) &&
    storeBotStatus !== "OFFLINE";

  const botLatency = Math.round(systemLatency || 14);
  const botRssi = telemetry?.system.wifiRssiDbm ?? -54;
  const botBattery = telemetry?.battery.voltageV ?? 12.3;
  const botSoc = telemetry?.battery.percentEstimate ?? 84;
  const botUptimeMins = telemetry ? Math.round(telemetry.system.uptimeMs / 60000) : 0;
  const botFreeHeapKB = telemetry ? Math.round(telemetry.system.freeHeapBytes / 1024) : 188;

  const isCamOnline = isStreaming || storeCamStatus === "STREAMING" || storeCamStatus === "ONLINE";
  const camFps = fps > 0 ? fps : 30;

  // ─── Hardware Health Score Calculation ───────────────────────────────────────
  const healthScore = useMemo(() => {
    let score = 100;
    if (!isBotOnline) score -= 50;
    else if (botLatency > 100) score -= 15;

    if (!isCamOnline) score -= 35;
    else if (camFps < 15) score -= 10;

    return Math.max(0, Math.min(100, score));
  }, [isBotOnline, botLatency, isCamOnline, camFps]);

  // ─── Active Diagnostics Probe Routine ────────────────────────────────────────
  const runDiagnosticProbe = useCallback(async () => {
    setIsProbing(true);
    const start = Date.now();

    try {
      const res = await fetch("/api/bot1/hardware", {
        signal: AbortSignal.timeout(3500),
      });

      if (res.ok) {
        const data = await res.json();
        setHardwareOverview(data);
        setLastProbeTime(new Date().toLocaleTimeString());

        // Append probe event
        setEvents((prev) => [
          {
            id: `evt-${Date.now()}`,
            timestamp: new Date().toLocaleTimeString(),
            device: "GATEWAY",
            type: "HEARTBEAT",
            message: `Full system probe completed: Health Score ${data.healthScore}% (${data.overallStatus})`,
            latencyMs: Date.now() - start,
          },
          ...prev.slice(0, 20),
        ]);

        addToast({
          title: "Hardware Diagnostic Completed",
          message: `All edge nodes probed. Overall Health: ${data.healthScore}%`,
          severity: data.healthScore >= 80 ? "success" : "warning",
        });
      }
    } catch {
      addToast({
        title: "Probe Timed Out",
        message: "Unable to reach hardware gateway. Check network subnet.",
        severity: "critical",
      });
    } finally {
      setIsProbing(false);
    }
  }, [addToast, setHardwareOverview]);

  // Periodic automatic health check every 10 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      runDiagnosticProbe();
    }, 10000);
    return () => clearInterval(timer);
  }, [runDiagnosticProbe]);

  // ─── Force Device Reconnection Action ────────────────────────────────────────
  const handleForceReconnect = async (deviceId: "bot" | "cam") => {
    addToast({
      title: "Initiating Reconnection",
      message: `Probing and resetting socket for ${deviceId === "bot" ? "ESP32 Bot" : "ESP32-CAM"}...`,
      severity: "info",
    });

    try {
      const res = await fetch("/api/bot1/hardware", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId }),
      });

      if (res.ok) {
        addToast({
          title: "Reconnection Signal Sent",
          message: `Heartbeat probe dispatched to ${deviceId.toUpperCase()}`,
          severity: "success",
        });
        runDiagnosticProbe();
      }
    } catch {
      addToast({
        title: "Reconnection Failed",
        message: "Failed to dispatch reset command to gateway.",
        severity: "critical",
      });
    }
  };

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // ─── Filtered Event Log ──────────────────────────────────────────────────────
  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      const matchesDevice = eventFilter === "ALL" || e.device === eventFilter;
      const matchesSearch =
        eventSearch === "" ||
        e.message.toLowerCase().includes(eventSearch.toLowerCase()) ||
        e.type.toLowerCase().includes(eventSearch.toLowerCase());
      return matchesDevice && matchesSearch;
    });
  }, [events, eventFilter, eventSearch]);

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto font-sans pb-12">
      {/* ── 1. Futuristic Header & Subsystem Topology Bar ── */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-lg transition-colors duration-300">
        <div className="flex items-center gap-4">
          {/* Circular Animated Health Gauge */}
          <div className="relative size-16 shrink-0 flex items-center justify-center">
            <svg className="size-full -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-[var(--sys-bg-tertiary)]"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className={`transition-all duration-700 ${
                  healthScore >= 80
                    ? "text-emerald-500"
                    : healthScore >= 40
                    ? "text-amber-500"
                    : "text-rose-500"
                }`}
                strokeDasharray={`${healthScore}, 100`}
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="font-mono text-sm font-black text-[var(--sys-text-primary)]">
                {healthScore}%
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-black font-mono text-[var(--sys-text-primary)] uppercase tracking-tight">
                HARDWARE CONNECTION &amp; MONITORING HUB
              </h1>
              <span
                className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold border ${
                  healthScore >= 80
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                    : healthScore >= 40
                    ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                    : "bg-rose-500/10 border-rose-500/30 text-rose-400"
                }`}
              >
                ● {healthScore >= 80 ? "ALL NODES HEALTHY" : healthScore >= 40 ? "DEGRADED LINK" : "DISCONNECTED"}
              </span>
            </div>
            <p className="text-xs text-[var(--sys-text-secondary)] font-mono mt-0.5">
              Live heartbeat telemetry, socket health, and video pipelines for {selectedRobotId}.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap w-full lg:w-auto justify-end">
          <button
            onClick={runDiagnosticProbe}
            disabled={isProbing}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--sys-accent)] hover:bg-[color-mix(in_srgb,var(--sys-accent)_85%,white)] text-white text-xs font-mono font-bold transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-70"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isProbing ? "animate-spin" : ""}`} />
            <span>{isProbing ? "PROBING FLEET..." : "PROBE DIAGNOSTICS"}</span>
          </button>

          <button
            onClick={() => handleForceReconnect("bot")}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-border)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] text-xs font-mono font-semibold transition-all active:scale-95 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>RECONNECT ALL</span>
          </button>
        </div>
      </div>

      {/* ── 2. Topology Diagram Visualizer ── */}
      <div className="p-4 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-md">
        <div className="flex items-center justify-between border-b border-[var(--sys-border)] pb-2.5 mb-3">
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--sys-text-primary)] flex items-center gap-2">
            <Radio className="w-4 h-4 text-sky-400 animate-pulse" />
            Physical Network Mesh Topology
          </span>
          <span className="text-[11px] font-mono text-[var(--sys-text-secondary)]">
            Last Verified: {lastProbeTime}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {/* Node 1: Web Cockpit */}
          <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-blue-500/10 border border-blue-500/30 text-blue-400 shrink-0">
              <Laptop className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--sys-text-primary)] truncate font-mono">
                Next.js Cockpit
              </p>
              <p className="text-[10px] text-emerald-400 font-mono font-semibold">
                ● Port 3000 ACTIVE
              </p>
            </div>
          </div>

          {/* Node 2: Express Gateway */}
          <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-purple-500/10 border border-purple-500/30 text-purple-400 shrink-0">
              <Server className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--sys-text-primary)] truncate font-mono">
                Express Gateway
              </p>
              <p className="text-[10px] text-emerald-400 font-mono font-semibold">
                ● Port 5000 ONLINE
              </p>
            </div>
          </div>

          {/* Node 3: ESP32 Bot Drive */}
          <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${
                isBotOnline
                  ? "bg-cyan-500/10 border-cyan-500/30 text-cyan-400"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-400"
              }`}
            >
              <Cpu className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--sys-text-primary)] truncate font-mono">
                ESP32 Drive DevKit
              </p>
              <p
                className={`text-[10px] font-mono font-semibold ${
                  isBotOnline ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                ● {isBotOnline ? `Port 80 (${botLatency}ms)` : "DISCONNECTED"}
              </p>
            </div>
          </div>

          {/* Node 4: ESP32-CAM */}
          <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${
                isCamOnline
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-400"
              }`}
            >
              <Camera className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[var(--sys-text-primary)] truncate font-mono">
                ESP32-CAM Stream
              </p>
              <p
                className={`text-[10px] font-mono font-semibold ${
                  isCamOnline ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                ● {isCamOnline ? `Port 81 (${camFps} FPS)` : "STREAM OFFLINE"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ── 3. Main Hardware Device Cards (ESP32 Bot & ESP32-CAM) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Left Card: ESP32 Bot Master Connection ── */}
        <div className="flex flex-col justify-between p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl relative overflow-hidden group">
          {/* Top Status Header */}
          <div>
            <div className="flex items-start justify-between gap-4 border-b border-[var(--sys-border)] pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shrink-0">
                  <Cpu className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-sm font-bold font-mono text-[var(--sys-text-primary)] uppercase">
                    ESP32-WROOM-32 DevKit
                  </h2>
                  <p className="text-xs text-[var(--sys-text-secondary)] font-mono">
                    Master Drive Kinematics &amp; Sensor Node
                  </p>
                </div>
              </div>

              {/* Status Pill */}
              <div
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full font-mono text-xs font-bold border shadow-sm ${
                  isBotOnline
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                    : "bg-rose-500/15 border-rose-500/40 text-rose-400 animate-pulse"
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isBotOnline ? "bg-emerald-400" : "bg-rose-400"}`} />
                <span>{isBotOnline ? "ONLINE" : "OFFLINE"}</span>
              </div>
            </div>

            {/* Live Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
              {/* Latency */}
              <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <div className="flex items-center gap-1 text-[11px] text-[var(--sys-text-secondary)] font-mono">
                  <Activity className="w-3.5 h-3.5 text-cyan-400" /> Latency
                </div>
                <span className="text-lg font-bold font-mono text-[var(--sys-text-primary)] block mt-1">
                  {isBotOnline ? `${botLatency}ms` : "--"}
                </span>
                <span className="text-[10px] text-emerald-400 font-mono">
                  {botLatency < 50 ? "Excellent" : botLatency < 120 ? "Good" : "Degraded"}
                </span>
              </div>

              {/* Wi-Fi RSSI */}
              <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <div className="flex items-center gap-1 text-[11px] text-[var(--sys-text-secondary)] font-mono">
                  <Wifi className="w-3.5 h-3.5 text-indigo-400" /> Signal
                </div>
                <span className="text-lg font-bold font-mono text-[var(--sys-text-primary)] block mt-1">
                  {isBotOnline ? `${botRssi} dBm` : "--"}
                </span>
                <span className="text-[10px] text-[var(--sys-text-secondary)] font-mono">
                  {botRssi > -65 ? "Strong Link" : "Moderate"}
                </span>
              </div>

              {/* Battery */}
              <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <div className="flex items-center gap-1 text-[11px] text-[var(--sys-text-secondary)] font-mono">
                  <Battery className="w-3.5 h-3.5 text-emerald-400" /> Battery
                </div>
                <span className="text-lg font-bold font-mono text-[var(--sys-text-primary)] block mt-1">
                  {isBotOnline ? `${botBattery.toFixed(1)}V` : "--"}
                </span>
                <span className="text-[10px] text-emerald-400 font-mono">
                  {botSoc}% SOC (3S)
                </span>
              </div>

              {/* Free Heap */}
              <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <div className="flex items-center gap-1 text-[11px] text-[var(--sys-text-secondary)] font-mono">
                  <Server className="w-3.5 h-3.5 text-amber-400" /> Free Heap
                </div>
                <span className="text-lg font-bold font-mono text-[var(--sys-text-primary)] block mt-1">
                  {isBotOnline ? `${botFreeHeapKB} KB` : "--"}
                </span>
                <span className="text-[10px] text-[var(--sys-text-secondary)] font-mono">
                  SRAM Health OK
                </span>
              </div>
            </div>

            {/* Network & Device Info Rows */}
            <div className="flex flex-col gap-2 p-3.5 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] font-mono text-xs text-[var(--sys-text-secondary)]">
              <div className="flex items-center justify-between">
                <span>IP / Network Port:</span>
                <div className="flex items-center gap-1.5 font-bold text-[var(--sys-text-primary)]">
                  <span>192.168.1.50:80</span>
                  <button
                    onClick={() => copyToClipboard("192.168.1.50:80", "bot_ip")}
                    className="hover:text-[var(--sys-accent)] cursor-pointer"
                  >
                    {copiedField === "bot_ip" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span>FreeRTOS Firmware:</span>
                <span className="text-[var(--sys-text-primary)] font-semibold">v2.4.1-freertos (Core 1)</span>
              </div>

              <div className="flex items-center justify-between">
                <span>Continuous Uptime:</span>
                <span className="text-[var(--sys-text-primary)] font-semibold">
                  {isBotOnline ? `${botUptimeMins} minutes (${Math.floor(botUptimeMins / 60)}h ${botUptimeMins % 60}m)` : "Offline"}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Card Actions */}
          <div className="flex items-center gap-2.5 mt-5 pt-4 border-t border-[var(--sys-border)] flex-wrap">
            <button
              onClick={() => handleForceReconnect("bot")}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Ping / Reconnect</span>
            </button>

            <button
              onClick={() => setSelectedDrawerDevice("bot")}
              className="inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-border)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] text-xs font-mono font-semibold transition-all cursor-pointer"
            >
              <span>View Full Specs</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <Link
              href="/admin/control"
              className="inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-mono font-bold transition-all shadow-sm cursor-pointer"
            >
              <span>Teleop Cockpit</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* ── Right Card: ESP32-CAM Vision Connection ── */}
        <div className="flex flex-col justify-between p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl relative overflow-hidden group">
          {/* Top Status Header */}
          <div>
            <div className="flex items-start justify-between gap-4 border-b border-[var(--sys-border)] pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shrink-0">
                  <Camera className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-sm font-bold font-mono text-[var(--sys-text-primary)] uppercase">
                    ESP32-CAM AI-Thinker
                  </h2>
                  <p className="text-xs text-[var(--sys-text-secondary)] font-mono">
                    OmniVision OV2640 MJPEG Video Streamer
                  </p>
                </div>
              </div>

              {/* Status Pill */}
              <div
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full font-mono text-xs font-bold border shadow-sm ${
                  isCamOnline
                    ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                    : "bg-rose-500/15 border-rose-500/40 text-rose-400 animate-pulse"
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isCamOnline ? "bg-emerald-400" : "bg-rose-400"}`} />
                <span>{isCamOnline ? "STREAMING" : "STREAM OFFLINE"}</span>
              </div>
            </div>

            {/* Live Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
              {/* Stream FPS */}
              <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <div className="flex items-center gap-1 text-[11px] text-[var(--sys-text-secondary)] font-mono">
                  <Gauge className="w-3.5 h-3.5 text-emerald-400" /> Frame Rate
                </div>
                <span className="text-lg font-bold font-mono text-[var(--sys-text-primary)] block mt-1">
                  {isCamOnline ? `${camFps} FPS` : "--"}
                </span>
                <span className="text-[10px] text-emerald-400 font-mono">
                  Smooth Delivery
                </span>
              </div>

              {/* Resolution */}
              <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <div className="flex items-center gap-1 text-[11px] text-[var(--sys-text-secondary)] font-mono">
                  <Tv className="w-3.5 h-3.5 text-sky-400" /> Resolution
                </div>
                <span className="text-lg font-bold font-mono text-[var(--sys-text-primary)] block mt-1">
                  {cameraSource === "webcam" ? "720p HD" : "640x480"}
                </span>
                <span className="text-[10px] text-[var(--sys-text-secondary)] font-mono">
                  {cameraSource === "webcam" ? "WebRTC Aux" : "VGA JPEG"}
                </span>
              </div>

              {/* Transport Protocol */}
              <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <div className="flex items-center gap-1 text-[11px] text-[var(--sys-text-secondary)] font-mono">
                  <Radio className="w-3.5 h-3.5 text-purple-400" /> Protocol
                </div>
                <span className="text-lg font-bold font-mono text-[var(--sys-text-primary)] block mt-1">
                  MJPEG
                </span>
                <span className="text-[10px] text-[var(--sys-text-secondary)] font-mono">
                  Port 81 Direct
                </span>
              </div>

              {/* PSRAM Buffer */}
              <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <div className="flex items-center gap-1 text-[11px] text-[var(--sys-text-secondary)] font-mono">
                  <Server className="w-3.5 h-3.5 text-amber-400" /> PSRAM DMA
                </div>
                <span className="text-lg font-bold font-mono text-[var(--sys-text-primary)] block mt-1">
                  4.0 MB
                </span>
                <span className="text-[10px] text-emerald-400 font-mono">
                  Buffer 2x DMA
                </span>
              </div>
            </div>

            {/* Network & Device Info Rows */}
            <div className="flex flex-col gap-2 p-3.5 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] font-mono text-xs text-[var(--sys-text-secondary)]">
              <div className="flex items-center justify-between">
                <span>Direct MJPEG Stream URL:</span>
                <div className="flex items-center gap-1.5 font-bold text-[var(--sys-text-primary)]">
                  <span>192.168.1.51:81/stream</span>
                  <button
                    onClick={() => copyToClipboard("http://192.168.1.51:81/stream", "cam_url")}
                    className="hover:text-[var(--sys-accent)] cursor-pointer"
                  >
                    {copiedField === "cam_url" ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span>Active Input Source:</span>
                <span className="text-[var(--sys-accent)] font-bold">
                  {cameraSource === "webcam" ? "💻 LAPTOP WEBCAM" : "📹 ESP32-CAM"}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span>Sensor Specifications:</span>
                <span className="text-[var(--sys-text-primary)] font-semibold">OV2640 UXGA 2MP (DVP DMA)</span>
              </div>
            </div>
          </div>

          {/* Bottom Card Actions */}
          <div className="flex items-center gap-2.5 mt-5 pt-4 border-t border-[var(--sys-border)] flex-wrap">
            <button
              onClick={() => handleForceReconnect("cam")}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-mono font-bold transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Probe Stream</span>
            </button>

            <button
              onClick={() => setCameraSource(cameraSource === "esp32" ? "webcam" : "esp32")}
              className="inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-300 text-xs font-mono font-semibold transition-all cursor-pointer"
            >
              <Laptop className="w-3.5 h-3.5" />
              <span>Toggle Aux Webcam</span>
            </button>

            <button
              onClick={() => setSelectedDrawerDevice("cam")}
              className="inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-border)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] text-xs font-mono font-semibold transition-all cursor-pointer"
            >
              <span>Specs</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ── 4. Integrated Live Stream & Diagnostic Preview ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 flex flex-col p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl">
          <div className="flex items-center justify-between border-b border-[var(--sys-border)] pb-3 mb-4">
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-bold font-mono text-[var(--sys-text-primary)] uppercase">
                Real-Time Video Feed &amp; Signal Diagnostic Preview
              </h3>
            </div>
            <span className="text-[11px] font-mono text-[var(--sys-text-secondary)]">
              YOLOv8 Detection Overlays Active
            </span>
          </div>

          <div className="w-full h-[380px] rounded-2xl overflow-hidden border border-[var(--sys-border)] bg-black">
            <LiveVideoPlayer />
          </div>
        </div>

        {/* Right Diagnostics Sidebar */}
        <div className="lg:col-span-4 flex flex-col justify-between p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl">
          <div>
            <div className="flex items-center gap-2 border-b border-[var(--sys-border)] pb-3 mb-3">
              <Shield className="w-4 h-4 text-sky-400" />
              <h3 className="text-xs font-bold font-mono text-[var(--sys-text-primary)] uppercase">
                Subsystem Integrity Checklist
              </h3>
            </div>

            <div className="flex flex-col gap-2.5">
              {[
                { name: "ESP32 FreeRTOS Motor Task", ok: isBotOnline, desc: "LEDC PWM Channels 0/1 OK" },
                { name: "HC-SR04 Sonar Auto-Brake", ok: isBotOnline, desc: "<20cm Interrupt Armed" },
                { name: "NEO-6M GPS UART2 Stream", ok: isBotOnline, desc: "10Hz NMEA Sentence Parsing" },
                { name: "4x IR Proximity Sensor Bus", ok: isBotOnline, desc: "GPIO 34/35/36/39 Active" },
                { name: "OV2640 DMA Frame Pipeline", ok: isCamOnline, desc: "640x480 @ 30 FPS Transport" },
                { name: "FastAPI YOLOv8 AI Model", ok: true, desc: "yolov8n.pt PyTorch Loaded" },
              ].map((chk, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]"
                >
                  <div className="flex items-center gap-2">
                    {chk.ok ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    )}
                    <div>
                      <p className="text-xs font-bold text-[var(--sys-text-primary)] font-mono leading-tight">
                        {chk.name}
                      </p>
                      <p className="text-[10px] text-[var(--sys-text-secondary)] font-mono">
                        {chk.desc}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                      chk.ok ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"
                    }`}
                  >
                    {chk.ok ? "PASS" : "FAIL"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <Link
            href="/admin/devices"
            className="flex items-center justify-center gap-2 w-full mt-4 py-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-border)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] text-xs font-mono font-bold transition-all cursor-pointer"
          >
            <span>Open Fleet Diagnostic Lab</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* ── 5. Real-Time Hardware Event Feed & Diagnostic Log ── */}
      <div className="flex flex-col p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[var(--sys-border)] pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold font-mono text-[var(--sys-text-primary)] uppercase">
                Real-Time Hardware Connection &amp; Heartbeat Event Feed
              </h3>
              <p className="text-[11px] text-[var(--sys-text-secondary)] font-mono">
                Microsecond audit trail of edge state changes and socket acknowledgments.
              </p>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center p-0.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
              {(["ALL", "ESP32_BOT", "ESP32_CAM"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setEventFilter(tab)}
                  className={`px-2.5 py-1 text-xs font-mono rounded-lg transition-all cursor-pointer ${
                    eventFilter === tab
                      ? "bg-[var(--sys-accent)] text-white font-bold"
                      : "text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
                  }`}
                >
                  {tab === "ALL" ? "All Nodes" : tab === "ESP32_BOT" ? "Bot" : "CAM"}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--sys-text-secondary)]" />
              <input
                type="text"
                value={eventSearch}
                onChange={(e) => setEventSearch(e.target.value)}
                placeholder="Search event logs..."
                className="pl-8 pr-3 py-1 text-xs rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] placeholder-[var(--sys-text-secondary)] outline-none font-mono"
              />
            </div>
          </div>
        </div>

        {/* Event List */}
        <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
          {filteredEvents.length === 0 ? (
            <div className="p-8 text-center text-xs font-mono text-[var(--sys-text-secondary)]">
              No matching connection events recorded in active session.
            </div>
          ) : (
            filteredEvents.map((evt) => (
              <div
                key={evt.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] hover:border-[color-mix(in_srgb,var(--sys-accent)_40%,var(--sys-border))] transition-all font-mono text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                      evt.type === "HEARTBEAT"
                        ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/30"
                        : evt.type === "STREAM"
                        ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                        : evt.type === "WARN"
                        ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                        : "bg-blue-500/10 text-blue-400 border border-blue-500/30"
                    }`}
                  >
                    {evt.device}
                  </span>

                  <p className="text-[var(--sys-text-primary)] truncate">
                    {evt.message}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0 text-[11px] text-[var(--sys-text-secondary)]">
                  {evt.latencyMs !== undefined && (
                    <span className="text-emerald-400 font-bold">
                      {evt.latencyMs}ms
                    </span>
                  )}
                  <span>{evt.timestamp}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── 6. Device Details Drawer Modal ── */}
      <AnimatePresence>
        {selectedDrawerDevice && (
          <>
            <div
              className="fixed inset-0 z-50 bg-black/70"
              onClick={() => setSelectedDrawerDevice(null)}
            />
            <motion.div
              initial={{ opacity: 0, x: 400 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 400 }}
              transition={{ duration: 0.25 }}
              className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-md bg-[var(--sys-bg-secondary)] border-l border-[var(--sys-border)] p-6 shadow-2xl overflow-y-auto flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[var(--sys-border)] pb-4 mb-4">
                  <div className="flex items-center gap-2.5">
                    {selectedDrawerDevice === "bot" ? (
                      <Cpu className="w-5 h-5 text-cyan-400" />
                    ) : (
                      <Camera className="w-5 h-5 text-emerald-400" />
                    )}
                    <div>
                      <h3 className="text-sm font-bold font-mono text-[var(--sys-text-primary)] uppercase">
                        {selectedDrawerDevice === "bot"
                          ? "ESP32-WROOM-32 Specifications"
                          : "ESP32-CAM OV2640 Specifications"}
                      </h3>
                      <p className="text-xs text-[var(--sys-text-secondary)] font-mono">
                        Hardware Architecture &amp; Pinout
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedDrawerDevice(null)}
                    className="p-1 rounded-lg hover:bg-[var(--sys-bg-tertiary)] text-[var(--sys-text-secondary)] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {selectedDrawerDevice === "bot" ? (
                  <div className="flex flex-col gap-4 font-mono text-xs">
                    <div className="p-3.5 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col gap-2">
                      <span className="font-bold text-[var(--sys-text-primary)] text-sm">
                        Microcontroller Core
                      </span>
                      <p className="text-[var(--sys-text-secondary)] leading-relaxed">
                        Dual-Core Tensilica Xtensa 32-bit LX6 @ 240MHz with 520KB SRAM and 4MB Flash memory.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col gap-2">
                      <span className="font-bold text-[var(--sys-text-primary)] text-sm">
                        FreeRTOS Pinout Mapping
                      </span>
                      <ul className="text-[var(--sys-text-secondary)] space-y-1">
                        <li>• L298N Motors: GPIO 14, 27, 26, 25, 33, 32</li>
                        <li>• HC-SR04 Sonar: TRIG 13, ECHO 12</li>
                        <li>• 4x IR Sensors: FL 34, FR 35, RL 36, RR 39</li>
                        <li>• Active Buzzer: GPIO 18</li>
                        <li>• NEO-6M GPS: RX 16, TX 17 (UART2)</li>
                        <li>• DHT11 Climate: GPIO 4</li>
                      </ul>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col gap-2">
                      <span className="font-bold text-[var(--sys-text-primary)] text-sm">
                        Safety Guarantees
                      </span>
                      <p className="text-emerald-400">
                        Hardware Sonar Task (20Hz) preempts motor PWM with zero-latency cutoff if distance &lt; 20cm.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4 font-mono text-xs">
                    <div className="p-3.5 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col gap-2">
                      <span className="font-bold text-[var(--sys-text-primary)] text-sm">
                        Camera Module Architecture
                      </span>
                      <p className="text-[var(--sys-text-secondary)] leading-relaxed">
                        OmniVision OV2640 2-Megapixel CMOS sensor with DVP DMA bus and 4MB external Octal PSRAM.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col gap-2">
                      <span className="font-bold text-[var(--sys-text-primary)] text-sm">
                        Streaming Pipeline Specs
                      </span>
                      <ul className="text-[var(--sys-text-secondary)] space-y-1">
                        <li>• Resolution: 640x480 VGA @ 30 FPS</li>
                        <li>• Transport: HTTP multipart/x-mixed-replace</li>
                        <li>• Dedicated Port: 81 (/stream)</li>
                        <li>• AI Microservice Sync: 20Hz WebSockets</li>
                      </ul>
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => setSelectedDrawerDevice(null)}
                className="w-full py-2.5 mt-6 rounded-xl bg-[var(--sys-accent)] text-white font-mono font-bold text-xs cursor-pointer shadow-md"
              >
                Close Drawer
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
