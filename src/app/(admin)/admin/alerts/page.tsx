"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import {
  AlertOctagon,
  ShieldAlert,
  ShieldCheck,
  Search,
  Download,
  CheckCircle2,
  Filter,
  Volume2,
  VolumeX,
  Radio,
  Clock,
  MapPin,
  Activity,
  Zap,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  X,
  Copy,
  Info,
  Layers,
  Sparkles,
  Cpu,
  Compass,
  BatteryCharging,
  AlertTriangle,
  ExternalLink,
  Sliders,
  FileSpreadsheet,
} from "lucide-react";
import { useSystemStore } from "@/store/systemStore";
import { useAlertStore } from "@/store/alertStore";
import { useAuthStore } from "@/store/authStore";
import { firestoreService, type FirestoreIncident } from "@/services/firestore.service";

// ─── Type Definitions ─────────────────────────────────────────────────────────

export type IncidentType =
  | "AUTO_BRAKE"
  | "GEOFENCE_BREACH"
  | "HORN_SUPPRESSED"
  | "SIGNAL_LOSS"
  | "BATTERY_LOW"
  | "AI_COLLISION_STOP";

export type IncidentSeverity = "CRITICAL" | "WARNING" | "INFO";

export interface TelemetrySnapshotData {
  lat?: number;
  lon?: number;
  speedKmh?: number;
  obstacleDistanceCm?: number;
}

export interface IncidentLog {
  id: string;
  botId?: string;
  timestamp: string;
  isoTimestamp?: string;
  type: IncidentType;
  severity: IncidentSeverity;
  description: string;
  telemetrySnapshot: TelemetrySnapshotData;
  resolved: boolean;
  resolvedAt?: string;
  resolvedBy?: string;
}

type FilterSeverity = "ALL" | "CRITICAL" | "WARNING" | "INFO";
type FilterStatus = "ALL" | "ACTIVE" | "RESOLVED";
type FilterType = "ALL" | IncidentType;

// ─── Initial Baseline Data (Pre-populated Audit Trail) ─────────────────────────

// ─── Technical Context Explanations ───────────────────────────────────────────

const INCIDENT_INTELLIGENCE: Record<
  IncidentType,
  { title: string; triggerCondition: string; safetyPolicy: string }
> = {
  AUTO_BRAKE: {
    title: "Ultrasonic Auto-Brake Cutoff",
    triggerCondition:
      "HC-SR04 sonar measured obstacle distance < 20 cm while moving forward.",
    safetyPolicy:
      "Hardware LEDC PWM clamped to 0 and rapid warning tone emitted immediately.",
  },
  GEOFENCE_BREACH: {
    title: "Geofence Quiet Zone Throttling",
    triggerCondition:
      "Onboard Haversine distance engine detected position inside quiet zone boundary.",
    safetyPolicy:
      "Max speed throttled to 100 PWM (~39%) and acoustic horn inputs physically suppressed.",
  },
  BATTERY_LOW: {
    title: "3S Li-ion Low Voltage Guard",
    triggerCondition:
      "Terminal voltage dropped below 10.8V nominal (< 20% estimated capacity).",
    safetyPolicy:
      "Telemetry alerts operator to navigate vehicle to designated charging depot.",
  },
  HORN_SUPPRESSED: {
    title: "Acoustic Noise Policy Interlock",
    triggerCondition:
      "Operator or physical push-button horn pressed while inside restricted zone.",
    safetyPolicy:
      "Buzzer suppresses continuous tone and emits 3 rapid warning beeps (BZ_BLOCKED).",
  },
  SIGNAL_LOSS: {
    title: "Telemetry Heartbeat Dropout",
    triggerCondition:
      "WebSocket / SSE stream packet not received for > 15 consecutive seconds.",
    safetyPolicy:
      "Dashboard transitions to STALE state and teleoperation controls are locked.",
  },
  AI_COLLISION_STOP: {
    title: "Vision Optical Collision Guard",
    triggerCondition:
      "YOLOv8 detected obstacle or living person at monocular distance <= 0.50m.",
    safetyPolicy:
      "FastAPI microservice dispatches sub-50ms HTTP POST /control?cmd=stop to MCU.",
  },
};

export default function AdminAlertsPage() {
  const { telemetry, connectionStatus, lastUpdateTimestamp, deviceOnline } =
    useSystemStore();
  const { isAutoBrakeActive, setAutoBrake, addToast } = useAlertStore();
  const { selectedRobotId } = useAuthStore();

  // ── Incident Feed & Filter State ──
  const [incidents, setIncidents] = useState<IncidentLog[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [filterSeverity, setFilterSeverity] = useState<FilterSeverity>("ALL");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("ALL");
  const [filterType, setFilterType] = useState<FilterType>("ALL");
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [soundMuted, setSoundMuted] = useState<boolean>(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [copiedCoordsId, setCopiedCoordsId] = useState<string | null>(null);
  const [confirmAckAll, setConfirmAckAll] = useState<boolean>(false);

  const lastAlertTimestampRef = useRef<number>(0);

  // ── Real-Time Cloud Firestore Incident Stream ──
  useEffect(() => {
    const unsub = firestoreService.subscribeToIncidents((firestoreIncidents) => {
      if (firestoreIncidents.length > 0) {
        setIncidents((prev) => {
          // Merge Firestore incidents with any transient live detections
          const merged = [...firestoreIncidents, ...prev.filter(p => !firestoreIncidents.some(f => f.id === p.id))];
          return merged;
        });
      }
    });
    return () => unsub();
  }, []);

  // ── Dynamically Ingest Live Safety Violations from Hardware Telemetry ──
  useEffect(() => {
    if (!telemetry) return;

    const newLogs: IncidentLog[] = [];
    const timestamp = new Date().toISOString();

    // 1. Critical Ultrasonic Proximity Auto-Brake (<20 cm)
    if (
      telemetry.ultrasonic.distanceCm < 20 &&
      telemetry.motors.direction === "FORWARD"
    ) {
      newLogs.push({
        id: `INC-${Date.now().toString().slice(-6)}`,
        timestamp,
        type: "AUTO_BRAKE",
        severity: "CRITICAL",
        description: `Ultrasonic proximity cutoff engaged at ${telemetry.ultrasonic.distanceCm.toFixed(1)} cm distance. Motors zeroed.`,
        telemetrySnapshot: {
          lat: telemetry.gps.latitude,
          lon: telemetry.gps.longitude,
          speedKmh: telemetry.gps.speedKmh,
          obstacleDistanceCm: telemetry.ultrasonic.distanceCm,
        },
        resolved: false,
      });
    }

    // 2. Geofence Boundary Breach
    if (telemetry.geofence.insideRestrictedZone) {
      newLogs.push({
        id: `INC-${(Date.now() + 1).toString().slice(-6)}`,
        timestamp,
        type: "GEOFENCE_BREACH",
        severity: "WARNING",
        description: `Vehicle entered ${telemetry.geofence.nearestZoneName}. Speed capped to 100 PWM max and acoustic horn muted.`,
        telemetrySnapshot: {
          lat: telemetry.gps.latitude,
          lon: telemetry.gps.longitude,
          speedKmh: telemetry.gps.speedKmh,
          obstacleDistanceCm: telemetry.ultrasonic.distanceCm,
        },
        resolved: false,
      });
    }

    // 3. Battery Low Warning
    if (telemetry.battery.percentEstimate < 20) {
      newLogs.push({
        id: `INC-${(Date.now() + 2).toString().slice(-6)}`,
        timestamp,
        type: "BATTERY_LOW",
        severity: "WARNING",
        description: `State of charge at ${telemetry.battery.percentEstimate}% (${telemetry.battery.voltageV.toFixed(1)}V). Return to base depot.`,
        telemetrySnapshot: {
          lat: telemetry.gps.latitude,
          lon: telemetry.gps.longitude,
          speedKmh: telemetry.gps.speedKmh,
          obstacleDistanceCm: telemetry.ultrasonic.distanceCm,
        },
        resolved: false,
      });
    }

    if (newLogs.length > 0) {
      setIncidents((prev) => {
        // Prevent duplicate alerts with identical type generated within 5000ms
        const unique = [...newLogs, ...prev].filter(
          (item, idx, arr) =>
            arr.findIndex(
              (t) =>
                t.type === item.type &&
                Math.abs(
                  new Date(t.timestamp).getTime() -
                    new Date(item.timestamp).getTime(),
                ) < 5000,
            ) === idx,
        );
        return unique.slice(0, 50);
      });

      // Sound Notification Trigger
      const now = Date.now();
      if (!soundMuted && now - lastAlertTimestampRef.current > 4000) {
        lastAlertTimestampRef.current = now;
      }
    }
  }, [telemetry, soundMuted]);

  // ── Derived Incident Metrics ──
  const activeCount = useMemo(
    () => incidents.filter((i) => !i.resolved).length,
    [incidents],
  );
  const criticalCount = useMemo(
    () =>
      incidents.filter((i) => !i.resolved && i.severity === "CRITICAL").length,
    [incidents],
  );
  const warningCount = useMemo(
    () =>
      incidents.filter((i) => !i.resolved && i.severity === "WARNING").length,
    [incidents],
  );
  const resolvedCount = useMemo(
    () => incidents.filter((i) => i.resolved).length,
    [incidents],
  );

  // Overall Operational Safety State
  const overallSafetyState = useMemo<"NOMINAL" | "WARNING" | "CRITICAL">(() => {
    if (criticalCount > 0 || isAutoBrakeActive) return "CRITICAL";
    if (warningCount > 0 || telemetry?.geofence.insideRestrictedZone)
      return "WARNING";
    return "NOMINAL";
  }, [criticalCount, warningCount, isAutoBrakeActive, telemetry]);

  // Most Critical Unresolved Incident for Priority Display
  const mostCriticalIncident = useMemo(() => {
    return (
      incidents.find((i) => !i.resolved && i.severity === "CRITICAL") || null
    );
  }, [incidents]);

  // Selected Incident Object
  const selectedIncident = useMemo(() => {
    return (
      incidents.find((i) => i.id === selectedIncidentId) || incidents[0] || null
    );
  }, [incidents, selectedIncidentId]);

  // ── Filtered & Searched Feed ──
  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      // 1. Search filter
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !term ||
        inc.id.toLowerCase().includes(term) ||
        inc.type.toLowerCase().includes(term) ||
        inc.description.toLowerCase().includes(term) ||
        inc.severity.toLowerCase().includes(term) ||
        `${inc.telemetrySnapshot.lat},${inc.telemetrySnapshot.lon}`.includes(
          term,
        );

      // 2. Severity filter
      const matchesSeverity =
        filterSeverity === "ALL" || inc.severity === filterSeverity;

      // 3. Status filter
      const matchesStatus =
        filterStatus === "ALL" ||
        (filterStatus === "ACTIVE" && !inc.resolved) ||
        (filterStatus === "RESOLVED" && inc.resolved);

      // 4. Type filter
      const matchesType = filterType === "ALL" || inc.type === filterType;

      return matchesSearch && matchesSeverity && matchesStatus && matchesType;
    });
  }, [incidents, searchTerm, filterSeverity, filterStatus, filterType]);

  // ── Actions: Acknowledge All & Toggle Individual ──
  const handleAcknowledgeAll = useCallback(() => {
    setIncidents((prev) =>
      prev.map((inc) => ({
        ...inc,
        resolved: true,
        resolvedAt: inc.resolvedAt || new Date().toLocaleTimeString(),
      })),
    );
    setConfirmAckAll(false);
    addToast({
      title: "ALL INCIDENTS ACKNOWLEDGED",
      message: "Active safety alarms transitioned to resolved audit state.",
      severity: "success",
    });
  }, [addToast]);

  const handleToggleResolve = useCallback((id: string) => {
    setIncidents((prev) =>
      prev.map((inc) => {
        if (inc.id === id) {
          const nextState = !inc.resolved;
          return {
            ...inc,
            resolved: nextState,
            resolvedAt: nextState ? new Date().toLocaleTimeString() : undefined,
          };
        }
        return inc;
      }),
    );
  }, []);

  // ── Actions: Export Full CSV Dataset ──
  const handleExportCSV = useCallback(
    (subset: "ALL" | "CRITICAL" | "CURRENT_VIEW" = "ALL") => {
      const dataToExport =
        subset === "CRITICAL"
          ? incidents.filter((i) => i.severity === "CRITICAL")
          : subset === "CURRENT_VIEW"
            ? filteredIncidents
            : incidents;

      if (dataToExport.length === 0) {
        setExportNotice("No matching incident records found to export.");
        setTimeout(() => setExportNotice(null), 3000);
        return;
      }

      const headers =
        "ID,Timestamp,Type,Severity,Description,Lat,Lon,Speed,ObstacleDistance\n";
      const rows = dataToExport
        .map(
          (i) =>
            `"${i.id}","${i.timestamp}","${i.type}","${i.severity}","${i.description.replace(
              /"/g,
              '""',
            )}",${i.telemetrySnapshot.lat},${i.telemetrySnapshot.lon},${i.telemetrySnapshot.speedKmh},${i.telemetrySnapshot.obstacleDistanceCm}`,
        )
        .join("\n");

      const blob = new Blob([headers + rows], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `reckonbot-incident-audit-${Date.now()}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setExportNotice(
        `✓ Exported ${dataToExport.length} incident records to CSV.`,
      );
      setTimeout(() => setExportNotice(null), 3500);
    },
    [incidents, filteredIncidents],
  );

  // ── Copy GPS Coordinates ──
  const handleCopyCoords = useCallback((inc: IncidentLog) => {
    const lat = inc.telemetrySnapshot.lat?.toFixed(6) ?? "0.000000";
    const lon = inc.telemetrySnapshot.lon?.toFixed(6) ?? "0.000000";
    const text = `${lat}, ${lon}`;
    navigator.clipboard.writeText(text);
    setCopiedCoordsId(inc.id);
    setTimeout(() => setCopiedCoordsId(null), 2000);
  }, []);

  // Telemetry Link Freshness
  const isTelemetryStale = useMemo(() => {
    if (!lastUpdateTimestamp) return true;
    return Date.now() - new Date(lastUpdateTimestamp).getTime() > 15000;
  }, [lastUpdateTimestamp]);

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto w-full font-sans pb-12 select-none">
      {/* ═════════════════════════════════════════════════════════════════════
          1. SAFETY COMMAND HEADER (Subsystem Identity, Live State & Actions)
          ═════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl">
        <div className="flex items-center gap-3.5">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center border shadow-sm ${
              overallSafetyState === "CRITICAL"
                ? "bg-rose-500/15 border-rose-500/40 text-rose-400 animate-pulse"
                : overallSafetyState === "WARNING"
                  ? "bg-amber-500/15 border-amber-500/40 text-amber-400"
                  : "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
            }`}
          >
            {overallSafetyState === "CRITICAL" ? (
              <AlertOctagon className="w-6 h-6" />
            ) : overallSafetyState === "WARNING" ? (
              <ShieldAlert className="w-6 h-6" />
            ) : (
              <ShieldCheck className="w-6 h-6" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold font-mono text-[var(--sys-text-primary)] uppercase tracking-tight">
                Safety Operations &amp; Incident Command
              </h1>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 uppercase">
                {selectedRobotId} // SAFETY ENGINE
              </span>
            </div>
            <p className="text-xs text-[var(--sys-text-secondary)] font-mono flex items-center gap-2 mt-0.5">
              <span className="flex items-center gap-1">
                <span
                  className={`w-2 h-2 rounded-full ${
                    isTelemetryStale
                      ? "bg-amber-400"
                      : deviceOnline
                        ? "bg-emerald-400 animate-ping"
                        : "bg-rose-500"
                  }`}
                />
                {isTelemetryStale
                  ? "⚠ TELEMETRY STALE"
                  : deviceOnline
                    ? "SAFETY MONITORING ACTIVE (10Hz)"
                    : "TELEMETRY OFFLINE"}
              </span>
              <span className="text-slate-600">•</span>
              <span>Deterministic Hardware Fallback</span>
            </p>
          </div>
        </div>

        {/* Global Sound, Export & Acknowledge Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
          {/* Sound State Toggle */}
          <button
            type="button"
            onClick={() => setSoundMuted(!soundMuted)}
            className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center gap-1.5 shadow-sm ${
              soundMuted
                ? "bg-slate-900 border-slate-700 text-slate-400"
                : "bg-blue-600/15 border-blue-500 text-blue-400"
            }`}
            title={
              soundMuted
                ? "Notification audio muted"
                : "Notification audio active"
            }
          >
            {soundMuted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
            <span className="text-[11px] font-bold hidden sm:inline">
              {soundMuted ? "MUTED" : "SOUND ON"}
            </span>
          </button>

          {/* Export CSV Trigger */}
          <button
            type="button"
            onClick={() => handleExportCSV("ALL")}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-border)] border border-[var(--sys-border)] text-slate-300 hover:text-white transition-all cursor-pointer shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span>EXPORT CSV</span>
          </button>

          {/* Acknowledge All Button with Modal Confirmation Guard */}
          {confirmAckAll ? (
            <div className="flex items-center gap-1.5 p-0.5 rounded-xl bg-slate-900 border border-slate-700">
              <button
                type="button"
                onClick={handleAcknowledgeAll}
                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] cursor-pointer"
              >
                CONFIRM ALL
              </button>
              <button
                type="button"
                onClick={() => setConfirmAckAll(false)}
                className="px-2 py-1.5 text-slate-400 hover:text-white text-[11px] cursor-pointer"
              >
                CANCEL
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={activeCount === 0}
              onClick={() => {
                if (criticalCount > 0) {
                  setConfirmAckAll(true);
                } else {
                  handleAcknowledgeAll();
                }
              }}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center gap-1.5 shadow-emerald-950/40"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>ACKNOWLEDGE ALL ({activeCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Export Feedback Banner */}
      {exportNotice && (
        <div className="p-3 rounded-2xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-300 text-xs font-mono flex items-center justify-between animate-fadeIn shadow-lg">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{exportNotice}</span>
          </div>
          <button
            onClick={() => setExportNotice(null)}
            className="text-emerald-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════
          2. INCIDENT SUMMARY COMMAND BAR (4 Clickable Filter KPI Blocks)
          ═════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
        {/* Total Active Incidents */}
        <button
          type="button"
          onClick={() => {
            setFilterStatus("ACTIVE");
            setFilterSeverity("ALL");
          }}
          className={`p-4 rounded-3xl border flex flex-col justify-between gap-1 text-left transition-all cursor-pointer shadow-sm ${
            filterStatus === "ACTIVE" && filterSeverity === "ALL"
              ? "bg-blue-600/15 border-blue-500 text-blue-300 shadow-md"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-300"
          }`}
        >
          <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-between">
            <span>ACTIVE INCIDENTS</span>
            <Activity className="w-3.5 h-3.5 text-blue-400" />
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {activeCount.toString().padStart(2, "0")}
          </div>
          <span className="text-[10px] text-slate-500">
            Awaiting operator review
          </span>
        </button>

        {/* Critical Safety Violations */}
        <button
          type="button"
          onClick={() => {
            setFilterSeverity("CRITICAL");
            setFilterStatus("ACTIVE");
          }}
          className={`p-4 rounded-3xl border flex flex-col justify-between gap-1 text-left transition-all cursor-pointer shadow-sm ${
            filterSeverity === "CRITICAL"
              ? "bg-rose-950/40 border-rose-500 text-rose-300 shadow-md"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-300"
          }`}
        >
          <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-between">
            <span className="text-rose-400 font-bold">CRITICAL VIOLATIONS</span>
            <AlertOctagon className="w-3.5 h-3.5 text-rose-400" />
          </span>
          <div
            className={`text-2xl sm:text-3xl font-bold tracking-tight ${
              criticalCount > 0
                ? "text-rose-400 animate-pulse"
                : "text-slate-300"
            }`}
          >
            {criticalCount.toString().padStart(2, "0")}
          </div>
          <span className="text-[10px] text-slate-500">
            Auto-brake / E-Stop triggers
          </span>
        </button>

        {/* Warnings & Approaching Limits */}
        <button
          type="button"
          onClick={() => {
            setFilterSeverity("WARNING");
            setFilterStatus("ACTIVE");
          }}
          className={`p-4 rounded-3xl border flex flex-col justify-between gap-1 text-left transition-all cursor-pointer shadow-sm ${
            filterSeverity === "WARNING"
              ? "bg-amber-950/40 border-amber-500 text-amber-300 shadow-md"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-300"
          }`}
        >
          <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-between">
            <span className="text-amber-400 font-bold">ACTIVE WARNINGS</span>
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
          </span>
          <div
            className={`text-2xl sm:text-3xl font-bold tracking-tight ${
              warningCount > 0 ? "text-amber-400" : "text-slate-300"
            }`}
          >
            {warningCount.toString().padStart(2, "0")}
          </div>
          <span className="text-[10px] text-slate-500">
            Geofence / Battery / Throttles
          </span>
        </button>

        {/* Resolved Audit History */}
        <button
          type="button"
          onClick={() => {
            setFilterStatus("RESOLVED");
            setFilterSeverity("ALL");
          }}
          className={`p-4 rounded-3xl border flex flex-col justify-between gap-1 text-left transition-all cursor-pointer shadow-sm ${
            filterStatus === "RESOLVED"
              ? "bg-emerald-950/40 border-emerald-500 text-emerald-300 shadow-md"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-300"
          }`}
        >
          <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-between">
            <span>RESOLVED AUDIT</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-emerald-400 tracking-tight">
            {resolvedCount.toString().padStart(2, "0")}
          </div>
          <span className="text-[10px] text-slate-500">
            Preserved in compliance log
          </span>
        </button>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════
          3. CURRENT SAFETY STATE & CRITICAL INCIDENT PRIORITY BANNER
          ═════════════════════════════════════════════════════════════════ */}
      {mostCriticalIncident ? (
        <div className="p-5 rounded-3xl bg-rose-950/50 border border-rose-500 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 font-mono text-xs animate-fadeIn">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/50 text-rose-400 flex items-center justify-center shrink-0">
              <AlertOctagon className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-rose-300 uppercase">
                  CRITICAL INCIDENT IN PROGRESS // {mostCriticalIncident.id}
                </span>
                <span className="px-2 py-0.2 rounded bg-rose-500 text-slate-950 font-bold text-[10px]">
                  {mostCriticalIncident.type}
                </span>
              </div>
              <p className="text-xs text-white mt-1 font-semibold max-w-2xl leading-relaxed">
                {mostCriticalIncident.description}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-rose-300 mt-2">
                <span>
                  SPEED:{" "}
                  <strong>
                    {(mostCriticalIncident.telemetrySnapshot.speedKmh ?? 0).toFixed(1)}{" "}
                    km/h
                  </strong>
                </span>
                <span>•</span>
                <span>
                  OBSTACLE DIST:{" "}
                  <strong>
                    {(mostCriticalIncident.telemetrySnapshot.obstacleDistanceCm ?? 0).toFixed(
                      1,
                    )}{" "}
                    cm
                  </strong>
                </span>
                <span>•</span>
                <span>
                  GPS:{" "}
                  <strong>
                    {(mostCriticalIncident.telemetrySnapshot.lat ?? 0).toFixed(5)},{" "}
                    {(mostCriticalIncident.telemetrySnapshot.lon ?? 0).toFixed(5)}
                  </strong>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSelectedIncidentId(mostCriticalIncident.id)}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-all shadow-md shrink-0 cursor-pointer"
          >
            INSPECT INCIDENT
          </button>
        </div>
      ) : (
        <div className="p-4 sm:p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex items-center justify-between gap-4 font-mono text-xs shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-white text-xs uppercase flex items-center gap-2">
                <span>SAFETY STATE: NOMINAL</span>
                <span className="text-slate-600">•</span>
                <span className="text-emerald-400 font-normal text-[11px]">
                  No active critical hazards
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                Hardware ultrasonic ranging and GPS geofence boundaries
                operating within safe tolerances.
              </span>
            </div>
          </div>

          <span className="text-[11px] text-slate-500 hidden sm:inline">
            AUTONOMOUS GUARD ARMED
          </span>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════
          4. MAIN 8-COLS INCIDENT TIMELINE & 4-COLS INTELLIGENCE WORKSPACE
          ═════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ── LEFT REGION: 8-COLS INCIDENT FEED TIMELINE & SEARCH ── */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* Search, Filter & Severity Toolbar */}
          <div className="p-4 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-wrap items-center justify-between gap-3 text-xs font-mono shadow-sm">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search incident ID, type, coordinate, or description..."
                className="w-full pl-10 pr-8 py-2 bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] rounded-xl text-xs text-white focus:outline-none focus:border-blue-500 placeholder-slate-500 font-mono"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Severity Pill Filters */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {(["ALL", "CRITICAL", "WARNING", "INFO"] as const).map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setFilterSeverity(sev)}
                  className={`px-2.5 py-1.5 rounded-xl font-bold transition-all cursor-pointer border text-[11px] ${
                    filterSeverity === sev
                      ? sev === "CRITICAL"
                        ? "bg-rose-600 text-white border-rose-500"
                        : sev === "WARNING"
                          ? "bg-amber-600 text-white border-amber-500"
                          : sev === "INFO"
                            ? "bg-blue-600 text-white border-blue-500"
                            : "bg-slate-700 text-white border-slate-600"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-slate-400 hover:text-white"
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>

            {/* Status Segmented Filter */}
            <div className="flex items-center p-0.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
              {(["ALL", "ACTIVE", "RESOLVED"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                    filterStatus === st
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Active Filter Chips & Match Count */}
          {(filterSeverity !== "ALL" ||
            filterStatus !== "ALL" ||
            filterType !== "ALL" ||
            searchTerm) && (
            <div className="flex items-center justify-between px-2 text-xs font-mono text-slate-400">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] uppercase">Active Filters:</span>
                {filterSeverity !== "ALL" && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-white text-[10px] flex items-center gap-1">
                    SEVERITY: {filterSeverity}{" "}
                    <button
                      onClick={() => setFilterSeverity("ALL")}
                      className="hover:text-rose-400"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {filterStatus !== "ALL" && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-white text-[10px] flex items-center gap-1">
                    STATUS: {filterStatus}{" "}
                    <button
                      onClick={() => setFilterStatus("ALL")}
                      className="hover:text-rose-400"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {searchTerm && (
                  <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-white text-[10px] flex items-center gap-1">
                    QUERY: &quot;{searchTerm}&quot;{" "}
                    <button
                      onClick={() => setSearchTerm("")}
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
                  setFilterSeverity("ALL");
                  setFilterStatus("ALL");
                  setFilterType("ALL");
                  setSearchTerm("");
                }}
                className="text-[11px] text-blue-400 hover:underline cursor-pointer"
              >
                Clear all filters
              </button>
            </div>
          )}

          {/* Incident Timeline Feed Cards */}
          <div className="flex flex-col gap-3 font-mono text-xs">
            {filteredIncidents.length === 0 ? (
              <div className="py-16 text-center text-slate-400 flex flex-col items-center justify-center gap-2.5 bg-[var(--sys-bg-secondary)] rounded-3xl border border-[var(--sys-border)] shadow-sm">
                <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                <span className="text-sm font-bold text-white uppercase">
                  NO MATCHING INCIDENTS LOCATED
                </span>
                <span className="text-xs text-slate-500 max-w-sm text-center">
                  All active safety telemetry and geofence interlocks are
                  functioning within nominal parameters.
                </span>
              </div>
            ) : (
              filteredIncidents.map((inc) => {
                const isSelected = selectedIncidentId === inc.id;
                const isCrit = inc.severity === "CRITICAL";
                const isWarn = inc.severity === "WARNING";
                const hasAbnormalObstacle =
                  (inc.telemetrySnapshot.obstacleDistanceCm ?? 999) < 20;

                return (
                  <div
                    key={inc.id}
                    onClick={() => setSelectedIncidentId(inc.id)}
                    className={`p-4 sm:p-5 rounded-3xl border transition-all cursor-pointer flex flex-col gap-3 relative ${
                      isSelected
                        ? isCrit
                          ? "bg-rose-950/40 border-rose-500 shadow-md shadow-rose-950/30"
                          : isWarn
                            ? "bg-amber-950/30 border-amber-500 shadow-md shadow-amber-950/20"
                            : "bg-blue-950/30 border-blue-500 shadow-md"
                        : inc.resolved
                          ? "bg-[var(--sys-bg-secondary)]/60 border-[var(--sys-border)] opacity-75 hover:opacity-100 hover:border-slate-600"
                          : isCrit
                            ? "bg-rose-500/10 border-rose-500/30 hover:border-rose-500/60"
                            : isWarn
                              ? "bg-amber-500/10 border-amber-500/30 hover:border-amber-500/60"
                              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600"
                    }`}
                  >
                    {/* Header Row: ID, Severity Badge, Type, Status & Timestamp */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--sys-border)]">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-xs">
                          {inc.id}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            isCrit
                              ? "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                              : isWarn
                                ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                                : "bg-blue-500/20 text-blue-400 border border-blue-500/40"
                          }`}
                        >
                          {inc.severity}
                        </span>
                        <span className="text-[10px] text-slate-400 font-semibold px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                          {inc.type}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <span
                          className={`flex items-center gap-1 font-bold text-[10px] ${
                            inc.resolved
                              ? "text-emerald-400"
                              : isCrit
                                ? "text-rose-400"
                                : "text-amber-400"
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {inc.resolved ? "RESOLVED" : "ACTIVE VIOLATION"}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {new Date(inc.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>

                    {/* Description Text */}
                    <p className="text-xs text-slate-200 leading-relaxed font-sans font-medium">
                      {inc.description}
                    </p>

                    {/* Compact Telemetry Snapshot Metadata Row */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--sys-border)] text-[11px] text-slate-400">
                      <div className="flex flex-wrap items-center gap-4">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyCoords(inc);
                          }}
                          className="flex items-center gap-1 hover:text-white cursor-pointer"
                          title="Click to copy latitude and longitude"
                        >
                          <MapPin className="w-3 h-3 text-blue-400" />
                          <span>
                            {(inc.telemetrySnapshot.lat ?? 0).toFixed(5)},{" "}
                            {(inc.telemetrySnapshot.lon ?? 0).toFixed(5)}
                          </span>
                          {copiedCoordsId === inc.id && (
                            <span className="text-[9px] text-emerald-400 font-bold">
                              (COPIED)
                            </span>
                          )}
                        </button>

                        <div className="flex items-center gap-1">
                          <Activity className="w-3 h-3 text-blue-400" />
                          <span>
                            SPEED:{" "}
                            <strong className="text-white">
                              {(inc.telemetrySnapshot.speedKmh ?? 0).toFixed(1)} km/h
                            </strong>
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <AlertTriangle
                            className={`w-3 h-3 ${hasAbnormalObstacle ? "text-rose-400" : "text-slate-400"}`}
                          />
                          <span>
                            OBSTACLE:{" "}
                            <strong
                              className={
                                hasAbnormalObstacle
                                  ? "text-rose-400 font-bold"
                                  : "text-white"
                              }
                            >
                              {(inc.telemetrySnapshot.obstacleDistanceCm ?? 0).toFixed(
                                1,
                              )}{" "}
                              cm
                            </strong>
                          </span>
                        </div>
                      </div>

                      {/* Quick Resolution Toggle Action */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleResolve(inc.id);
                        }}
                        className="text-[10px] text-blue-400 hover:text-blue-300 font-bold uppercase underline cursor-pointer"
                      >
                        {inc.resolved ? "Mark Active" : "Acknowledge"}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ── RIGHT REGION: 4-COLS INTELLIGENCE, STATS & DETAILS DRAWER ── */}
        <div className="lg:col-span-4 flex flex-col gap-4 font-mono text-xs">
          {/* CARD 1: SELECTED INCIDENT DEEP-DIVE DRAWER */}
          {selectedIncident && (
            <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-3.5">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--sys-border)]">
                <span className="font-bold text-white uppercase flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-blue-400" /> Incident Snapshot
                  Details
                </span>
                <span className="text-[10px] text-slate-400">
                  {selectedIncident.id}
                </span>
              </div>

              {/* Status Header Block */}
              <div
                className={`p-3 rounded-2xl border ${
                  selectedIncident.severity === "CRITICAL"
                    ? "bg-rose-950/40 border-rose-500 text-rose-300"
                    : selectedIncident.severity === "WARNING"
                      ? "bg-amber-950/40 border-amber-500 text-amber-300"
                      : "bg-blue-950/40 border-blue-500 text-blue-300"
                }`}
              >
                <div className="font-bold text-xs">{selectedIncident.type}</div>
                <div className="text-[10px] text-slate-300 mt-0.5">
                  Severity: {selectedIncident.severity} • Status:{" "}
                  {selectedIncident.resolved ? "RESOLVED" : "ACTIVE VIOLATION"}
                </div>
              </div>

              {/* Exact Telemetry Snapshot Breakdown */}
              <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-400">RECORDED TIME:</span>
                  <strong className="text-white">
                    {new Date(selectedIncident.timestamp).toLocaleString()}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">LATITUDE / LONGITUDE:</span>
                  <strong className="text-blue-400">
                    {(selectedIncident.telemetrySnapshot.lat ?? 0).toFixed(6)}°,{" "}
                    {(selectedIncident.telemetrySnapshot.lon ?? 0).toFixed(6)}°
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">VEHICLE SPEED:</span>
                  <strong className="text-white">
                    {(selectedIncident.telemetrySnapshot.speedKmh ?? 0).toFixed(1)}{" "}
                    km/h
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">OBSTACLE DISTANCE:</span>
                  <strong
                    className={
                      (selectedIncident.telemetrySnapshot.obstacleDistanceCm ?? 999) < 20
                        ? "text-rose-400 font-bold"
                        : "text-white"
                    }
                  >
                    {(selectedIncident.telemetrySnapshot.obstacleDistanceCm ?? 0).toFixed(
                      1,
                    )}{" "}
                    cm
                  </strong>
                </div>
                {selectedIncident.resolved && selectedIncident.resolvedAt && (
                  <div className="flex justify-between pt-1 border-t border-[var(--sys-border)]">
                    <span className="text-slate-400">RESOLVED AT:</span>
                    <strong className="text-emerald-400">
                      {selectedIncident.resolvedAt}
                    </strong>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleCopyCoords(selectedIncident)}
                  className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-border)] border border-[var(--sys-border)] text-slate-300 hover:text-white transition-all cursor-pointer text-center font-bold"
                >
                  {copiedCoordsId === selectedIncident.id
                    ? "COPIED GPS"
                    : "COPY GPS"}
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleResolve(selectedIncident.id)}
                  className={`p-2.5 rounded-xl font-bold transition-all cursor-pointer text-center ${
                    selectedIncident.resolved
                      ? "bg-amber-600 hover:bg-amber-500 text-white"
                      : "bg-emerald-600 hover:bg-emerald-500 text-white"
                  }`}
                >
                  {selectedIncident.resolved ? "REOPEN" : "RESOLVE"}
                </button>
              </div>
            </div>
          )}

          {/* CARD 2: CONTEXTUAL INCIDENT INTELLIGENCE (Why This Matters) */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-sm flex flex-col gap-3">
            <span className="font-bold text-white uppercase flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-blue-400" /> Incident Context
              &amp; Policies
            </span>

            <div className="space-y-2.5">
              {Object.entries(INCIDENT_INTELLIGENCE).map(([type, info]) => (
                <div
                  key={type}
                  className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col gap-1"
                >
                  <div className="font-bold text-xs text-blue-300 uppercase">
                    {info.title}
                  </div>
                  <p className="text-[11px] text-slate-400 leading-tight">
                    <strong className="text-slate-300">Trigger:</strong>{" "}
                    {info.triggerCondition}
                  </p>
                  <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                    <strong className="text-emerald-400">Response:</strong>{" "}
                    {info.safetyPolicy}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* CARD 3: CSV AUDIT EXPORT OPTIONS */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-sm flex flex-col gap-3">
            <span className="font-bold text-[var(--sys-text-primary)] uppercase flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-emerald-500" />{" "}
              Compliance Export Tools
            </span>

            <p className="text-[11px] text-[var(--sys-text-secondary)] leading-relaxed font-sans">
              Generate timestamped CSV records formatted for institutional
              compliance audits and safety reporting.
            </p>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleExportCSV("ALL")}
                className="w-full py-2.5 px-3 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-border)] border border-[var(--sys-border)] text-[var(--sys-text-primary)] font-bold text-xs transition-all flex items-center justify-between cursor-pointer"
              >
                <span>EXPORT ALL INCIDENTS ({incidents.length})</span>
                <Download className="w-3.5 h-3.5 text-[var(--sys-accent)]" />
              </button>

              <button
                type="button"
                onClick={() => handleExportCSV("CRITICAL")}
                className="w-full py-2.5 px-3 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-border)] border border-[var(--sys-border)] text-rose-300 hover:text-white font-bold text-xs transition-all flex items-center justify-between cursor-pointer"
              >
                <span>EXPORT CRITICAL ONLY</span>
                <Download className="w-3.5 h-3.5 text-rose-400" />
              </button>

              <button
                type="button"
                onClick={() => handleExportCSV("CURRENT_VIEW")}
                className="w-full py-2.5 px-3 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-border)] border border-[var(--sys-border)] text-blue-300 hover:text-white font-bold text-xs transition-all flex items-center justify-between cursor-pointer"
              >
                <span>EXPORT FILTERED VIEW ({filteredIncidents.length})</span>
                <Download className="w-3.5 h-3.5 text-blue-400" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
