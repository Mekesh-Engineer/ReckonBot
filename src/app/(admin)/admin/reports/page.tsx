"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  FileSpreadsheet,
  Download,
  FileText,
  CheckCircle2,
  Loader2,
  Database,
  Table,
  Radio,
  Clock,
  Activity,
  HardDrive,
  Sparkles,
  Layers,
  Info,
  Check,
  Copy,
  ChevronDown,
  ChevronUp,
  Sliders,
  X,
  ExternalLink,
  ShieldCheck,
  Cpu,
  Zap,
  Compass,
  MapPin,
  RefreshCw,
  FileCode,
} from "lucide-react";
import { useSystemStore } from "@/store/systemStore";
import { useAuthStore } from "@/store/authStore";
import { useAlertStore } from "@/store/alertStore";
import { firestoreService } from "@/services/firestore.service";
import type { TelemetrySnapshot } from "@/shared/types";

// ─── 23-Field Schema Groupings & Metadata ──────────────────────────────────────

interface SchemaField {
  key: string;
  label: string;
  type: "string" | "number" | "boolean";
  unit?: string;
  description: string;
  getValue: (s: TelemetrySnapshot) => string | number;
}

interface SchemaGroup {
  id: string;
  category: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  fields: SchemaField[];
}

const TELEMETRY_SCHEMA_GROUPS: SchemaGroup[] = [
  {
    id: "grp-meta",
    category: "METADATA & IDENTITY",
    icon: Sparkles,
    color: "var(--sys-cyan)",
    fields: [
      {
        key: "Timestamp",
        label: "ISO Timestamp",
        type: "string",
        description: "UTC ISO-8601 acquisition timestamp",
        getValue: (s) => s.timestamp,
      },
      {
        key: "BotID",
        label: "Robot Identifier",
        type: "string",
        description: "Unique hardware chassis/node ID",
        getValue: (s) => s.botId,
      },
    ],
  },
  {
    id: "grp-gps",
    category: "GPS & GEODETIC NAVIGATION (6)",
    icon: Compass,
    color: "var(--sys-cyan)",
    fields: [
      {
        key: "Latitude",
        label: "WGS84 Latitude",
        type: "number",
        unit: "deg",
        description: "Geodetic latitude coordinate",
        getValue: (s) => s.gps.latitude.toFixed(6),
      },
      {
        key: "Longitude",
        label: "WGS84 Longitude",
        type: "number",
        unit: "deg",
        description: "Geodetic longitude coordinate",
        getValue: (s) => s.gps.longitude.toFixed(6),
      },
      {
        key: "Altitude_m",
        label: "Altitude MSL",
        type: "number",
        unit: "m",
        description: "Mean sea level altitude in meters",
        getValue: (s) => s.gps.altitude.toFixed(1),
      },
      {
        key: "Speed_kmh",
        label: "Ground Speed",
        type: "number",
        unit: "km/h",
        description: "GPS ground velocity",
        getValue: (s) => s.gps.speedKmh.toFixed(1),
      },
      {
        key: "Satellites",
        label: "Satellites Locked",
        type: "number",
        description: "Tracked constellation satellites count",
        getValue: (s) => s.gps.satellites,
      },
      {
        key: "HDOP",
        label: "HDOP Precision",
        type: "number",
        description: "Horizontal dilution of precision",
        getValue: (s) => s.gps.hdop.toFixed(2),
      },
    ],
  },
  {
    id: "grp-motion",
    category: "ACTUATION & KINEMATICS (3)",
    icon: Sliders,
    color: "var(--sys-purple)",
    fields: [
      {
        key: "Left_PWM",
        label: "Left Motor PWM",
        type: "number",
        unit: "PWM",
        description: "L298N Channel A ENA duty cycle (0–255)",
        getValue: (s) => s.motors.leftPWM,
      },
      {
        key: "Right_PWM",
        label: "Right Motor PWM",
        type: "number",
        unit: "PWM",
        description: "L298N Channel B ENB duty cycle (0–255)",
        getValue: (s) => s.motors.rightPWM,
      },
      {
        key: "Direction",
        label: "Drive Direction",
        type: "string",
        description: "Current motor directional state",
        getValue: (s) => s.motors.direction,
      },
    ],
  },
  {
    id: "grp-safety",
    category: "SAFETY & SONAR (2)",
    icon: ShieldCheck,
    color: "var(--sys-error)",
    fields: [
      {
        key: "Ultrasonic_cm",
        label: "Obstacle Distance",
        type: "number",
        unit: "cm",
        description: "HC-SR04 sonar echo clearance in cm",
        getValue: (s) => s.ultrasonic.distanceCm.toFixed(1),
      },
      {
        key: "Obstacle_Detected",
        label: "Auto-Brake Flag",
        type: "boolean",
        description: "Critical threshold breach (<20cm)",
        getValue: (s) => (s.ultrasonic.isObstacleDetected ? "YES" : "NO"),
      },
    ],
  },
  {
    id: "grp-env",
    category: "ENVIRONMENT SENSORS (2)",
    icon: Activity,
    color: "var(--sys-success)",
    fields: [
      {
        key: "Temp_C",
        label: "Ambient Temp",
        type: "number",
        unit: "°C",
        description: "DHT ambient temperature",
        getValue: (s) => s.environment.temperatureC.toFixed(1),
      },
      {
        key: "Humidity_pct",
        label: "Relative Humidity",
        type: "number",
        unit: "%",
        description: "DHT relative humidity percentage",
        getValue: (s) => s.environment.humidityPercent.toFixed(1),
      },
    ],
  },
  {
    id: "grp-power",
    category: "POWER & BATTERY (2)",
    icon: Zap,
    color: "var(--sys-amber)",
    fields: [
      {
        key: "Battery_V",
        label: "Pack Voltage",
        type: "number",
        unit: "V",
        description: "3S 18650 Li-ion voltage (9.0V–12.6V)",
        getValue: (s) => s.battery.voltageV.toFixed(2),
      },
      {
        key: "Battery_pct",
        label: "State of Charge",
        type: "number",
        unit: "%",
        description: "Estimated battery capacity percentage",
        getValue: (s) => s.battery.percentEstimate,
      },
    ],
  },
  {
    id: "grp-geofence",
    category: "GEOFENCE INTERLOCKS (3)",
    icon: MapPin,
    color: "var(--sys-warning)",
    fields: [
      {
        key: "Geofence_Inside",
        label: "Quiet Zone Active",
        type: "boolean",
        description: "Vehicle inside restricted quiet boundary",
        getValue: (s) => (s.geofence.insideRestrictedZone ? "YES" : "NO"),
      },
      {
        key: "Nearest_Zone",
        label: "Nearest Zone Name",
        type: "string",
        description: "Target geofence perimeter name",
        getValue: (s) => s.geofence.nearestZoneName,
      },
      {
        key: "Distance_to_Zone_m",
        label: "Distance to Boundary",
        type: "number",
        unit: "m",
        description: "Haversine distance to zone in meters",
        getValue: (s) => s.geofence.distanceToZoneM.toFixed(1),
      },
    ],
  },
  {
    id: "grp-sys",
    category: "SYSTEM DIAGNOSTICS (3)",
    icon: Cpu,
    color: "var(--sys-info)",
    fields: [
      {
        key: "Uptime_ms",
        label: "FreeRTOS Uptime",
        type: "number",
        unit: "ms",
        description: "ESP32 system runtime in milliseconds",
        getValue: (s) => s.system.uptimeMs,
      },
      {
        key: "FreeHeap_bytes",
        label: "Free Heap RAM",
        type: "number",
        unit: "B",
        description: "Available microcontroller RAM bytes",
        getValue: (s) => s.system.freeHeapBytes,
      },
      {
        key: "WiFi_RSSI_dBm",
        label: "Wi-Fi RSSI",
        type: "number",
        unit: "dBm",
        description: "2.4 GHz signal strength in dBm",
        getValue: (s) => s.system.wifiRssiDbm,
      },
    ],
  },
];

export default function AdminReportsPage() {
  const { telemetry, connectionStatus, lastUpdateTimestamp, deviceOnline } =
    useSystemStore();
  const { selectedRobotId } = useAuthStore();
  const { addToast } = useAlertStore();

  // ── Export & Loading State ──
  const [isExportingCSV, setIsExportingCSV] = useState<boolean>(false);
  const [isExportingJSON, setIsExportingJSON] = useState<boolean>(false);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);
  const [exportSummary, setExportSummary] = useState<{
    format: string;
    count: number;
    fields: number;
  } | null>(null);
  const [isSchemaExpanded, setIsSchemaExpanded] = useState<boolean>(false);
  const [previewTab, setPreviewTab] = useState<"CSV" | "JSON">("CSV");
  const [bufferSampleCount, setBufferSampleCount] = useState<number>(0);
  const [isFetchingBuffer, setIsFetchingBuffer] = useState<boolean>(false);

  // ── Fetch Buffer Sample Count On Mount / Periodic Sync ──
  const checkBufferCapacity = useCallback(async () => {
    setIsFetchingBuffer(true);
    try {
      const res = await fetch("/api/bot1/buffer", {
        signal: AbortSignal.timeout(2000),
      });
      if (res.status === 200) {
        const data = await res.json();
        setBufferSampleCount(data.snapshots?.length || (telemetry ? 1 : 0));
      } else {
        setBufferSampleCount(telemetry ? 1 : 0);
      }
    } catch {
      setBufferSampleCount(telemetry ? 1 : 0);
    } finally {
      setIsFetchingBuffer(false);
    }
  }, [telemetry]);

  useEffect(() => {
    checkBufferCapacity();
    const interval = setInterval(checkBufferCapacity, 6000);
    return () => clearInterval(interval);
  }, [checkBufferCapacity]);

  // ── CSV Export Handler (23-Column Normalized Dataset) ──
  const handleExportCSV = useCallback(async () => {
    setIsExportingCSV(true);
    setDownloadSuccess(null);
    setExportSummary(null);

    try {
      let snapshots: TelemetrySnapshot[] = [];

      // 1. Query real historical telemetry from Cloud Firestore
      const firestoreHistory = await firestoreService.queryHistoricalTelemetry(selectedRobotId, 500);
      if (firestoreHistory && firestoreHistory.length > 0) {
        snapshots = firestoreHistory as TelemetrySnapshot[];
      }

      // 2. Fallback to Gateway in-memory circular buffer if Firestore is empty
      if (snapshots.length === 0) {
        const res = await fetch("/api/bot1/buffer", {
          signal: AbortSignal.timeout(3500),
        }).catch(() => null);
        if (res && res.status === 200) {
          const data = await res.json();
          snapshots = data.snapshots || [];
        }
      }

      // 3. Fallback to active live telemetry snapshot
      if (snapshots.length === 0 && telemetry) {
        snapshots = [telemetry];
      }

      if (snapshots.length === 0) {
        addToast({
          title: "NO TELEMETRY AVAILABLE",
          message:
            "Unable to export. Connect the vehicle or wait for incoming telemetry frames.",
          severity: "warning",
        });
        setIsExportingCSV(false);
        return;
      }

      const headers = [
        "Timestamp",
        "BotID",
        "Latitude",
        "Longitude",
        "Altitude_m",
        "Speed_kmh",
        "Satellites",
        "HDOP",
        "Left_PWM",
        "Right_PWM",
        "Direction",
        "Ultrasonic_cm",
        "Obstacle_Detected",
        "Temp_C",
        "Humidity_pct",
        "Battery_V",
        "Battery_pct",
        "Geofence_Inside",
        "Nearest_Zone",
        "Distance_to_Zone_m",
        "Uptime_ms",
        "FreeHeap_bytes",
        "WiFi_RSSI_dBm",
      ].join(",");

      const rows = snapshots.map((s) =>
        [
          s.timestamp,
          s.botId,
          s.gps.latitude,
          s.gps.longitude,
          s.gps.altitude,
          s.gps.speedKmh,
          s.gps.satellites,
          s.gps.hdop,
          s.motors.leftPWM,
          s.motors.rightPWM,
          s.motors.direction,
          s.ultrasonic.distanceCm,
          s.ultrasonic.isObstacleDetected ? "YES" : "NO",
          s.environment.temperatureC,
          s.environment.humidityPercent,
          s.battery.voltageV,
          s.battery.percentEstimate,
          s.geofence.insideRestrictedZone ? "YES" : "NO",
          `"${(s.geofence.nearestZoneName || "").replace(/"/g, '""')}"`,
          s.geofence.distanceToZoneM,
          s.system.uptimeMs,
          s.system.freeHeapBytes,
          s.system.wifiRssiDbm,
        ].join(","),
      );

      const csvContent = [headers, ...rows].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `reckonbot-telemetry-dataset-${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      const msg = `✓ CSV Dataset Exported: ${snapshots.length} time-series sample(s) across 23 channels.`;
      setDownloadSuccess(msg);
      setExportSummary({
        format: "CSV Dataset",
        count: snapshots.length,
        fields: 23,
      });

      addToast({
        title: "CSV DATASET EXPORTED",
        message: `Successfully compiled ${snapshots.length} telemetry records for Pandas / MATLAB / Excel.`,
        severity: "success",
      });
    } catch (e) {
      console.error("CSV Export Error:", e);
      addToast({
        title: "EXPORT FAILED",
        message: "Could not generate CSV dataset from hardware buffer.",
        severity: "critical",
      });
    } finally {
      setIsExportingCSV(false);
    }
  }, [telemetry, addToast, selectedRobotId]);

  // ── JSON Export Handler (Full Structured Snapshot) ──
  const handleExportJSON = useCallback(async () => {
    setIsExportingJSON(true);
    setDownloadSuccess(null);
    setExportSummary(null);

    try {
      let snapshots: TelemetrySnapshot[] = [];

      // 1. Query real historical telemetry from Cloud Firestore
      const firestoreHistory = await firestoreService.queryHistoricalTelemetry(selectedRobotId, 500);
      if (firestoreHistory && firestoreHistory.length > 0) {
        snapshots = firestoreHistory as TelemetrySnapshot[];
      }

      // 2. Fallback to Gateway buffer
      if (snapshots.length === 0) {
        const res = await fetch("/api/bot1/buffer", {
          signal: AbortSignal.timeout(3500),
        }).catch(() => null);
        if (res && res.status === 200) {
          const data = await res.json();
          snapshots = data.snapshots || [];
        }
      }

      if (snapshots.length === 0 && telemetry) {
        snapshots = [telemetry];
      }

      const sampleList = snapshots;
      if (sampleList.length === 0) {
        addToast({
          title: "NO TELEMETRY AVAILABLE",
          message:
            "Unable to export. Connect the vehicle or wait for incoming telemetry frames.",
          severity: "warning",
        });
        setIsExportingJSON(false);
        return;
      }

      const dossier = {
        project: "ReckonBot V2X Robotics Platform",
        exportedAt: new Date().toISOString(),
        robotId: selectedRobotId,
        complianceStandard: "ISO 26262 / V2X Telematics Standard",
        totalSamples: sampleList.length || 1,
        liveTelemetry: telemetry,
        bufferHistory: sampleList,
      };

      const jsonStr = JSON.stringify(dossier, null, 2);
      const blob = new Blob([jsonStr], {
        type: "application/json;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `reckonbot-compliance-dossier-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      const msg = `✓ JSON Safety Dossier Exported: ${dossier.totalSamples} structured record(s).`;
      setDownloadSuccess(msg);
      setExportSummary({
        format: "JSON Safety Dossier",
        count: dossier.totalSamples,
        fields: 23,
      });

      addToast({
        title: "JSON DOSSIER GENERATED",
        message: `Successfully compiled compliance archive with hardware state & buffer history.`,
        severity: "success",
      });
    } catch (e) {
      console.error("JSON Export Error:", e);
      addToast({
        title: "EXPORT FAILED",
        message: "Could not compile JSON safety dossier.",
        severity: "critical",
      });
    } finally {
      setIsExportingJSON(false);
    }
  }, [telemetry, selectedRobotId, addToast]);

  // ── Active Telemetry Link State ──
  const isTelemetryOnline = Boolean(
    deviceOnline && connectionStatus === "connected" && telemetry,
  );

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto w-full font-sans pb-12 select-none">
      {/* ═════════════════════════════════════════════════════════════════════
          1. TELEMETRY INTELLIGENCE COMMAND HEADER
          ═════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center shadow-sm">
            <FileSpreadsheet className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold font-mono text-[var(--sys-text-primary)] uppercase tracking-tight">
                Telemetry Intelligence &amp; Reporting Center
              </h1>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 uppercase">
                {selectedRobotId} // EVIDENCE LOG
              </span>
            </div>
            <p className="text-xs text-[var(--sys-text-secondary)] font-mono flex items-center gap-2 mt-0.5">
              <span>Time-Series Ingestion</span>
              <span className="text-slate-600">•</span>
              <span>Ring Buffer Export</span>
              <span className="text-slate-600">•</span>
              <span
                className={`font-bold flex items-center gap-1 ${
                  isTelemetryOnline ? "text-emerald-400" : "text-slate-400"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isTelemetryOnline
                      ? "bg-emerald-400 animate-ping"
                      : "bg-slate-500"
                  }`}
                />
                {isTelemetryOnline
                  ? "TELEMETRY ONLINE (10Hz)"
                  : "TELEMETRY OFFLINE"}
              </span>
            </p>
          </div>
        </div>

        {/* Quick Refresh Action */}
        <div className="flex items-center gap-2 font-mono text-xs">
          <button
            type="button"
            onClick={checkBufferCapacity}
            disabled={isFetchingBuffer}
            className="px-3 py-2 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-border)] border border-[var(--sys-border)] text-slate-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
            title="Refresh ring buffer sample capacity"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isFetchingBuffer ? "animate-spin text-blue-400" : ""}`}
            />
            <span>{isFetchingBuffer ? "SYNCING..." : "SYNC BUFFER"}</span>
          </button>
        </div>
      </div>

      {/* Export Confirmation Success Toast Banner */}
      {downloadSuccess && (
        <div className="p-4 rounded-3xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-300 font-mono text-xs flex flex-wrap items-center justify-between gap-3 animate-fadeIn shadow-xl">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <strong className="text-white text-xs">{downloadSuccess}</strong>
              <div className="text-[11px] text-emerald-400 mt-0.5">
                Ready for import into Pandas, MATLAB, Python, Excel, or
                compliance audits.
              </div>
            </div>
          </div>

          <button
            onClick={() => setDownloadSuccess(null)}
            className="text-emerald-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════
          2. DATA AVAILABILITY COMMAND BAR (4 Clickable Data Summary KPI Blocks)
          ═════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
        {/* Metric 1: Telemetry State */}
        <div className="p-4 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col justify-between gap-1 shadow-sm">
          <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-between">
            <span>DATA STREAM</span>
            <Radio className="w-3.5 h-3.5 text-blue-400" />
          </span>
          <div
            className={`text-lg sm:text-xl font-bold tracking-tight ${
              isTelemetryOnline ? "text-emerald-400" : "text-slate-300"
            }`}
          >
            {isTelemetryOnline ? "CONNECTED" : "DISCONNECTED"}
          </div>
          <span className="text-[10px] text-slate-500">
            {lastUpdateTimestamp
              ? new Date(lastUpdateTimestamp).toLocaleTimeString()
              : "No frame received"}
          </span>
        </div>

        {/* Metric 2: Buffer Samples */}
        <div className="p-4 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col justify-between gap-1 shadow-sm">
          <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-between">
            <span>BUFFER SAMPLES</span>
            <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {bufferSampleCount.toString().padStart(2, "0")}
          </div>
          <span className="text-[10px] text-slate-500">
            {bufferSampleCount > 1
              ? "Hardware ring buffer"
              : "Active live snapshot"}
          </span>
        </div>

        {/* Metric 3: Data Channels */}
        <div className="p-4 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col justify-between gap-1 shadow-sm">
          <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-between">
            <span>DATA CHANNELS</span>
            <Table className="w-3.5 h-3.5 text-indigo-400" />
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-indigo-400 tracking-tight">
            23
          </div>
          <span className="text-[10px] text-slate-500">
            Normalized CSV Schema
          </span>
        </div>

        {/* Metric 4: Export Formats */}
        <div className="p-4 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col justify-between gap-1 shadow-sm">
          <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-between">
            <span>EXPORT FORMATS</span>
            <Database className="w-3.5 h-3.5 text-blue-400" />
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-blue-400 tracking-tight">
            02
          </div>
          <span className="text-[10px] text-slate-500">
            CSV Dataset &bull; JSON Dossier
          </span>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════
          3. EXPORT CENTER (Two Dedicated Report-Generation Modules)
          ═════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 font-mono text-xs">
        {/* ── MODULE 01: RAW TIME-SERIES CSV DATASET ── */}
        <div className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col justify-between gap-5 shadow-xl relative overflow-hidden">
          <div className="flex flex-col gap-3.5">
            {/* Module Header */}
            <div className="flex items-start justify-between pb-3 border-b border-[var(--sys-border)]">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 shrink-0">
                  <Table className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 uppercase">
                    FORMAT: CSV DATASET
                  </span>
                  <h2 className="text-sm font-bold text-white uppercase mt-1">
                    Raw Telemetry Time-Series Dataset
                  </h2>
                </div>
              </div>

              <span className="text-emerald-400 font-bold text-xs bg-emerald-950/40 border border-emerald-500/30 px-2.5 py-1 rounded-xl">
                23 CHANNELS
              </span>
            </div>

            {/* Description */}
            <p className="text-xs text-slate-300 font-sans leading-relaxed">
              Full 23-column normalized time-series data covering GPS
              coordinates, dual motor PWM duty cycles, HC-SR04 sonar distances,
              DHT environment metrics, and Wi-Fi RSSI.
            </p>

            {/* Target Tool Best-For Tags */}
            <div className="space-y-1.5 pt-1">
              <div className="text-[10px] uppercase font-bold text-slate-400">
                Target Analytics Workflows:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Python / Pandas",
                  "MATLAB",
                  "Jupyter Notebooks",
                  "Excel / Sheets",
                  "ML Model Training",
                ].map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-slate-300 text-[10px]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Export Action Button */}
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={isExportingCSV || (!telemetry && bufferSampleCount === 0)}
            className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-emerald-950/50 transition-all cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2 active:scale-98"
          >
            {isExportingCSV ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <Download className="w-4 h-4 text-white" />
            )}
            <span>
              {isExportingCSV
                ? "SERIALIZING & COMPILING CSV..."
                : `EXPORT CSV DATASET (${bufferSampleCount} SAMPLES)`}
            </span>
          </button>
        </div>

        {/* ── MODULE 02: SAFETY COMPLIANCE JSON DOSSIER ── */}
        <div className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col justify-between gap-5 shadow-xl relative overflow-hidden">
          <div className="flex flex-col gap-3.5">
            {/* Module Header */}
            <div className="flex items-start justify-between pb-3 border-b border-[var(--sys-border)]">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-blue-500/15 border border-blue-500/30 text-blue-400 shrink-0">
                  <Database className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/30 text-blue-400 uppercase">
                    FORMAT: JSON DOSSIER
                  </span>
                  <h2 className="text-sm font-bold text-white uppercase mt-1">
                    JSON Safety Compliance Dossier
                  </h2>
                </div>
              </div>

              <span className="text-blue-400 font-bold text-xs bg-blue-950/40 border border-blue-500/30 px-2.5 py-1 rounded-xl">
                STRUCTURED
              </span>
            </div>

            {/* Description */}
            <p className="text-xs text-slate-300 font-sans leading-relaxed">
              Hierarchical JSON archive containing robot identity, hardware
              health status, circular buffer history, geofence interlock states,
              and system diagnostics.
            </p>

            {/* Target Tool Best-For Tags */}
            <div className="space-y-1.5 pt-1">
              <div className="text-[10px] uppercase font-bold text-slate-400">
                Target Integration Workflows:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "REST / WebSocket APIs",
                  "Cloud Firestore Sync",
                  "Institutional Auditing",
                  "Software Integration",
                ].map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-slate-300 text-[10px]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Export Action Button */}
          <button
            type="button"
            onClick={handleExportJSON}
            disabled={
              isExportingJSON || (!telemetry && bufferSampleCount === 0)
            }
            className="w-full py-3.5 px-4 rounded-2xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs shadow-lg shadow-blue-950/50 transition-all cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2 active:scale-98"
          >
            {isExportingJSON ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <Download className="w-4 h-4 text-white" />
            )}
            <span>
              {isExportingJSON
                ? "GENERATING SAFETY DOSSIER..."
                : "EXPORT JSON SAFETY DOSSIER"}
            </span>
          </button>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════
          4. 23-CHANNEL TELEMETRY SCHEMA EXPLORER (Grouped & Collapsible)
          ═════════════════════════════════════════════════════════════════ */}
      <div className="p-5 sm:p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl font-mono text-xs flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--sys-border)]">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-400" />
            <span className="font-bold text-white uppercase tracking-wider">
              23-Channel Telemetry Dataset Schema
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsSchemaExpanded(!isSchemaExpanded)}
            className="flex items-center gap-1 text-[11px] font-bold text-blue-400 hover:text-blue-300 cursor-pointer"
          >
            <span>
              {isSchemaExpanded ? "COLLAPSE ALL" : "EXPAND ALL GROUPS"}
            </span>
            {isSchemaExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Schema Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {TELEMETRY_SCHEMA_GROUPS.map((group) => {
            const Icon = group.icon;

            return (
              <div
                key={group.id}
                className="p-3.5 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="flex items-center gap-2 pb-2 border-b border-[var(--sys-border)]">
                    <Icon className="w-3.5 h-3.5 text-blue-400" />
                    <span className="text-[10px] font-bold uppercase text-white tracking-wider">
                      {group.category}
                    </span>
                  </div>

                  <div className="space-y-1.5 mt-2">
                    {group.fields.map((field) => {
                      const liveVal = telemetry
                        ? field.getValue(telemetry)
                        : "N/A";

                      return (
                        <div
                          key={field.key}
                          className="flex justify-between items-center text-[10px]"
                        >
                          <span className="text-slate-400">{field.key}:</span>
                          <strong className="text-slate-200">{liveVal}</strong>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="text-[9px] text-slate-500 pt-1 border-t border-[var(--sys-border)]">
                  {group.fields.length} field(s) exported
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════
          5. FORMAT COMPARISON & EVIDENCE GENERATION SUMMARY
          ═════════════════════════════════════════════════════════════════ */}
      <div className="p-5 sm:p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-sm font-mono text-xs flex flex-col gap-3.5">
        <span className="font-bold text-white uppercase flex items-center gap-2">
          <Info className="w-4 h-4 text-blue-400" /> Export Format
          Specifications &amp; Utility Matrix
        </span>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] space-y-1.5">
            <div className="text-emerald-400 font-bold text-xs uppercase flex items-center gap-1.5">
              <Table className="w-3.5 h-3.5" /> CSV Time-Series File Format
            </div>
            <p className="text-[11px] text-slate-300 font-sans leading-relaxed">
              Standard comma-separated table structured with a header row
              followed by individual 500ms telemetry samples. Formatted for
              statistical analysis, speed trend graphs, obstacle auto-brake
              timestamps, and battery voltage degradation modeling.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] space-y-1.5">
            <div className="text-blue-400 font-bold text-xs uppercase flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" /> JSON Compliance Dossier
              Format
            </div>
            <p className="text-[11px] text-slate-300 font-sans leading-relaxed">
              Nested document object containing metadata, current active
              telemetry snapshot, and a complete chronological array of buffered
              samples. Ideal for archiving in document stores, sending to
              verification APIs, or post-incident analysis.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
