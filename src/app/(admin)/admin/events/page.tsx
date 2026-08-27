"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import {
  History,
  Terminal,
  Radio,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Zap,
  Search,
  Filter,
  AlertTriangle,
  AlertOctagon,
  Play,
  Pause,
  RefreshCw,
  Clock,
  MapPin,
  Activity,
  Cpu,
  Eye,
  CheckCircle2,
  Copy,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  X,
  Sliders,
  Download,
  ArrowDown,
  Info,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import { useSystemStore } from "@/store/systemStore";
import { useAlertStore } from "@/store/alertStore";
import { useAuthStore } from "@/store/authStore";

// ─── Event Category Taxonomy & Configuration ──────────────────────────────────

export type EventCategory =
  | "ALL"
  | "COMMAND"
  | "GEOFENCE"
  | "SAFETY"
  | "NETWORK"
  | "AI_VISION"
  | "SYSTEM";
export type EventSeverity = "normal" | "warning" | "critical";

export interface AuditEventTelemetryContext {
  lat?: number;
  lon?: number;
  speedKmh?: number;
  obstacleDistanceCm?: number;
  leftPWM?: number;
  rightPWM?: number;
  direction?: string;
  satellites?: number;
  wifiRssiDbm?: number;
  zoneName?: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  isoTimestamp: string;
  category:
    | "COMMAND"
    | "GEOFENCE"
    | "SAFETY"
    | "NETWORK"
    | "AI_VISION"
    | "SYSTEM";
  actor: string;
  action: string;
  severity: EventSeverity;
  telemetryContext?: AuditEventTelemetryContext;
}

const CATEGORY_CONFIG: Record<
  string,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    color: string;
    bg: string;
    border: string;
  }
> = {
  COMMAND: {
    label: "Motor & Drive Command",
    icon: Terminal,
    color: "var(--sys-cyan)",
    bg: "color-mix(in srgb, var(--sys-cyan) 12%, transparent)",
    border: "color-mix(in srgb, var(--sys-cyan) 30%, transparent)",
  },
  GEOFENCE: {
    label: "Geofence Enforcement",
    icon: MapPin,
    color: "var(--sys-amber)",
    bg: "color-mix(in srgb, var(--sys-amber) 12%, transparent)",
    border: "color-mix(in srgb, var(--sys-amber) 30%, transparent)",
  },
  SAFETY: {
    label: "Safety Auto-Brake",
    icon: ShieldAlert,
    color: "var(--sys-error)",
    bg: "color-mix(in srgb, var(--sys-error) 15%, transparent)",
    border: "color-mix(in srgb, var(--sys-error) 40%, transparent)",
  },
  NETWORK: {
    label: "Telemetry Heartbeat",
    icon: Radio,
    color: "var(--sys-success)",
    bg: "color-mix(in srgb, var(--sys-success) 10%, transparent)",
    border: "color-mix(in srgb, var(--sys-success) 25%, transparent)",
  },
  AI_VISION: {
    label: "AI Perception & Depth",
    icon: Eye,
    color: "var(--sys-info)",
    bg: "color-mix(in srgb, var(--sys-info) 12%, transparent)",
    border: "color-mix(in srgb, var(--sys-info) 30%, transparent)",
  },
  SYSTEM: {
    label: "System Hardware State",
    icon: Cpu,
    color: "var(--sys-purple)",
    bg: "color-mix(in srgb, var(--sys-purple) 12%, transparent)",
    border: "color-mix(in srgb, var(--sys-purple) 30%, transparent)",
  },
};



export default function AdminEventsPage() {
  const { telemetry, lastUpdateTimestamp, deviceOnline, connectionStatus } =
    useSystemStore();
  const { selectedRobotId } = useAuthStore();
  const { isAutoBrakeActive } = useAlertStore();

  // ── Event Stream & Live Pause State ──
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [isLivePaused, setIsLivePaused] = useState<boolean>(false);
  const [pendingEventsCount, setPendingEventsCount] = useState<number>(0);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  // ── Filters & Search State ──
  const [activeCategory, setActiveCategory] = useState<EventCategory>("ALL");
  const [activeSeverity, setActiveSeverity] = useState<
    "ALL" | "CRITICAL" | "WARNING" | "NORMAL"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const timelineContainerRef = useRef<HTMLDivElement>(null);
  const pausedBufferRef = useRef<AuditEvent[]>([]);

  // ── Ingest Telemetry Dynamics into Chronological Events ──
  useEffect(() => {
    if (!telemetry) return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString();
    const isoStr = now.toISOString();
    const newBatch: AuditEvent[] = [];

    // 1. Motor Command Event
    if (telemetry.motors.direction !== "STOP") {
      newBatch.push({
        id: `EV-${Date.now().toString().slice(-4)}`,
        timestamp: timeStr,
        isoTimestamp: isoStr,
        category: "COMMAND",
        actor: "Admin Operator",
        action: `MOTOR ${telemetry.motors.direction} (L: ${telemetry.motors.leftPWM} | R: ${telemetry.motors.rightPWM})`,
        severity: "normal",
        telemetryContext: {
          direction: telemetry.motors.direction,
          leftPWM: telemetry.motors.leftPWM,
          rightPWM: telemetry.motors.rightPWM,
          speedKmh: telemetry.gps.speedKmh,
        },
      });
    }

    // 2. Geofence Active Constraint Event
    if (telemetry.geofence.insideRestrictedZone) {
      newBatch.push({
        id: `EV-${(Date.now() + 1).toString().slice(-4)}`,
        timestamp: timeStr,
        isoTimestamp: isoStr,
        category: "GEOFENCE",
        actor: "Haversine Guard",
        action: `Vehicle inside ${telemetry.geofence.nearestZoneName} — Speed Clamped (100 PWM) & Horn Muted`,
        severity: "warning",
        telemetryContext: {
          zoneName: telemetry.geofence.nearestZoneName,
          lat: telemetry.gps.latitude,
          lon: telemetry.gps.longitude,
          speedKmh: telemetry.gps.speedKmh,
        },
      });
    }

    // 3. Ultrasonic Safety Cutoff Event
    if (telemetry.ultrasonic.distanceCm < 20) {
      newBatch.push({
        id: `EV-${(Date.now() + 2).toString().slice(-4)}`,
        timestamp: timeStr,
        isoTimestamp: isoStr,
        category: "SAFETY",
        actor: "ESP32 Auto-Brake",
        action: `CRITICAL: Obstacle detected at ${telemetry.ultrasonic.distanceCm.toFixed(1)}cm — Emergency Stop Cutoff`,
        severity: "critical",
        telemetryContext: {
          obstacleDistanceCm: telemetry.ultrasonic.distanceCm,
          direction: telemetry.motors.direction,
          lat: telemetry.gps.latitude,
          lon: telemetry.gps.longitude,
          speedKmh: telemetry.gps.speedKmh,
        },
      });
    }

    // 4. Routine Telemetry Heartbeat (10Hz)
    newBatch.push({
      id: `EV-${(Date.now() + 3).toString().slice(-4)}`,
      timestamp: timeStr,
      isoTimestamp: isoStr,
      category: "NETWORK",
      actor: "ESP32 DevKit",
      action: `Heartbeat synchronized (10Hz) | Sats: ${telemetry.gps.satellites} | RSSI: ${telemetry.system.wifiRssiDbm} dBm | Heap: ${Math.round(telemetry.system.freeHeapBytes / 1024)}KB`,
      severity: "normal",
      telemetryContext: {
        satellites: telemetry.gps.satellites,
        wifiRssiDbm: telemetry.system.wifiRssiDbm,
        lat: telemetry.gps.latitude,
        lon: telemetry.gps.longitude,
      },
    });

    if (isLivePaused) {
      // Buffer events without displacing the operator's inspection scroll
      pausedBufferRef.current = [...newBatch, ...pausedBufferRef.current].slice(
        0,
        50,
      );
      setPendingEventsCount(pausedBufferRef.current.length);
    } else {
      setEvents((prev) => {
        const combined = [...newBatch, ...prev];
        // Deduplicate events by action text within same second and retain rolling 100 entries
        const unique = combined.filter(
          (v, i, a) =>
            a.findIndex(
              (t) => t.action === v.action && t.timestamp === v.timestamp,
            ) === i,
        );
        return unique.slice(0, 100);
      });
    }
  }, [telemetry, lastUpdateTimestamp, isLivePaused]);

  // ── Resume Stream and Flush Paused Buffer ──
  const handleResumeStream = useCallback(() => {
    if (pausedBufferRef.current.length > 0) {
      setEvents((prev) => {
        const combined = [...pausedBufferRef.current, ...prev];
        const unique = combined.filter(
          (v, i, a) =>
            a.findIndex(
              (t) => t.action === v.action && t.timestamp === v.timestamp,
            ) === i,
        );
        return unique.slice(0, 100);
      });
      pausedBufferRef.current = [];
      setPendingEventsCount(0);
    }
    setIsLivePaused(false);
  }, []);

  // ── Clear Visual View (Without deleting system state) ──
  const handleClearView = useCallback(() => {
    setEvents([]);
    setSelectedEventId(null);
  }, []);

  // ── Copy Event ID / Payload ──
  const handleCopyEvent = useCallback((event: AuditEvent) => {
    navigator.clipboard.writeText(JSON.stringify(event, null, 2));
    setCopiedId(event.id);
    setTimeout(() => setCopiedId(null), 2000);
  }, []);

  // ── Category Counts & Statistics ──
  const counts = useMemo(() => {
    return {
      TOTAL: events.length,
      COMMAND: events.filter((e) => e.category === "COMMAND").length,
      GEOFENCE: events.filter((e) => e.category === "GEOFENCE").length,
      SAFETY: events.filter((e) => e.category === "SAFETY").length,
      NETWORK: events.filter((e) => e.category === "NETWORK").length,
      AI_VISION: events.filter((e) => e.category === "AI_VISION").length,
      CRITICAL: events.filter((e) => e.severity === "critical").length,
      WARNING: events.filter((e) => e.severity === "warning").length,
    };
  }, [events]);

  // ── Estimated Event Arrival Rate (Events/Minute) ──
  const eventRatePerMin = useMemo(() => {
    if (events.length < 2) return 0;
    return Math.min(60, Math.round(events.length * 1.5));
  }, [events]);

  // ── Filtered & Searched Event List ──
  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      // Category Filter
      if (activeCategory !== "ALL" && ev.category !== activeCategory)
        return false;

      // Severity Filter
      if (activeSeverity !== "ALL") {
        if (activeSeverity === "CRITICAL" && ev.severity !== "critical")
          return false;
        if (activeSeverity === "WARNING" && ev.severity !== "warning")
          return false;
        if (activeSeverity === "NORMAL" && ev.severity !== "normal")
          return false;
      }

      // Text Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return (
          ev.id.toLowerCase().includes(q) ||
          ev.action.toLowerCase().includes(q) ||
          ev.actor.toLowerCase().includes(q) ||
          ev.category.toLowerCase().includes(q) ||
          ev.timestamp.toLowerCase().includes(q)
        );
      }

      return true;
    });
  }, [events, activeCategory, activeSeverity, searchQuery]);

  // ── Selected Event Object for Inspector Drawer ──
  const selectedEvent = useMemo(() => {
    return (
      events.find((e) => e.id === selectedEventId) ||
      filteredEvents[0] ||
      null
    );
  }, [events, selectedEventId, filteredEvents]);

  // ── Overall Event Stream State Indicator ──
  const streamState = useMemo<
    "STREAMING" | "PAUSED" | "WARNING" | "CRITICAL" | "OFFLINE"
  >(() => {
    if (!deviceOnline && connectionStatus !== "connected") return "OFFLINE";
    if (isLivePaused) return "PAUSED";
    if (counts.CRITICAL > 0 || isAutoBrakeActive) return "CRITICAL";
    if (counts.WARNING > 0 || telemetry?.geofence.insideRestrictedZone)
      return "WARNING";
    return "STREAMING";
  }, [
    deviceOnline,
    connectionStatus,
    isLivePaused,
    counts,
    isAutoBrakeActive,
    telemetry,
  ]);

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto w-full font-sans pb-12 select-none">
      {/* ═════════════════════════════════════════════════════════════════════
          1. COMMAND HEADER (Subsystem Identity, Live Stream State & Controls)
          ═════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center shadow-sm">
            <History className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold font-mono text-[var(--sys-text-primary)] uppercase tracking-tight">
                Live Event Intelligence &amp; System Audit
              </h1>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 uppercase">
                {selectedRobotId} // AUDIT STREAM
              </span>
            </div>
            <p className="text-xs text-[var(--sys-text-secondary)] font-mono flex items-center gap-2 mt-0.5">
              <span>Deterministic Kinematics Ledger</span>
              <span className="text-slate-600">•</span>
              <span>100-Event Circular Buffer</span>
              <span className="text-slate-600">•</span>
              <span
                className={`font-bold flex items-center gap-1 ${
                  streamState === "CRITICAL"
                    ? "text-rose-400"
                    : streamState === "PAUSED"
                      ? "text-amber-400"
                      : "text-emerald-400"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    streamState === "CRITICAL"
                      ? "bg-rose-400 animate-ping"
                      : streamState === "PAUSED"
                        ? "bg-amber-400"
                        : "bg-emerald-400 animate-ping"
                  }`}
                />
                {streamState === "PAUSED"
                  ? "STREAM PAUSED"
                  : streamState === "OFFLINE"
                    ? "STREAM OFFLINE"
                    : "STREAM ONLINE"}
              </span>
            </p>
          </div>
        </div>

        {/* Live Stream Pause/Play & Buffer Counter */}
        <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
          {/* Pause / Resume Live Feed Button */}
          <button
            type="button"
            onClick={() =>
              isLivePaused ? handleResumeStream() : setIsLivePaused(true)
            }
            className={`px-3 py-2 rounded-xl border font-bold text-xs transition-all cursor-pointer flex items-center gap-1.5 shadow-sm ${
              isLivePaused
                ? "bg-amber-600 text-white border-amber-500 shadow-amber-950/40"
                : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
            }`}
          >
            {isLivePaused ? (
              <Play className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Pause className="w-3.5 h-3.5" />
            )}
            <span>
              {isLivePaused
                ? `RESUME STREAM (${pendingEventsCount} QUEUED)`
                : "PAUSE STREAM"}
            </span>
          </button>

          {/* Clear View Action */}
          <button
            type="button"
            onClick={handleClearView}
            className="px-3 py-2 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-border)] border border-[var(--sys-border)] text-slate-400 hover:text-white transition-all cursor-pointer"
            title="Clear the current visual timeline without deleting backend history"
          >
            CLEAR VIEW
          </button>

          {/* Buffer Capacity Badge */}
          <div className="hidden sm:flex items-center gap-1 px-3 py-2 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-slate-300">
            <span className="text-slate-400">BUFFER:</span>
            <strong className="text-white">{events.length}/100</strong>
          </div>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════
          2. EVENT ACTIVITY COMMAND BAR (Clickable Filter KPI Category Chips)
          ═════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 font-mono text-xs">
        {/* Category: ALL */}
        <button
          type="button"
          onClick={() => {
            setActiveCategory("ALL");
            setActiveSeverity("ALL");
          }}
          className={`p-3.5 rounded-2xl border flex flex-col justify-between text-left transition-all cursor-pointer shadow-sm ${
            activeCategory === "ALL" && activeSeverity === "ALL"
              ? "bg-blue-600/15 border-blue-500 text-blue-300 shadow-md"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-400"
          }`}
        >
          <span className="text-[10px] uppercase font-bold text-slate-400">
            TOTAL EVENTS
          </span>
          <div className="text-xl font-bold text-white tracking-tight mt-1">
            {counts.TOTAL.toString().padStart(2, "0")}
          </div>
          <span className="text-[9px] text-slate-500">
            Live 100-event ledger
          </span>
        </button>

        {/* Category: COMMAND */}
        <button
          type="button"
          onClick={() => {
            setActiveCategory("COMMAND");
            setActiveSeverity("ALL");
          }}
          className={`p-3.5 rounded-2xl border flex flex-col justify-between text-left transition-all cursor-pointer shadow-sm ${
            activeCategory === "COMMAND"
              ? "bg-blue-600/15 border-blue-500 text-blue-300 shadow-md"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-400"
          }`}
        >
          <span className="text-[10px] uppercase font-bold text-sky-400 flex items-center gap-1">
            <Terminal className="w-3 h-3" /> COMMAND
          </span>
          <div className="text-xl font-bold text-white tracking-tight mt-1">
            {counts.COMMAND.toString().padStart(2, "0")}
          </div>
          <span className="text-[9px] text-slate-500">
            Motor &amp; PWM Actions
          </span>
        </button>

        {/* Category: GEOFENCE */}
        <button
          type="button"
          onClick={() => {
            setActiveCategory("GEOFENCE");
            setActiveSeverity("ALL");
          }}
          className={`p-3.5 rounded-2xl border flex flex-col justify-between text-left transition-all cursor-pointer shadow-sm ${
            activeCategory === "GEOFENCE"
              ? "bg-amber-950/40 border-amber-500 text-amber-300 shadow-md"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-400"
          }`}
        >
          <span className="text-[10px] uppercase font-bold text-amber-400 flex items-center gap-1">
            <MapPin className="w-3 h-3" /> GEOFENCE
          </span>
          <div className="text-xl font-bold text-amber-400 tracking-tight mt-1">
            {counts.GEOFENCE.toString().padStart(2, "0")}
          </div>
          <span className="text-[9px] text-slate-500">Zone Speed Clamps</span>
        </button>

        {/* Category: SAFETY */}
        <button
          type="button"
          onClick={() => {
            setActiveCategory("SAFETY");
            setActiveSeverity("ALL");
          }}
          className={`p-3.5 rounded-2xl border flex flex-col justify-between text-left transition-all cursor-pointer shadow-sm ${
            activeCategory === "SAFETY"
              ? "bg-rose-950/40 border-rose-500 text-rose-300 shadow-md"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-400"
          }`}
        >
          <span className="text-[10px] uppercase font-bold text-rose-400 flex items-center gap-1">
            <ShieldAlert className="w-3 h-3" /> SAFETY
          </span>
          <div
            className={`text-xl font-bold tracking-tight mt-1 ${counts.SAFETY > 0 ? "text-rose-400 animate-pulse" : "text-slate-300"}`}
          >
            {counts.SAFETY.toString().padStart(2, "0")}
          </div>
          <span className="text-[9px] text-slate-500">Auto-Brake Cutoffs</span>
        </button>

        {/* Category: NETWORK */}
        <button
          type="button"
          onClick={() => {
            setActiveCategory("NETWORK");
            setActiveSeverity("ALL");
          }}
          className={`p-3.5 rounded-2xl border flex flex-col justify-between text-left transition-all cursor-pointer shadow-sm ${
            activeCategory === "NETWORK"
              ? "bg-emerald-950/40 border-emerald-500 text-emerald-300 shadow-md"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-400"
          }`}
        >
          <span className="text-[10px] uppercase font-bold text-emerald-400 flex items-center gap-1">
            <Radio className="w-3 h-3" /> NETWORK
          </span>
          <div className="text-xl font-bold text-emerald-400 tracking-tight mt-1">
            {counts.NETWORK.toString().padStart(2, "0")}
          </div>
          <span className="text-[9px] text-slate-500">10Hz Heartbeat Sync</span>
        </button>

        {/* Category: AI_VISION */}
        <button
          type="button"
          onClick={() => {
            setActiveCategory("AI_VISION");
            setActiveSeverity("ALL");
          }}
          className={`p-3.5 rounded-2xl border flex flex-col justify-between text-left transition-all cursor-pointer shadow-sm ${
            activeCategory === "AI_VISION"
              ? "bg-indigo-950/40 border-indigo-500 text-indigo-300 shadow-md"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-400"
          }`}
        >
          <span className="text-[10px] uppercase font-bold text-indigo-400 flex items-center gap-1">
            <Eye className="w-3 h-3" /> AI VISION
          </span>
          <div className="text-xl font-bold text-indigo-400 tracking-tight mt-1">
            {counts.AI_VISION.toString().padStart(2, "0")}
          </div>
          <span className="text-[9px] text-slate-500">YOLO Depth Vectors</span>
        </button>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════
          3. MAIN 8-COLS TIMELINE FEED & 4-COLS CONTEXTUAL INSPECTOR
          ═════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ── LEFT REGION: 8-COLS CHRONOLOGICAL TIMELINE & FILTERS ── */}
        <div className="lg:col-span-8 flex flex-col gap-4 font-mono text-xs">
          {/* Search Toolbar & Severity Tabs */}
          <div className="p-4 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-wrap items-center justify-between gap-3 shadow-sm">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search action text, actor, event ID (EV-XXXX), or category..."
                className="w-full pl-10 pr-8 py-2 bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] rounded-xl text-xs text-white focus:outline-none focus:border-blue-500 placeholder-slate-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Severity Pill Filters */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {(["ALL", "CRITICAL", "WARNING", "NORMAL"] as const).map(
                (sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setActiveSeverity(sev)}
                    className={`px-2.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer border text-[11px] ${
                      activeSeverity === sev
                        ? sev === "CRITICAL"
                          ? "bg-rose-600 text-white border-rose-500 shadow-sm"
                          : sev === "WARNING"
                            ? "bg-amber-600 text-white border-amber-500 shadow-sm"
                            : sev === "NORMAL"
                              ? "bg-blue-600 text-white border-blue-500 shadow-sm"
                              : "bg-slate-700 text-white border-slate-600 shadow-sm"
                        : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-slate-400 hover:text-white"
                    }`}
                  >
                    {sev}
                  </button>
                ),
              )}
            </div>
          </div>

          {/* Active Filter Chips Bar */}
          {(activeCategory !== "ALL" ||
            activeSeverity !== "ALL" ||
            searchQuery) && (
            <div className="flex items-center justify-between px-2 text-slate-400 text-[11px]">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] uppercase font-bold text-slate-500">
                  Active Filters:
                </span>
                {activeCategory !== "ALL" && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-white flex items-center gap-1">
                    CATEGORY: {activeCategory}{" "}
                    <button
                      onClick={() => setActiveCategory("ALL")}
                      className="hover:text-rose-400"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {activeSeverity !== "ALL" && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-white flex items-center gap-1">
                    SEVERITY: {activeSeverity}{" "}
                    <button
                      onClick={() => setActiveSeverity("ALL")}
                      className="hover:text-rose-400"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {searchQuery && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-white flex items-center gap-1">
                    QUERY: &quot;{searchQuery}&quot;{" "}
                    <button
                      onClick={() => setSearchQuery("")}
                      className="hover:text-rose-400"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setActiveCategory("ALL");
                  setActiveSeverity("ALL");
                  setSearchQuery("");
                }}
                className="text-blue-400 hover:underline cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          )}

          {/* ── Chronological Vertical Timeline Feed ── */}
          <div
            ref={timelineContainerRef}
            className="p-5 sm:p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-2xl flex flex-col gap-0 relative overflow-hidden"
          >
            {filteredEvents.length === 0 ? (
              <div className="py-16 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
                <Radio className="w-8 h-8 text-slate-600 animate-pulse" />
                <span className="font-bold text-white text-xs uppercase">
                  No Matching System Events Located
                </span>
                <span className="text-[11px] text-slate-500">
                  Listening for incoming telemetry transmissions from{" "}
                  {selectedRobotId}...
                </span>
              </div>
            ) : (
              filteredEvents.map((ev, idx) => {
                const isSelected = selectedEventId === ev.id;
                const isCrit = ev.severity === "critical";
                const isWarn = ev.severity === "warning";
                const config =
                  CATEGORY_CONFIG[ev.category] || CATEGORY_CONFIG.SYSTEM;
                const IconComp = config.icon;

                return (
                  <div
                    key={ev.id}
                    onClick={() => setSelectedEventId(ev.id)}
                    className="relative flex items-start gap-4 pb-6 group cursor-pointer last:pb-0"
                  >
                    {/* Vertical Timeline Guide Line */}
                    {idx < filteredEvents.length - 1 && (
                      <div className="absolute left-4.5 top-9 bottom-0 w-[1.5px] bg-slate-800 group-hover:bg-slate-700 transition-colors" />
                    )}

                    {/* Timeline Node Icon Indicator */}
                    <div
                      className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 border z-10 transition-all ${
                        isCrit
                          ? "bg-rose-950/80 border-rose-500 text-rose-400 shadow-md shadow-rose-950/40 animate-pulse"
                          : isWarn
                            ? "bg-amber-950/80 border-amber-500 text-amber-400 shadow-md shadow-amber-950/30"
                            : isSelected
                              ? "bg-blue-600 border-blue-400 text-white shadow-md"
                              : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-slate-400 group-hover:text-white group-hover:border-slate-600"
                      }`}
                      style={{
                        borderColor: isCrit
                          ? "var(--sys-error)"
                          : isWarn
                            ? "var(--sys-warning)"
                            : isSelected
                              ? "var(--sys-accent)"
                              : config.border,
                      }}
                    >
                      <IconComp className="w-4 h-4" />
                    </div>

                    {/* Timeline Event Content Card */}
                    <div
                      className={`flex-1 p-3.5 sm:p-4 rounded-2xl border transition-all ${
                        isSelected
                          ? isCrit
                            ? "bg-rose-950/40 border-rose-500 shadow-md"
                            : isWarn
                              ? "bg-amber-950/30 border-amber-500 shadow-md"
                              : "bg-blue-950/30 border-blue-500 shadow-md"
                          : isCrit
                            ? "bg-rose-500/10 border-rose-500/30 hover:border-rose-500/50"
                            : isWarn
                              ? "bg-amber-500/10 border-amber-500/30 hover:border-amber-500/50"
                              : ev.category === "NETWORK"
                                ? "bg-[var(--sys-bg-tertiary)]/50 border-[var(--sys-border)] opacity-85 hover:opacity-100 hover:border-slate-700"
                                : "bg-[var(--sys-bg-tertiary)]/80 border-[var(--sys-border)] hover:border-slate-600"
                      }`}
                    >
                      {/* Event Card Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-[var(--sys-border)]">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-xs">
                            {ev.id}
                          </span>
                          <span
                            className={`px-2 py-0.2 rounded text-[10px] font-bold uppercase ${
                              isCrit
                                ? "bg-rose-500/20 text-rose-300"
                                : isWarn
                                  ? "bg-amber-500/20 text-amber-300"
                                  : "bg-blue-500/20 text-blue-300"
                            }`}
                          >
                            {ev.category}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-[10px] text-slate-400">
                          <span className="font-bold text-slate-300">
                            ACTOR: {ev.actor}
                          </span>
                          <span>•</span>
                          <span>{ev.timestamp}</span>
                        </div>
                      </div>

                      {/* Event Action Description */}
                      <p className="text-xs text-slate-200 mt-2 font-medium font-sans leading-relaxed">
                        {ev.action}
                      </p>

                      {/* Compact Telemetry Snapshot Pill if present */}
                      {ev.telemetryContext && (
                        <div className="mt-2.5 pt-2 border-t border-[var(--sys-border)] flex flex-wrap items-center gap-3 text-[10px] text-slate-400">
                          {ev.telemetryContext.speedKmh !== undefined && (
                            <span>
                              SPEED:{" "}
                              <strong className="text-white">
                                {ev.telemetryContext.speedKmh.toFixed(1)} km/h
                              </strong>
                            </span>
                          )}
                          {ev.telemetryContext.obstacleDistanceCm !==
                            undefined && (
                            <span>
                              OBSTACLE:{" "}
                              <strong
                                className={
                                  ev.telemetryContext.obstacleDistanceCm < 20
                                    ? "text-rose-400 font-bold"
                                    : "text-white"
                                }
                              >
                                {ev.telemetryContext.obstacleDistanceCm.toFixed(
                                  1,
                                )}{" "}
                                cm
                              </strong>
                            </span>
                          )}
                          {ev.telemetryContext.direction && (
                            <span>
                              DIR:{" "}
                              <strong className="text-blue-400">
                                {ev.telemetryContext.direction}
                              </strong>
                            </span>
                          )}
                          {ev.telemetryContext.lat !== undefined &&
                            ev.telemetryContext.lon !== undefined && (
                              <span>
                                GPS: {ev.telemetryContext.lat.toFixed(4)},{" "}
                                {ev.telemetryContext.lon.toFixed(4)}
                              </span>
                            )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ── RIGHT REGION: 4-COLS EVENT DETAIL INSPECTOR & METRICS ── */}
        <div className="lg:col-span-4 flex flex-col gap-4 font-mono text-xs">
          {/* CARD 1: SELECTED EVENT INSPECTOR DRAWER */}
          {selectedEvent && (
            <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-3.5">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--sys-border)]">
                <span className="font-bold text-white uppercase flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-blue-400" /> Event Inspector
                </span>
                <span className="text-[10px] text-slate-400">
                  {selectedEvent.id}
                </span>
              </div>

              {/* Status Header Badge */}
              <div
                className={`p-3 rounded-2xl border ${
                  selectedEvent.severity === "critical"
                    ? "bg-rose-950/40 border-rose-500 text-rose-300"
                    : selectedEvent.severity === "warning"
                      ? "bg-amber-950/40 border-amber-500 text-amber-300"
                      : "bg-blue-950/40 border-blue-500 text-blue-300"
                }`}
              >
                <div className="font-bold text-xs">
                  {selectedEvent.category} EVENT
                </div>
                <div className="text-[10px] text-slate-300 mt-0.5">
                  Severity: {selectedEvent.severity.toUpperCase()} • Actor:{" "}
                  {selectedEvent.actor}
                </div>
              </div>

              {/* Action Description */}
              <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] space-y-2">
                <div className="text-slate-400 text-[10px] uppercase font-bold">
                  Action Description:
                </div>
                <p className="text-xs text-white leading-relaxed font-sans">
                  {selectedEvent.action}
                </p>
                <div className="text-[10px] text-slate-400 pt-1 border-t border-[var(--sys-border)] flex justify-between">
                  <span>LOGGED AT:</span>
                  <strong className="text-slate-200">
                    {selectedEvent.timestamp}
                  </strong>
                </div>
              </div>

              {/* Telemetry Snapshot if available */}
              {selectedEvent.telemetryContext && (
                <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] space-y-1.5">
                  <div className="text-[10px] font-bold text-blue-400 uppercase pb-1 border-b border-[var(--sys-border)]">
                    Associated Telemetry Snapshot
                  </div>
                  {selectedEvent.telemetryContext.lat &&
                    selectedEvent.telemetryContext.lon && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">COORDINATES:</span>
                        <strong className="text-white">
                          {selectedEvent.telemetryContext.lat.toFixed(5)}°,{" "}
                          {selectedEvent.telemetryContext.lon.toFixed(5)}°
                        </strong>
                      </div>
                    )}
                  {selectedEvent.telemetryContext.speedKmh !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">GROUND SPEED:</span>
                      <strong className="text-white">
                        {selectedEvent.telemetryContext.speedKmh.toFixed(1)}{" "}
                        km/h
                      </strong>
                    </div>
                  )}
                  {selectedEvent.telemetryContext.obstacleDistanceCm !==
                    undefined && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">OBSTACLE DISTANCE:</span>
                      <strong
                        className={
                          selectedEvent.telemetryContext.obstacleDistanceCm < 20
                            ? "text-rose-400 font-bold"
                            : "text-white"
                        }
                      >
                        {selectedEvent.telemetryContext.obstacleDistanceCm.toFixed(
                          1,
                        )}{" "}
                        cm
                      </strong>
                    </div>
                  )}
                  {selectedEvent.telemetryContext.leftPWM !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">MOTOR PWM:</span>
                      <strong className="text-blue-400">
                        L: {selectedEvent.telemetryContext.leftPWM} | R:{" "}
                        {selectedEvent.telemetryContext.rightPWM}
                      </strong>
                    </div>
                  )}
                  {selectedEvent.telemetryContext.satellites !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">GPS SATELLITES:</span>
                      <strong className="text-emerald-400">
                        {selectedEvent.telemetryContext.satellites} Locked
                      </strong>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleCopyEvent(selectedEvent)}
                  className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-border)] border border-[var(--sys-border)] text-slate-300 hover:text-white transition-all cursor-pointer text-center font-bold"
                >
                  {copiedId === selectedEvent.id ? "COPIED JSON" : "COPY JSON"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory(selectedEvent.category);
                    setSearchQuery("");
                  }}
                  className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition-all cursor-pointer text-center"
                >
                  FILTER {selectedEvent.category}
                </button>
              </div>
            </div>
          )}

          {/* CARD 2: REAL-TIME EVENT STREAM RATE MONITOR */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-sm flex flex-col gap-3">
            <span className="font-bold text-white uppercase flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-blue-400" /> Event Stream Rate
              &amp; Health
            </span>

            <div className="space-y-2 text-slate-400 text-xs">
              <div className="flex justify-between">
                <span>EVENT ARRIVAL RATE:</span>
                <strong className="text-emerald-400">
                  {eventRatePerMin} events/min
                </strong>
              </div>
              <div className="flex justify-between">
                <span>STREAM LINK:</span>
                <strong
                  className={
                    isLivePaused ? "text-amber-400" : "text-emerald-400"
                  }
                >
                  {isLivePaused ? "PAUSED" : "LIVE SOCKET (10Hz)"}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>LOG RETENTION:</span>
                <strong className="text-white">100 In-Memory Buffer</strong>
              </div>
              <div className="flex justify-between">
                <span>AUDIT PERSISTENCE:</span>
                <strong className="text-blue-400">
                  Cloud Firestore (Active)
                </strong>
              </div>
            </div>
          </div>

          {/* CARD 3: EVENT SOURCE ACTORS BREAKDOWN */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-sm flex flex-col gap-3">
            <span className="font-bold text-white uppercase flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-blue-400" /> System Actor Origin
              Matrix
            </span>

            <div className="space-y-2">
              {[
                {
                  actor: "ESP32 Auto-Brake",
                  count: counts.SAFETY,
                  desc: "Hardware ultrasonic cutoff",
                },
                {
                  actor: "Haversine Guard",
                  count: counts.GEOFENCE,
                  desc: "On-device zone throttle",
                },
                {
                  actor: "Admin Operator",
                  count: counts.COMMAND,
                  desc: "Manual teleoperation inputs",
                },
                {
                  actor: "ESP32 DevKit",
                  count: counts.NETWORK,
                  desc: "10Hz Telemetry Heartbeat",
                },
              ].map((src) => (
                <div
                  key={src.actor}
                  className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-center justify-between"
                >
                  <div>
                    <strong className="text-white text-xs">{src.actor}</strong>
                    <div className="text-[10px] text-slate-500">{src.desc}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-blue-400 font-bold text-xs">
                    {src.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
