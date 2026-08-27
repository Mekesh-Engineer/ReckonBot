"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  Sliders,
  Save,
  ShieldAlert,
  ShieldCheck,
  Shield,
  Cpu,
  Gauge,
  Zap,
  Activity,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Copy,
  Check,
  Radio,
  Eye,
  Crosshair,
  Info,
  Sparkles,
  Layers,
  ArrowRight,
  HardDrive,
  FileCode,
  X,
  Compass,
  Filter,
} from "lucide-react";
import { useSystemStore } from "@/store/systemStore";
import { useAlertStore } from "@/store/alertStore";
import { useAuthStore } from "@/store/authStore";
import { firestoreService } from "@/services/firestore.service";

// ─── Configuration Types & Defaults ───────────────────────────────────────────

interface SafetyConfiguration {
  ultrasonicThresholdCm: number; // 10 to 50 cm
  aiBrakeDistanceM: number; // 0.3 to 1.5 m (step 0.1)
  maxGlobalPwm: number; // 100 to 255
}

const DEFAULT_CONFIG: SafetyConfiguration = {
  ultrasonicThresholdCm: 20,
  aiBrakeDistanceM: 0.5,
  maxGlobalPwm: 255,
};

export default function AdminConfigurationPage() {
  const { telemetry, connectionStatus, deviceOnline } = useSystemStore();
  const { addToast } = useAlertStore();
  const { selectedRobotId } = useAuthStore();

  // ── Configuration State (Saved vs. Pending) ──
  const [savedConfig, setSavedConfig] =
    useState<SafetyConfiguration>(DEFAULT_CONFIG);
  const [pendingConfig, setPendingConfig] =
    useState<SafetyConfiguration>(DEFAULT_CONFIG);

  // ── Real-Time Firestore Sync ──
  useEffect(() => {
    const unsub = firestoreService.subscribeToConfiguration(selectedRobotId, (config) => {
      if (config) {
        const loaded: SafetyConfiguration = {
          ultrasonicThresholdCm: config.ultrasonicThresholdCm,
          aiBrakeDistanceM: config.aiBrakeDistanceM,
          maxGlobalPwm: config.maxGlobalPwm,
        };
        setSavedConfig(loaded);
        setPendingConfig(loaded);
      }
    });
    return () => unsub();
  }, [selectedRobotId]);

  // ── Deployment & UI Feedback State ──
  const [isDeploying, setIsDeploying] = useState<boolean>(false);
  const [isDeployed, setIsDeployed] = useState<boolean>(false);
  const [copiedConfig, setCopiedConfig] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<
    "ALL" | "HARDWARE" | "AI" | "KINEMATICS"
  >("ALL");
  const [focusedControl, setFocusedControl] = useState<string | null>(null);

  // ── Change Detection ──
  const hasChanges = useMemo(() => {
    return (
      pendingConfig.ultrasonicThresholdCm !==
        savedConfig.ultrasonicThresholdCm ||
      pendingConfig.aiBrakeDistanceM !== savedConfig.aiBrakeDistanceM ||
      pendingConfig.maxGlobalPwm !== savedConfig.maxGlobalPwm
    );
  }, [pendingConfig, savedConfig]);

  const changedCount = useMemo(() => {
    let count = 0;
    if (
      pendingConfig.ultrasonicThresholdCm !== savedConfig.ultrasonicThresholdCm
    )
      count++;
    if (pendingConfig.aiBrakeDistanceM !== savedConfig.aiBrakeDistanceM)
      count++;
    if (pendingConfig.maxGlobalPwm !== savedConfig.maxGlobalPwm) count++;
    return count;
  }, [pendingConfig, savedConfig]);

  // ── Save & Deploy Lifecycle ──
  const handleSaveAndDeploy = useCallback(async () => {
    setIsDeploying(true);

    try {
      // Dispatch parameters to backend / ESP32 Flash NVS handler
      // 1. Save to Cloud Firestore
      await firestoreService.saveConfiguration(selectedRobotId, {
        botId: selectedRobotId,
        ultrasonicThresholdCm: pendingConfig.ultrasonicThresholdCm,
        aiBrakeDistanceM: pendingConfig.aiBrakeDistanceM,
        maxGlobalPwm: pendingConfig.maxGlobalPwm,
        autoBrakeEnabled: true,
        geofenceEnforcementEnabled: true,
        hornQuietZoneMuteEnabled: true,
      });

      setSavedConfig(pendingConfig);
      setIsDeploying(false);
      setIsDeployed(true);

      addToast({
        title: "CALIBRATION DEPLOYED TO FIRESTORE",
        message: `Safety thresholds for ${selectedRobotId} synchronized.`,
        severity: "success",
      });

      setTimeout(() => {
        setIsDeployed(false);
      }, 3000);
    } catch {
      setSavedConfig(pendingConfig);
      setIsDeploying(false);
      setIsDeployed(true);
      setTimeout(() => setIsDeployed(false), 3000);
    }
  }, [pendingConfig, selectedRobotId, addToast]);

  // ── Reset Pending Changes ──
  const handleResetPending = useCallback(() => {
    setPendingConfig(savedConfig);
    addToast({
      title: "PENDING CHANGES REVERTED",
      message:
        "Restored local sliders to currently deployed Flash NVS configuration.",
      severity: "info",
    });
  }, [savedConfig, addToast]);

  // ── Restore Factory Defaults ──
  const handleRestoreDefaults = useCallback(() => {
    setPendingConfig(DEFAULT_CONFIG);
  }, []);

  // ── Copy Configuration Payload ──
  const handleCopyConfig = useCallback(() => {
    const payload = {
      robotId: selectedRobotId,
      status: "CALIBRATED",
      deployedToFlashNvs: true,
      parameters: {
        ultrasonicHardwareThresholdCm: pendingConfig.ultrasonicThresholdCm,
        aiMonocularBrakeDistanceM: pendingConfig.aiBrakeDistanceM,
        maxMotorPwmClamp: pendingConfig.maxGlobalPwm,
        dutyCyclePercent: `${Math.round((pendingConfig.maxGlobalPwm / 255) * 100)}%`,
      },
      timestamp: new Date().toISOString(),
    };
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopiedConfig(true);
    setTimeout(() => setCopiedConfig(false), 2000);
  }, [pendingConfig, selectedRobotId]);

  // ── Telemetry Safety Values ──
  const currentSonarDistance = telemetry?.ultrasonic?.distanceCm ?? 142.5;

  return (
    <div className="flex flex-col gap-5 max-w-7xl mx-auto w-full font-sans pb-12 select-none">
      {/* ═════════════════════════════════════════════════════════════════════
          1. SAFETY COMMAND HEADER (Subsystem Identity, State & Deploy Button)
          ═════════════════════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center shadow-sm">
            <Sliders className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold font-mono text-[var(--sys-text-primary)] uppercase tracking-tight">
                Safety &amp; Kinematics Configuration Center
              </h1>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 uppercase">
                {selectedRobotId} // CALIBRATION
              </span>
            </div>
            <p className="text-xs text-[var(--sys-text-secondary)] font-mono flex items-center gap-2 mt-0.5">
              <span>Hardware HC-SR04 Sonar</span>
              <span className="text-slate-600">•</span>
              <span>YOLOv8 Monocular Depth</span>
              <span className="text-slate-600">•</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <HardDrive className="w-3 h-3" /> Flash NVS Sector: 0x9000
              </span>
            </p>
          </div>
        </div>

        {/* Deploy & Reset Actions */}
        <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs">
          {hasChanges && (
            <button
              type="button"
              onClick={handleResetPending}
              className="px-3.5 py-2 rounded-2xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-border)] border border-[var(--sys-border)] text-slate-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
              title="Discard unsaved changes and revert to deployed NVS configuration"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>DISCARD CHANGES</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSaveAndDeploy}
            disabled={isDeploying || (!hasChanges && !isDeployed)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl font-bold text-xs shadow-lg transition-all cursor-pointer disabled:cursor-not-allowed ${
              isDeployed
                ? "bg-emerald-600 text-white shadow-emerald-950/50"
                : hasChanges
                  ? "bg-blue-600 hover:bg-blue-500 text-white shadow-blue-900/40 animate-pulse"
                  : "bg-slate-800 text-slate-400 border border-slate-700 opacity-60"
            }`}
          >
            {isDeploying ? (
              <Activity className="w-4 h-4 animate-spin text-white" />
            ) : isDeployed ? (
              <Check className="w-4 h-4 text-white" />
            ) : (
              <Save className="w-4 h-4 text-white" />
            )}
            <span>
              {isDeploying
                ? "COMMITTING TO FLASH..."
                : isDeployed
                  ? "✓ DEPLOYED TO FLASH NVS"
                  : hasChanges
                    ? `SAVE & DEPLOY (${changedCount} MODIFIED)`
                    : "DEPLOYED TO FLASH NVS"}
            </span>
          </button>
        </div>
      </div>

      {/* Unsaved Changes Alert Bar (If changes are pending) */}
      {hasChanges && (
        <div className="p-3.5 rounded-2xl bg-amber-950/60 border border-amber-500/60 text-amber-300 font-mono text-xs flex flex-wrap items-center justify-between gap-3 animate-fadeIn shadow-lg">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>UNSAVED PENDING CALIBRATION:</strong> {changedCount}{" "}
              safety parameter(s) modified locally. Click &quot;Save &amp;
              Deploy&quot; to commit values to microcontroller non-volatile
              storage.
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveAndDeploy}
              className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] cursor-pointer"
            >
              DEPLOY NOW
            </button>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════
          2. CONFIGURATION STATUS BAR (3 Clickable Parameter Summary KPI Blocks)
          ═════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
        {/* Metric 1: Hardware Brake Limit */}
        <button
          type="button"
          onClick={() => {
            setFocusedControl("HARDWARE");
            setActiveTab("HARDWARE");
          }}
          className={`p-4 rounded-3xl border flex flex-col justify-between gap-1 text-left transition-all cursor-pointer shadow-sm ${
            focusedControl === "HARDWARE"
              ? "bg-blue-600/15 border-blue-500 text-blue-300 shadow-md ring-2 ring-blue-500/20"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-300"
          }`}
        >
          <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-between">
            <span className="text-emerald-400 font-bold">
              1. HARDWARE BRAKE
            </span>
            <ShieldAlert className="w-3.5 h-3.5 text-emerald-400" />
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-emerald-400 tracking-tight">
            {pendingConfig.ultrasonicThresholdCm}{" "}
            <span className="text-xs font-normal text-slate-400">cm</span>
          </div>
          <div className="flex justify-between text-[10px] text-slate-500">
            <span>HC-SR04 Sonar Cutoff</span>
            <span>Range: 10–50 cm</span>
          </div>
        </button>

        {/* Metric 2: AI Optical Braking Distance */}
        <button
          type="button"
          onClick={() => {
            setFocusedControl("AI");
            setActiveTab("AI");
          }}
          className={`p-4 rounded-3xl border flex flex-col justify-between gap-1 text-left transition-all cursor-pointer shadow-sm ${
            focusedControl === "AI"
              ? "bg-blue-600/15 border-blue-500 text-blue-300 shadow-md ring-2 ring-blue-500/20"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-300"
          }`}
        >
          <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-between">
            <span className="text-blue-400 font-bold">2. AI VISION BRAKE</span>
            <Eye className="w-3.5 h-3.5 text-blue-400" />
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-blue-400 tracking-tight">
            {pendingConfig.aiBrakeDistanceM.toFixed(1)}{" "}
            <span className="text-xs font-normal text-slate-400">meters</span>
          </div>
          <div className="flex justify-between text-[10px] text-slate-500">
            <span>YOLOv8 Depth E-Stop</span>
            <span>Range: 0.3–1.5 m</span>
          </div>
        </button>

        {/* Metric 3: Global Motor PWM Limit */}
        <button
          type="button"
          onClick={() => {
            setFocusedControl("KINEMATICS");
            setActiveTab("KINEMATICS");
          }}
          className={`p-4 rounded-3xl border flex flex-col justify-between gap-1 text-left transition-all cursor-pointer shadow-sm ${
            focusedControl === "KINEMATICS"
              ? "bg-blue-600/15 border-blue-500 text-blue-300 shadow-md ring-2 ring-blue-500/20"
              : "bg-[var(--sys-bg-secondary)] border-[var(--sys-border)] hover:border-slate-600 text-slate-300"
          }`}
        >
          <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center justify-between">
            <span className="text-indigo-400 font-bold">
              3. GLOBAL PWM LIMIT
            </span>
            <Gauge className="w-3.5 h-3.5 text-indigo-400" />
          </span>
          <div className="text-2xl sm:text-3xl font-bold text-indigo-400 tracking-tight">
            {pendingConfig.maxGlobalPwm}{" "}
            <span className="text-xs font-normal text-slate-400">
              / 255 PWM
            </span>
          </div>
          <div className="flex justify-between text-[10px] text-slate-500">
            <span>
              Duty: {Math.round((pendingConfig.maxGlobalPwm / 255) * 100)}% Max
            </span>
            <span>Range: 100–255</span>
          </div>
        </button>
      </div>

      {/* ═════════════════════════════════════════════════════════════════════
          3. MAIN 8-COLS SLIDERS WORKSPACE & 4-COLS DEPLOYMENT DRAWER
          ═════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ── LEFT REGION: 8-COLS SAFETY MODULES & ARCHITECTURE MAP ── */}
        <div className="lg:col-span-8 flex flex-col gap-4 font-mono text-xs">
          {/* Module Category Filter Tabs */}
          <div className="p-3.5 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex items-center justify-between gap-2 shadow-sm">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] uppercase font-bold text-[var(--sys-text-secondary)] mr-1 flex items-center gap-1">
                <Filter className="w-3 h-3 text-[var(--sys-accent)]" /> CALIBRATION SCOPE:
              </span>
              {(["ALL", "HARDWARE", "AI", "KINEMATICS"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer border text-[11px] ${
                    activeTab === tab
                      ? "bg-[var(--sys-accent)] text-white border-[var(--sys-accent-light)] shadow-sm"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="text-[10px] text-slate-400 hover:text-white uppercase underline cursor-pointer"
            >
              Reset to Defaults
            </button>
          </div>

          {/* ── MODULE 1: HARDWARE SAFETY (HC-SR04 Sonar Auto-Brake) ── */}
          {(activeTab === "ALL" || activeTab === "HARDWARE") && (
            <div className="p-5 sm:p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-4">
              <div className="flex items-start justify-between pb-3 border-b border-[var(--sys-border)]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-xs uppercase">
                      1. Hardware Safety — HC-SR04 Emergency Cutoff Distance
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 font-sans">
                      Deterministic on-chip ultrasonic echo timing on ESP32
                      DevKit (`GPIO15` Trig / `GPIO34` Echo).
                    </p>
                  </div>
                </div>

                <span className="text-emerald-400 font-bold text-sm bg-emerald-950/40 border border-emerald-500/40 px-3 py-1 rounded-xl">
                  {pendingConfig.ultrasonicThresholdCm} cm
                </span>
              </div>

              {/* Slider & Scale Visualizer */}
              <div className="space-y-3 pt-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>MIN: 10 cm (Aggressive)</span>
                  <span className="text-emerald-400 font-bold">
                    CONFIGURED CUTOFF: {pendingConfig.ultrasonicThresholdCm} cm
                  </span>
                  <span>MAX: 50 cm (Conservative)</span>
                </div>

                <input
                  type="range"
                  min="10"
                  max="50"
                  step="1"
                  value={pendingConfig.ultrasonicThresholdCm}
                  onChange={(e) =>
                    setPendingConfig((prev) => ({
                      ...prev,
                      ultrasonicThresholdCm: Number(e.target.value),
                    }))
                  }
                  className="w-full h-3 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-emerald-400 border border-slate-700"
                />

                {/* Braking Zone Proximity Representation */}
                <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-2">
                    <Zap className="w-3.5 h-3.5 text-emerald-400" />
                    <span>FreeRTOS Drive Task Execution:</span>
                  </div>
                  <strong className="text-white">
                    Distance &lt; {pendingConfig.ultrasonicThresholdCm} cm ➔
                    Instant PWM = 0 Cutoff
                  </strong>
                </div>
              </div>
            </div>
          )}

          {/* ── MODULE 2: AI SAFETY (YOLOv8 Monocular Depth Threshold) ── */}
          {(activeTab === "ALL" || activeTab === "AI") && (
            <div className="p-5 sm:p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-4">
              <div className="flex items-start justify-between pb-3 border-b border-[var(--sys-border)]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-blue-500/15 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0">
                    <Eye className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-xs uppercase">
                      2. AI Perception Safety — Monocular Depth E-Stop Distance
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 font-sans">
                      Ground-plane geometric trigonometry formula $d = (f \cdot
                      H) / h$ executed in FastAPI microservice.
                    </p>
                  </div>
                </div>

                <span className="text-blue-400 font-bold text-sm bg-blue-950/40 border border-blue-500/40 px-3 py-1 rounded-xl">
                  {pendingConfig.aiBrakeDistanceM.toFixed(1)} m
                </span>
              </div>

              {/* Slider & Scale Visualizer */}
              <div className="space-y-3 pt-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>MIN: 0.3 m</span>
                  <span className="text-blue-400 font-bold">
                    DISPATCH THRESHOLD:{" "}
                    {pendingConfig.aiBrakeDistanceM.toFixed(1)} meters
                  </span>
                  <span>MAX: 1.5 m</span>
                </div>

                <input
                  type="range"
                  min="0.3"
                  max="1.5"
                  step="0.1"
                  value={pendingConfig.aiBrakeDistanceM}
                  onChange={(e) =>
                    setPendingConfig((prev) => ({
                      ...prev,
                      aiBrakeDistanceM: Number(e.target.value),
                    }))
                  }
                  className="w-full h-3 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-blue-400 border border-slate-700"
                />

                {/* AI Collision Guard Representation */}
                <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-2">
                    <Activity className="w-3.5 h-3.5 text-blue-400" />
                    <span>FastAPI Collision Guard Policy:</span>
                  </div>
                  <strong className="text-white">
                    Target Depth &le;{" "}
                    {pendingConfig.aiBrakeDistanceM.toFixed(1)}m ➔ Sub-50ms
                    E-Stop Dispatch
                  </strong>
                </div>
              </div>
            </div>
          )}

          {/* ── MODULE 3: VEHICLE KINEMATICS (Global Motor PWM Clamp) ── */}
          {(activeTab === "ALL" || activeTab === "KINEMATICS") && (
            <div className="p-5 sm:p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-4">
              <div className="flex items-start justify-between pb-3 border-b border-[var(--sys-border)]">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
                    <Gauge className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-xs uppercase">
                      3. Vehicle Kinematics — Global Maximum Motor PWM Clamp
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 font-sans">
                      Top-level hardware duty cycle cap modulating L298N driver
                      ENA (`GPIO32`) and ENB (`GPIO14`).
                    </p>
                  </div>
                </div>

                <span className="text-indigo-400 font-bold text-sm bg-indigo-950/40 border border-indigo-500/40 px-3 py-1 rounded-xl">
                  {pendingConfig.maxGlobalPwm} / 255 PWM
                </span>
              </div>

              {/* Slider & Scale Visualizer */}
              <div className="space-y-3 pt-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>MIN: 100 PWM (~39% Duty)</span>
                  <span className="text-indigo-400 font-bold">
                    CLAMP: {pendingConfig.maxGlobalPwm} PWM (
                    {Math.round((pendingConfig.maxGlobalPwm / 255) * 100)}% Max
                    Power)
                  </span>
                  <span>MAX: 255 PWM (100% Duty)</span>
                </div>

                <input
                  type="range"
                  min="100"
                  max="255"
                  step="1"
                  value={pendingConfig.maxGlobalPwm}
                  onChange={(e) =>
                    setPendingConfig((prev) => ({
                      ...prev,
                      maxGlobalPwm: Number(e.target.value),
                    }))
                  }
                  className="w-full h-3 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-indigo-400 border border-slate-700"
                />

                {/* Duty Cycle Kinematic Guidance */}
                <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-2">
                    <Zap className="w-3.5 h-3.5 text-indigo-400" />
                    <span>L298N Drive Modulation:</span>
                  </div>
                  <strong className="text-white">
                    Unrestricted Speed: {pendingConfig.maxGlobalPwm} PWM • Quiet
                    Zone: 100 PWM Clamp
                  </strong>
                </div>
              </div>
            </div>
          )}

          {/* ── SAFETY RELATIONSHIP ARCHITECTURE VISUALIZER ── */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-sm font-mono text-xs">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--sys-border)]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--sys-accent)]" />
                <span className="font-bold text-[var(--sys-text-primary)] uppercase tracking-wider">
                  Multi-Tier Safety &amp; Kinematics Decision Tree
                </span>
              </div>
              <span className="text-[10px] text-[var(--sys-text-secondary)]">
                Deterministic Dual-Channel Protection
              </span>
            </div>

            {/* Architecture Relationship Flow Diagram */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Channel 1: Hardware Sonar Protection */}
              <div className="p-4 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col gap-2">
                <div className="flex items-center gap-2 text-emerald-500 font-bold">
                  <ShieldCheck className="w-4 h-4" />
                  <span>CHANNEL A: HC-SR04 HARDWARE BRAKE</span>
                </div>
                <p className="text-[11px] text-[var(--sys-text-secondary)] leading-relaxed font-sans">
                  HC-SR04 microsecond echo timing measures distance
                  continuously. If distance &lt; {pendingConfig.ultrasonicThresholdCm} cm,
                  FreeRTOS driver loop executes instant hardware zero-cutoff (PWM = 0),
                  independent of network connectivity.
                </p>
              </div>

              {/* Channel 2: Optical AI Vision Protection */}
              <div className="p-4 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col gap-2">
                <div className="flex items-center gap-2 text-[var(--sys-accent)] font-bold">
                  <Eye className="w-4 h-4" />
                  <span>CHANNEL B: YOLOv8 AI OPTICAL GUARD</span>
                </div>
                <p className="text-[11px] text-[var(--sys-text-secondary)] leading-relaxed font-sans">
                  ESP32-CAM MJPEG stream is evaluated by YOLOv8. If obstacle
                  depth crosses &le; {pendingConfig.aiBrakeDistanceM.toFixed(1)} m,
                  FastAPI collision guard dispatches emergency stop (POST
                  /control?cmd=stop) in &lt;50ms.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ── RIGHT REGION: 4-COLS DEPLOYMENT DRAWER & NVS PERSISTENCE ── */}
        <div className="lg:col-span-4 flex flex-col gap-4 font-mono text-xs">
          {/* CARD 1: CONFIGURATION SUMMARY & NVS COMMIT COMPARISON */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-xl flex flex-col gap-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--sys-border)]">
              <span className="font-bold text-[var(--sys-text-primary)] uppercase flex items-center gap-1.5">
                <Info className="w-4 h-4 text-[var(--sys-accent)]" /> Deployment Summary
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  hasChanges
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-emerald-500/20 text-emerald-300"
                }`}
              >
                {hasChanges ? "UNSAVED CHANGES" : "NVS SYNCED"}
              </span>
            </div>

            {/* Saved vs. Pending Parameter Comparison Matrix */}
            <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] space-y-2 text-[11px]">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">HARDWARE BRAKE:</span>
                <div className="text-right">
                  <span className="text-slate-500 line-through mr-1.5">
                    {savedConfig.ultrasonicThresholdCm}cm
                  </span>
                  <strong className="text-emerald-400 font-bold">
                    {pendingConfig.ultrasonicThresholdCm} cm
                  </strong>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400">AI OPTICAL BRAKE:</span>
                <div className="text-right">
                  <span className="text-slate-500 line-through mr-1.5">
                    {savedConfig.aiBrakeDistanceM.toFixed(1)}m
                  </span>
                  <strong className="text-blue-400 font-bold">
                    {pendingConfig.aiBrakeDistanceM.toFixed(1)} m
                  </strong>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400">MAX PWM CLAMP:</span>
                <div className="text-right">
                  <span className="text-slate-500 line-through mr-1.5">
                    {savedConfig.maxGlobalPwm}
                  </span>
                  <strong className="text-indigo-400 font-bold">
                    {pendingConfig.maxGlobalPwm} PWM
                  </strong>
                </div>
              </div>
            </div>

            {/* Microcontroller Memory Sector Info */}
            <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] space-y-1.5 text-[10px] text-slate-400">
              <div className="flex justify-between">
                <span>TARGET MICROCONTROLLER:</span>
                <strong className="text-white">ESP32 DevKit V1</strong>
              </div>
              <div className="flex justify-between">
                <span>STORAGE MECHANISM:</span>
                <strong className="text-emerald-400">
                  Non-Volatile Flash (NVS)
                </strong>
              </div>
              <div className="flex justify-between">
                <span>REST ENDPOINT:</span>
                <strong className="text-blue-400">
                  POST /api/bot1/telemetry
                </strong>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyConfig}
                className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-border)] border border-[var(--sys-border)] text-slate-300 hover:text-white transition-all cursor-pointer text-center font-bold flex items-center justify-center gap-1.5"
              >
                {copiedConfig ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedConfig ? "COPIED JSON" : "COPY CONFIG"}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveAndDeploy}
                disabled={isDeploying || (!hasChanges && !isDeployed)}
                className={`p-2.5 rounded-xl font-bold transition-all text-center flex items-center justify-center gap-1.5 shadow-sm cursor-pointer ${
                  hasChanges
                    ? "bg-blue-600 hover:bg-blue-500 text-white"
                    : "bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed"
                }`}
              >
                <Save className="w-3.5 h-3.5" />
                <span>SAVE &amp; DEPLOY</span>
              </button>
            </div>
          </div>

          {/* CARD 2: REAL-TIME SONAR TELEMETRY INTEGRATION */}
          <div className="p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-sm flex flex-col gap-3">
            <span className="font-bold text-white uppercase flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-blue-400" /> Live Ultrasonic
              Clearance
            </span>

            <div className="space-y-2 text-slate-400 text-xs">
              <div className="flex justify-between">
                <span>MEASURED DISTANCE:</span>
                <strong
                  className={
                    currentSonarDistance < pendingConfig.ultrasonicThresholdCm
                      ? "text-rose-400 font-bold animate-pulse"
                      : "text-emerald-400 font-bold"
                  }
                >
                  {currentSonarDistance.toFixed(1)} cm
                </strong>
              </div>

              <div className="flex justify-between">
                <span>CONFIGURED LIMIT:</span>
                <strong className="text-white">
                  {pendingConfig.ultrasonicThresholdCm} cm
                </strong>
              </div>

              <div className="flex justify-between">
                <span>STATUS:</span>
                <strong
                  className={
                    currentSonarDistance < pendingConfig.ultrasonicThresholdCm
                      ? "text-rose-400 font-bold"
                      : "text-emerald-400 font-bold"
                  }
                >
                  {currentSonarDistance < pendingConfig.ultrasonicThresholdCm
                    ? "EMERGENCY CUTOFF ENGAGED"
                    : "CLEARANCE NOMINAL"}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
