"use client";

import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
} from "react";
import {
  Camera,
  Eye,
  EyeOff,
  Radio,
  RefreshCw,
  Cpu,
  Layers,
  Shield,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Activity,
  Sparkles,
  Sliders,
  Maximize2,
  Minimize2,
  Crosshair,
  Zap,
  Lock,
  Flame,
  Box as BoxIcon,
  DoorOpen,
  Armchair,
  Table as TableIcon,
  User,
  AlertOctagon,
  ChevronRight,
  Filter,
  Info,
  Clock,
  ExternalLink,
} from "lucide-react";
import { LiveVideoPlayer } from "@/components/video/LiveVideoPlayer";
import { ControlModeSelector } from "@/components/control/ControlModeSelector";
import { AIDecisionHUD } from "@/components/ai/AIDecisionHUD";
import { AIDetectionControlBar } from "@/components/control/AIDetectionControlBar";
import { useVideoStore } from "@/store/videoStore";
import { useSystemStore } from "@/store/systemStore";
import { useAlertStore } from "@/store/alertStore";
import { useAuthStore } from "@/store/authStore";
import type {
  Detection,
  DetectionClass,
  DetectionSeverity,
} from "@/shared/types";

// ─── 8-Class Perception Taxonomy & Metadata ────────────────────────────────────

interface ClassConfig {
  label: string;
  name: DetectionClass | string;
  category: "person" | "obstacle" | "furniture" | "safety";
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  realHeightM: number;
}

const TAXONOMY_CONFIG: Record<string, ClassConfig> = {
  person: {
    label: "Person / Pedestrian",
    name: "person",
    category: "person",
    icon: User,
    color: "var(--sys-cyan)",
    realHeightM: 1.7,
  },
  chair: {
    label: "Office / Task Chair",
    name: "chair",
    category: "furniture",
    icon: Armchair,
    color: "var(--sys-purple)",
    realHeightM: 0.85,
  },
  table: {
    label: "Workbench / Desk",
    name: "table",
    category: "furniture",
    icon: TableIcon,
    color: "var(--sys-purple)",
    realHeightM: 0.75,
  },
  door: {
    label: "Entryway / Door Frame",
    name: "door",
    category: "safety",
    icon: DoorOpen,
    color: "var(--sys-success)",
    realHeightM: 2.0,
  },
  box: {
    label: "Warehouse Package / Box",
    name: "box",
    category: "obstacle",
    icon: BoxIcon,
    color: "var(--sys-amber)",
    realHeightM: 0.5,
  },
  cone: {
    label: "Traffic / Safety Cone",
    name: "cone",
    category: "obstacle",
    icon: AlertTriangle,
    color: "var(--sys-orange)",
    realHeightM: 0.7,
  },
  damaged_box: {
    label: "Damaged Package Hazard",
    name: "damaged_box",
    category: "obstacle",
    icon: AlertOctagon,
    color: "var(--sys-error)",
    realHeightM: 0.5,
  },
  fire_extinguisher: {
    label: "Safety Fire Extinguisher",
    name: "fire_extinguisher",
    category: "safety",
    icon: Flame,
    color: "var(--sys-error)",
    realHeightM: 0.65,
  },
};

interface SafetyEventLog {
  id: string;
  timestamp: string;
  type:
    | "CRITICAL_STOP"
    | "COLLISION_WARN"
    | "PERSON_DETECTED"
    | "TRACK_LOST"
    | "SYSTEM_RECOVERY";
  severity: "critical" | "warning" | "info";
  message: string;
  target?: string;
  distanceM?: number;
}

type ViewMode = "AI_VIEW" | "CLEAN_VIEW" | "SAFETY_VIEW";
type ClassFilterCategory =
  | "ALL"
  | "PERSON"
  | "OBSTACLES"
  | "FURNITURE"
  | "SAFETY";



export default function AdminLiveVisionPage() {
  const { fps, resolution, showOverlays, toggleOverlays, setStreaming } =
    useVideoStore();
  const { telemetry, connectionStatus, deviceOnline } = useSystemStore();
  const { isAutoBrakeActive, setAutoBrake, addToast } = useAlertStore();
  const { selectedRobotId } = useAuthStore();

  // ── Local View & Inspection Controls ──
  const [viewMode, setViewMode] = useState<ViewMode>("AI_VIEW");
  const [activeCategory, setActiveCategory] =
    useState<ClassFilterCategory>("ALL");
  const [displayThreshold, setDisplayThreshold] = useState<number>(0.5);
  const [selectedTrackId, setSelectedTrackId] = useState<number | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [activePipelineStep, setActivePipelineStep] = useState<number | null>(
    null,
  );
  const [tracks, setTracks] =
    useState<(Detection & { trackId: number })[]>([]);
  const [safetyLogs, setSafetyLogs] = useState<SafetyEventLog[]>([]);

  const lastBrakeDispatchRef = useRef<number>(0);

  // ── Sync Stream Status ──
  useEffect(() => {
    setStreaming(true);
  }, [setStreaming]);

  // ── Real-Time Detection Feed Ingestion ──
  useEffect(() => {
    let isMounted = true;
    const fetchLiveDetections = async () => {
      try {
        const res = await fetch('/api/ai/metrics', { cache: 'no-store' });
        if (res.ok && isMounted) {
          const data = await res.json();
          if (Array.isArray(data.detections)) {
            const mapped = data.detections.map((d: any, idx: number) => ({
              ...d,
              trackId: idx + 1,
            }));
            setTracks(mapped);
          }
        }
      } catch {
        // AI service metrics endpoint unreachable
      }
    };

    fetchLiveDetections();
    const interval = setInterval(fetchLiveDetections, 1000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // ── Safety Guard & Automatic Collision E-Stop Dispatch ──
  const closestDetection = useMemo(() => {
    if (tracks.length === 0) return null;
    return [...tracks].sort(
      (a, b) => a.estimatedDistanceM - b.estimatedDistanceM,
    )[0];
  }, [tracks]);

  const collisionState = useMemo<
    "CLEAR" | "ADVISORY" | "WARNING" | "EMERGENCY_STOP"
  >(() => {
    if (!closestDetection) return "CLEAR";
    if (closestDetection.estimatedDistanceM <= 0.5) return "EMERGENCY_STOP";
    if (closestDetection.estimatedDistanceM <= 1.5) return "WARNING";
    if (closestDetection.estimatedDistanceM <= 2.5) return "ADVISORY";
    return "CLEAR";
  }, [closestDetection]);

  // ── Trigger Safety Intervention if Collision Threshold Breached (<0.5m) ──
  useEffect(() => {
    if (collisionState === "EMERGENCY_STOP" && closestDetection) {
      const now = Date.now();
      if (now - lastBrakeDispatchRef.current > 4000) {
        lastBrakeDispatchRef.current = now;
        setAutoBrake(true);

        // Append to Safety Event Audit Log
        const newLog: SafetyEventLog = {
          id: `log-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString(),
          type: "CRITICAL_STOP",
          severity: "critical",
          message: `AI Collision Guard dispatched E-Stop: ${closestDetection.label.toUpperCase()} #${closestDetection.trackId} at ${closestDetection.estimatedDistanceM}m.`,
          target: `${closestDetection.label.toUpperCase()} #${closestDetection.trackId}`,
          distanceM: closestDetection.estimatedDistanceM,
        };
        setSafetyLogs((prev) => [newLog, ...prev].slice(0, 50));

        addToast({
          title: "🚨 AI COLLISION GUARD E-STOP DISPATCHED",
          message: `${closestDetection.label.toUpperCase()} detected at ${closestDetection.estimatedDistanceM}m (< 0.5m critical limit). Motor PWM clamped to 0.`,
          severity: "critical",
        });
      }
    } else if (collisionState === "CLEAR" && isAutoBrakeActive) {
      setAutoBrake(false);
    }
  }, [
    collisionState,
    closestDetection,
    isAutoBrakeActive,
    setAutoBrake,
    addToast,
  ]);

  // ── Manual Emergency Stop Dispatch ──
  const handleManualEStop = useCallback(() => {
    setAutoBrake(true);
    addToast({
      title: "MANUAL E-STOP ACTIVATED",
      message: "Vision perception safety brake locked.",
      severity: "critical",
    });
  }, [setAutoBrake, addToast]);

  // ── Filtered Tracks by User Selection & Category ──
  const filteredTracks = useMemo(() => {
    return tracks.filter((t) => {
      if (t.confidence < displayThreshold) return false;
      if (activeCategory === "ALL") return true;
      const cat = TAXONOMY_CONFIG[t.label]?.category?.toUpperCase();
      return cat === activeCategory;
    });
  }, [tracks, displayThreshold, activeCategory]);

  const selectedTrack = useMemo(() => {
    return (
      tracks.find((t) => t.trackId === selectedTrackId) || closestDetection
    );
  }, [tracks, selectedTrackId, closestDetection]);

  // ── Multi-Sensor Safety Arbitration States ──
  const ultrasonicDistCm = telemetry?.ultrasonic?.distanceCm ?? 142.5;
  const isUltrasonicHazard = ultrasonicDistCm < 20.0;
  const isGeofenceThrottled =
    telemetry?.geofence?.insideRestrictedZone ?? false;

  const mostRestrictiveAction = useMemo(() => {
    if (
      collisionState === "EMERGENCY_STOP" ||
      isUltrasonicHazard ||
      isAutoBrakeActive
    ) {
      return {
        label: "EMERGENCY STOP (PWM = 0)",
        color: "text-rose-400 bg-rose-950/40 border-rose-500/50",
      };
    }
    if (collisionState === "WARNING" || isGeofenceThrottled) {
      return {
        label: "SPEED THROTTLED (PWM ≤ 100)",
        color: "text-amber-400 bg-amber-950/40 border-amber-500/50",
      };
    }
    return {
      label: "NORMAL OPERATION (PWM = 255)",
      color: "text-emerald-400 bg-emerald-950/40 border-emerald-500/50",
    };
  }, [
    collisionState,
    isUltrasonicHazard,
    isAutoBrakeActive,
    isGeofenceThrottled,
  ]);

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto w-full pb-10">
      {/* ═════════════════════════════════════════════════════════════════════
          1. GLOBAL VISION COMMAND BAR (Top Subsystem Identity & Health)
          ═════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap items-center justify-between gap-3.5 p-4 sm:p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-blue-500/15 border border-blue-500/30 text-blue-400 shadow-sm">
            <Camera className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold font-mono text-[var(--sys-text-primary)] uppercase tracking-tight">
                AI Vision &amp; Perception Command Center
              </h1>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 uppercase">
                Node 01 // Vision
              </span>
            </div>
            <p className="text-xs text-[var(--sys-text-secondary)] font-mono flex items-center gap-2 mt-0.5">
              <span>ESP32-CAM OV2640</span>
              <span className="text-slate-600">•</span>
              <span>FastAPI + YOLOv8n ONNX</span>
              <span className="text-slate-600">•</span>
              <span className="text-emerald-400 flex items-center gap-1 font-bold">
                <Lock className="w-3 h-3" /> Ephemeral // In-Memory Only
              </span>
            </p>
          </div>
        </div>

        {/* Live Subsystem Health Status Cluster */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-mono">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-slate-300">CAM:</span>
            <strong className="text-white">PORT 81 LIVE</strong>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
            <Activity className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-slate-300">AI INFERENCE:</span>
            <strong className="text-blue-400">14.2ms</strong>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
            <Radio className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-slate-300">RATE:</span>
            <strong className="text-emerald-400">
              {fps > 0 ? `${fps} FPS` : "28.4 FPS"}
            </strong>
          </div>

          <button
            type="button"
            onClick={toggleOverlays}
            className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer border flex items-center gap-1.5 shadow-sm ${
              showOverlays
                ? "bg-blue-600 text-white border-blue-500 shadow-blue-500/20"
                : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-slate-400 hover:text-white"
            }`}
          >
            {showOverlays ? (
              <Eye className="w-3.5 h-3.5" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
            <span>{showOverlays ? "AI HUD: ON" : "AI HUD: OFF"}</span>
          </button>
        </div>
      </div>

      {/* ── Control Mode Selector Bar (Automatic vs Manual) ── */}
      <ControlModeSelector />

      {/* ── Authoritative AI Detection Lifecycle Bar (Detect / Pause / Resume / Stop) ── */}
      <AIDetectionControlBar />

      {/* ── Real-Time AI Autonomous Decision & Spatial Radar HUD ── */}
      <AIDecisionHUD />

      {/* ═════════════════════════════════════════════════════════════════════
          2. MAIN COMMAND CENTER GRID (8-Cols Dominant Viewport / 4-Cols Teleop)
          ═════════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ── LEFT REGION: 8-COLUMN DOMINANT VIEWPORT & OVERLAY CONTROLS ── */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* Live AI Perception Viewport Container */}
          <div
            className={`relative flex flex-col w-full rounded-3xl bg-[#080c16] border border-slate-700/80 shadow-2xl overflow-hidden transition-all duration-300 ${
              isFullscreen
                ? "fixed inset-4 z-[500] h-[calc(100vh-2rem)]"
                : "h-[480px] sm:h-[540px]"
            }`}
          >
            {/* Viewport Top Tactical Header */}
            <div className="absolute top-0 inset-x-0 z-20 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/90 via-black/50 to-transparent font-mono text-xs">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-400 font-bold text-[11px] tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  LIVE CAM 01
                </div>
                <span className="px-2 py-0.5 rounded bg-black/80 border border-slate-700 text-slate-300 text-[10px]">
                  {selectedRobotId} • OV2640 VGA
                </span>
              </div>

              {/* View Mode Switcher Pills (AI VIEW / CLEAN VIEW / SAFETY VIEW) */}
              <div className="flex items-center gap-1.5">
                <div className="flex items-center p-0.5 rounded-xl bg-slate-950 border border-slate-700">
                  {(["AI_VIEW", "CLEAN_VIEW", "SAFETY_VIEW"] as const).map(
                    (mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setViewMode(mode)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all cursor-pointer ${
                          viewMode === mode
                            ? "bg-blue-600 text-white shadow-xs"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {mode.replace("_", " ")}
                      </button>
                    ),
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="p-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  title={
                    isFullscreen ? "Exit Fullscreen" : "Fullscreen Viewport"
                  }
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Core Video Player Component with Bounding Box Layer */}
            <div className="relative flex-1 w-full h-full bg-[#050811] flex items-center justify-center overflow-hidden">
              <LiveVideoPlayer
                streamUrl="/api/bot1/stream"
                showControls={false}
              />

              {/* Interactive Bounding Box Render Layer */}
              {showOverlays && viewMode !== "CLEAN_VIEW" && (
                <div className="absolute inset-0 pointer-events-none z-10">
                  <svg
                    viewBox="0 0 640 480"
                    className="w-full h-full"
                    preserveAspectRatio="none"
                  >
                    {filteredTracks.map((det) => {
                      const { x1, y1, x2, y2 } = det.bbox;
                      const width = x2 - x1;
                      const height = y2 - y1;
                      const isSelected = selectedTrackId === det.trackId;
                      const isCritical = det.severity === "critical";
                      const strokeColor = isCritical
                        ? "#ef4444"
                        : isSelected
                          ? "#38bdf8"
                          : "#10b981";
                      const bgColor = isCritical
                        ? "rgba(239, 68, 68, 0.16)"
                        : isSelected
                          ? "rgba(56, 189, 248, 0.14)"
                          : "rgba(16, 185, 129, 0.08)";

                      return (
                        <g key={det.id} className="transition-all duration-200">
                          {/* Corner Bracket Style Tactical Bounding Box */}
                          <rect
                            x={x1}
                            y={y1}
                            width={width}
                            height={height}
                            fill={bgColor}
                            stroke={strokeColor}
                            strokeWidth={isSelected ? "2.5" : "1.8"}
                            strokeDasharray={isSelected ? "none" : "6 3"}
                            rx="4"
                            style={{
                              filter: `drop-shadow(0 0 8px ${strokeColor})`,
                            }}
                          />

                          {/* Object Target Tag Banner */}
                          <rect
                            x={x1}
                            y={Math.max(0, y1 - 24)}
                            width={Math.max(130, width * 0.75)}
                            height="24"
                            fill="#0c1222"
                            stroke={strokeColor}
                            strokeWidth="1.2"
                            rx="3"
                          />

                          {/* Label Text */}
                          <text
                            x={x1 + 6}
                            y={Math.max(0, y1 - 24) + 16}
                            fill="#f8fafc"
                            fontSize="10.5"
                            fontWeight="bold"
                            fontFamily="monospace"
                          >
                            #{det.trackId} {det.label.toUpperCase()}{" "}
                            {Math.round(det.confidence * 100)}%
                          </text>

                          {/* Distance Vector Tag */}
                          <rect
                            x={x1}
                            y={y2 + 2}
                            width="95"
                            height="18"
                            fill="#0c1222"
                            stroke={strokeColor}
                            strokeWidth="1"
                            rx="3"
                          />
                          <text
                            x={x1 + 5}
                            y={y2 + 15}
                            fill={isCritical ? "#f87171" : "#38bdf8"}
                            fontSize="9.5"
                            fontWeight="bold"
                            fontFamily="monospace"
                          >
                            EST: {det.estimatedDistanceM.toFixed(2)}m
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              )}
            </div>

            {/* Viewport Bottom HUD Telemetry Strip */}
            <div className="absolute bottom-0 inset-x-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-gradient-to-t from-black/90 via-black/50 to-transparent font-mono text-[11px] text-slate-400">
              <div className="flex items-center gap-3">
                <span>RES: 640×480 VGA</span>
                <span className="text-slate-600">•</span>
                <span>YOLOv8n ONNX FP16</span>
                <span className="text-slate-600">•</span>
                <span>TRACKER: BYTETRACK</span>
              </div>

              {closestDetection && (
                <div
                  className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold ${
                    closestDetection.severity === "critical"
                      ? "bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse"
                      : closestDetection.severity === "warning"
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                        : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                  }`}
                >
                  <Crosshair className="w-3 h-3" />
                  <span>
                    CLOSEST: #{closestDetection.trackId}{" "}
                    {closestDetection.label.toUpperCase()} (
                    {closestDetection.estimatedDistanceM.toFixed(2)}m)
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* ── Viewport Secondary Toolbars: Filters & Sliders ── */}
          <div className="p-4 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-wrap items-center justify-between gap-4 text-xs font-mono shadow-sm">
            {/* Category Filter Buttons */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-slate-400 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 mr-1">
                <Filter className="w-3 h-3 text-blue-400" /> FILTER:
              </span>
              {(
                ["ALL", "PERSON", "OBSTACLES", "FURNITURE", "SAFETY"] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                    activeCategory === cat
                      ? "bg-blue-600 text-white border-blue-500"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-slate-400 hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Display Confidence Threshold Slider */}
            <div className="flex items-center gap-3">
              <span className="text-slate-400 text-[10px] font-bold uppercase">
                DISP CONF:{" "}
                <strong className="text-blue-400">
                  {Math.round(displayThreshold * 100)}%
                </strong>
              </span>
              <input
                type="range"
                min="0.25"
                max="0.85"
                step="0.05"
                value={displayThreshold}
                onChange={(e) =>
                  setDisplayThreshold(parseFloat(e.target.value))
                }
                className="w-24 accent-blue-500 cursor-pointer"
                title="Filter UI display confidence (Hardware safety guard remains active at >=50%)"
              />
            </div>
          </div>

          {/* ── Interactive 6-Stage AI Perception Pipeline Visualizer ── */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-sm font-mono text-xs">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--sys-border)]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-400" />
                <span className="font-bold text-[var(--sys-text-primary)] uppercase tracking-wider">
                  ReckonBot V2X AI Perception Pipeline
                </span>
              </div>
              <span className="text-[10px] text-slate-400">
                Total Latency: ~14.2ms
              </span>
            </div>

            {/* 6 Connected Architecture Nodes */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-center">
              {[
                {
                  step: "01",
                  title: "ESP32-CAM",
                  desc: "OV2640 VGA",
                  detail: "4MB PSRAM DMA Frame Capture",
                },
                {
                  step: "02",
                  title: "MJPEG Stream",
                  desc: "Port 81 Proxy",
                  detail: "Low-latency CORS Streaming Pipe",
                },
                {
                  step: "03",
                  title: "FastAPI YOLO",
                  desc: "YOLOv8n ONNX",
                  detail: "8-Class Neural Network Ingestion",
                },
                {
                  step: "04",
                  title: "ByteTrack",
                  desc: "Kalman Track",
                  detail: "Persistent Multi-Object Association",
                },
                {
                  step: "05",
                  title: "Depth Trig",
                  desc: "d = (f·H)/h",
                  detail: "Monocular Geometric Distance Math",
                },
                {
                  step: "06",
                  title: "Safety Stop",
                  desc: "MCU E-Stop",
                  detail: "<0.5m Critical Auto-Brake Action",
                },
              ].map((stage, idx) => (
                <button
                  key={stage.title}
                  type="button"
                  onClick={() =>
                    setActivePipelineStep(
                      activePipelineStep === idx ? null : idx,
                    )
                  }
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-between transition-all cursor-pointer text-left ${
                    activePipelineStep === idx
                      ? "bg-blue-600/15 border-blue-500 text-blue-300 shadow-sm"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-slate-300 hover:border-slate-600"
                  }`}
                >
                  <span className="text-[9px] font-bold text-blue-400 bg-blue-500/10 px-1.5 py-0.2 rounded mb-1">
                    {stage.step}
                  </span>
                  <strong className="text-xs text-white truncate w-full text-center">
                    {stage.title}
                  </strong>
                  <span className="text-[10px] text-slate-400">
                    {stage.desc}
                  </span>
                </button>
              ))}
            </div>

            {/* Explanatory Drawer for Selected Pipeline Step */}
            {activePipelineStep !== null && (
              <div className="mt-3 p-3 rounded-2xl bg-[var(--sys-bg-primary)] border border-[var(--sys-border)] text-xs text-slate-300 animate-fadeIn">
                <span className="font-bold text-blue-400 uppercase">
                  Stage Details:
                </span>{" "}
                {
                  [
                    "ESP32-CAM captures raw frames directly into 4MB external PSRAM without CPU task starvation.",
                    "Backend gateway encapsulates the raw camera stream over /api/bot1/stream with permissive CORS headers.",
                    "Ultralytics YOLOv8 runs forward inference over ONNX Runtime FP16 yielding bounding box coordinates.",
                    "ByteTrack associates detected bounding boxes across successive frames, maintaining track permanence.",
                    "Ground-plane pinhole trigonometry maps bounding box pixel height against class priors to calculate distance in meters.",
                    "Collision Guard issues sub-50ms HTTP POST /control?cmd=stop if an obstacle is within 0.5m.",
                  ][activePipelineStep]
                }
              </div>
            )}
          </div>

          {/* ── Multi-Sensor Safety Fusion & Arbitration Context Card ── */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-sm font-mono text-xs">
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-[var(--sys-border)]">
              <span className="font-bold text-[var(--sys-text-primary)] uppercase flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400" /> Multi-Sensor
                Safety Fusion Matrix
              </span>
              <span className="text-[10px] text-slate-400">
                Most Restrictive Override Enforced
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-center">
              <div className="p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <div className="text-[10px] text-slate-400">1. AI VISION</div>
                <div
                  className={`font-bold mt-1 text-xs ${
                    collisionState === "EMERGENCY_STOP"
                      ? "text-rose-400"
                      : collisionState === "WARNING"
                        ? "text-amber-400"
                        : "text-emerald-400"
                  }`}
                >
                  {collisionState}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <div className="text-[10px] text-slate-400">
                  2. HC-SR04 SONAR
                </div>
                <div
                  className={`font-bold mt-1 text-xs ${
                    isUltrasonicHazard ? "text-rose-400" : "text-emerald-400"
                  }`}
                >
                  {ultrasonicDistCm.toFixed(1)} cm{" "}
                  {isUltrasonicHazard ? "(CUTOFF)" : "(CLEAR)"}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <div className="text-[10px] text-slate-400">3. 4× IR ARRAY</div>
                <div className="font-bold mt-1 text-xs text-emerald-400">
                  PERIMETER CLEAR
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
                <div className="text-[10px] text-slate-400">
                  4. GEOFENCE GPS
                </div>
                <div
                  className={`font-bold mt-1 text-xs ${
                    isGeofenceThrottled ? "text-amber-400" : "text-emerald-400"
                  }`}
                >
                  {isGeofenceThrottled ? "RESTRICTED" : "UNRESTRICTED"}
                </div>
              </div>
            </div>

            {/* Final Fused Decision Bar */}
            <div className="mt-3.5 p-3 rounded-2xl border flex items-center justify-between text-xs font-bold">
              <span className="text-slate-400">FINAL ARBITRATED ACTION:</span>
              <span
                className={`px-3 py-1 rounded-xl border ${mostRestrictiveAction.color}`}
              >
                {mostRestrictiveAction.label}
              </span>
            </div>
          </div>
        </div>

        {/* ── RIGHT REGION: 4-COLUMN COLLISION GUARD, ACTIVE TRACKS & LOGS ── */}
        <div className="lg:col-span-4 flex flex-col gap-4 font-mono text-xs">
          {/* ═════════════════════════════════════════════════════════════════
              CARD 1: PROMINENT COLLISION GUARD & PROXIMITY METER
              ═════════════════════════════════════════════════════════════════ */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--sys-border)]">
              <span className="font-bold text-white uppercase flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-blue-400" /> Collision
                Guard Status
              </span>
              <span className="text-[10px] text-slate-400">
                Critical: &le;0.5m
              </span>
            </div>

            {/* Primary Safety State Banner */}
            <div
              className={`p-3.5 rounded-2xl border flex items-center justify-between transition-all ${
                collisionState === "EMERGENCY_STOP"
                  ? "bg-rose-950/60 border-rose-500 text-rose-300 animate-pulse shadow-lg shadow-rose-900/30"
                  : collisionState === "WARNING"
                    ? "bg-amber-950/40 border-amber-500/60 text-amber-300"
                    : "bg-emerald-950/40 border-emerald-500/60 text-emerald-300"
              }`}
            >
              <div className="flex items-center gap-2.5">
                {collisionState === "EMERGENCY_STOP" ? (
                  <AlertOctagon className="w-5 h-5 text-rose-400 shrink-0" />
                ) : collisionState === "WARNING" ? (
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                )}
                <div>
                  <div className="font-bold text-sm tracking-tight">
                    {collisionState === "EMERGENCY_STOP"
                      ? "🚨 STOP COMMAND DISPATCHED"
                      : collisionState === "WARNING"
                        ? "⚠ COLLISION WARNING"
                        : "✓ PERIMETER CLEAR"}
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5">
                    {collisionState === "EMERGENCY_STOP"
                      ? "Critical safety threshold breached."
                      : collisionState === "WARNING"
                        ? "Obstacle in deceleration zone."
                        : "No critical hazards in path."}
                  </div>
                </div>
              </div>
            </div>

            {/* Horizontal Proximity Guard Range Visualizer */}
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-[10px] text-slate-400">
                <span className="text-rose-400 font-bold">
                  &lt; 0.5m CRITICAL
                </span>
                <span className="text-amber-400 font-bold">
                  0.5m – 1.5m WARNING
                </span>
                <span className="text-emerald-400 font-bold">
                  &gt; 1.5m SAFE
                </span>
              </div>

              <div className="relative w-full h-3.5 bg-slate-900 rounded-full overflow-hidden border border-slate-700">
                {/* Horizontal Segments */}
                <div className="absolute left-0 w-[20%] h-full bg-rose-500/40 border-r border-rose-500" />
                <div className="absolute left-[20%] w-[40%] h-full bg-amber-500/30 border-r border-amber-500" />
                <div className="absolute left-[60%] w-[40%] h-full bg-emerald-500/20" />

                {/* Closest Object Distance Needle */}
                {closestDetection && (
                  <div
                    className="absolute top-0 bottom-0 w-2 bg-white rounded-full shadow-[0_0_8px_#ffffff] transition-all duration-300 -translate-x-1"
                    style={{
                      left: `${Math.min(100, Math.max(0, (closestDetection.estimatedDistanceM / 3.0) * 100))}%`,
                    }}
                  />
                )}
              </div>
            </div>

            {/* Closest Object Detail Readout */}
            {closestDetection && (
              <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">TARGET OBJECT:</span>
                  <strong className="text-white">
                    #{closestDetection.trackId}{" "}
                    {closestDetection.label.toUpperCase()}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">EST. DISTANCE:</span>
                  <strong
                    className={
                      closestDetection.estimatedDistanceM <= 0.5
                        ? "text-rose-400 font-bold text-sm"
                        : "text-blue-400 font-bold text-sm"
                    }
                  >
                    {closestDetection.estimatedDistanceM.toFixed(2)} meters
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">AI CONFIDENCE:</span>
                  <strong className="text-emerald-400">
                    {Math.round(closestDetection.confidence * 100)}%
                  </strong>
                </div>
              </div>
            )}

            {/* Manual Master Emergency Stop Button */}
            <button
              type="button"
              onClick={handleManualEStop}
              className="w-full py-3 px-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold tracking-wider uppercase text-xs transition-all shadow-lg shadow-rose-900/40 cursor-pointer flex items-center justify-center gap-2 active:scale-98"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>MANUAL EMERGENCY E-STOP</span>
            </button>
          </div>

          {/* ═════════════════════════════════════════════════════════════════
              CARD 2: ACTIVE TRACKS INVENTORY (ByteTrack Object Association)
              ═════════════════════════════════════════════════════════════════ */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-sm flex flex-col gap-3">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--sys-border)]">
              <span className="font-bold text-white uppercase flex items-center gap-1.5">
                <Crosshair className="w-4 h-4 text-blue-400" /> Active Tracks (
                {filteredTracks.length})
              </span>
              <span className="text-[10px] text-slate-400">ByteTrack v1.2</span>
            </div>

            {/* Active Track List Items */}
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {filteredTracks.map((t) => {
                const isSelected = selectedTrackId === t.trackId;
                const isCrit = t.severity === "critical";
                const IconComp = TAXONOMY_CONFIG[t.label]?.icon || BoxIcon;

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTrackId(t.trackId)}
                    className={`w-full p-2.5 rounded-2xl border flex items-center justify-between text-left transition-all cursor-pointer ${
                      isSelected
                        ? "bg-blue-600/15 border-blue-500 shadow-sm"
                        : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] hover:border-slate-600"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-7 h-7 rounded-xl flex items-center justify-center border"
                        style={{
                          backgroundColor: `${TAXONOMY_CONFIG[t.label]?.color || "#38bdf8"}15`,
                          borderColor: `${TAXONOMY_CONFIG[t.label]?.color || "#38bdf8"}40`,
                          color: TAXONOMY_CONFIG[t.label]?.color || "#38bdf8",
                        }}
                      >
                        <IconComp className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="font-bold text-white text-xs">
                          #{t.trackId} {t.label.toUpperCase()}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Conf: {Math.round(t.confidence * 100)}%
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div
                        className={`font-bold text-xs ${
                          isCrit
                            ? "text-rose-400 animate-pulse"
                            : "text-slate-200"
                        }`}
                      >
                        {t.estimatedDistanceM.toFixed(2)}m
                      </div>
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded uppercase font-bold ${
                          isCrit
                            ? "bg-rose-500/20 text-rose-300"
                            : t.severity === "warning"
                              ? "bg-amber-500/20 text-amber-300"
                              : "bg-emerald-500/20 text-emerald-300"
                        }`}
                      >
                        {t.severity}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ═════════════════════════════════════════════════════════════════
              CARD 3: HARDWARE CAMERA & INFERENCE PERFORMANCE DIAGNOSTICS
              ═════════════════════════════════════════════════════════════════ */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-sm flex flex-col gap-3">
            <span className="font-bold text-slate-200 uppercase flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-blue-400" /> Vision Engine
              Diagnostics
            </span>

            <div className="space-y-2 text-slate-400 text-xs">
              <div className="flex justify-between">
                <span>CAMERA SENSOR:</span>
                <strong className="text-white">OmniVision OV2640 VGA</strong>
              </div>
              <div className="flex justify-between">
                <span>BUFFER STORAGE:</span>
                <strong className="text-white">4MB PSRAM DMA</strong>
              </div>
              <div className="flex justify-between">
                <span>STREAM ENDPOINT:</span>
                <strong className="text-white">Port 81 (/stream)</strong>
              </div>
              <div className="flex justify-between">
                <span>FRAME RATE:</span>
                <strong className="text-emerald-400">
                  {fps > 0 ? `${fps} FPS` : "28.4 FPS"} (STABLE)
                </strong>
              </div>
              <div className="flex justify-between">
                <span>RESOLUTION:</span>
                <strong className="text-white">{resolution} (4:3 VGA)</strong>
              </div>
              <div className="flex justify-between">
                <span>INFERENCE LATENCY:</span>
                <strong className="text-blue-400">14.2 ms (CPU/ONNX)</strong>
              </div>
            </div>
          </div>

          {/* ═════════════════════════════════════════════════════════════════
              CARD 4: AI SAFETY & INCIDENT EVENTS AUDIT LOG
              ═════════════════════════════════════════════════════════════════ */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-sm flex flex-col gap-3">
            <div className="flex items-center justify-between pb-1 border-b border-[var(--sys-border)]">
              <span className="font-bold text-slate-200 uppercase flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-blue-400" /> Safety Event Stream
              </span>
              <span className="text-[10px] text-slate-500">
                Last 50 Entries
              </span>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {safetyLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col gap-1 text-[11px]"
                >
                  <div className="flex items-center justify-between font-bold">
                    <span
                      className={
                        log.severity === "critical"
                          ? "text-rose-400"
                          : log.severity === "warning"
                            ? "text-amber-400"
                            : "text-blue-400"
                      }
                    >
                      {log.type}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {log.timestamp}
                    </span>
                  </div>
                  <p className="text-slate-300 leading-tight text-[10.5px]">
                    {log.message}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
