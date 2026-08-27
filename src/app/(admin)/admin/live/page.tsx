"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useSystemStore } from "@/store/systemStore";
import { useAlertStore } from "@/store/alertStore";
import { useAuthStore } from "@/store/authStore";
import { LiveVideoPlayer } from "@/components/video/LiveVideoPlayer";
import { GoogleLiveMap } from "@/components/maps/GoogleLiveMap";
import { LiveGeofenceMap } from "@/components/maps/LiveGeofenceMap";
import { DEFAULT_LOCATION, validateCoordinates } from "@/lib/gis/locationConfig";
import { MotorSpeedGauge } from "@/components/charts/MotorSpeedGauges";
import { BatteryGauge } from "@/components/charts/BatteryGauge";
import { GeofenceProximityBar } from "@/components/charts/GeofenceProximityBar";
import { ControlModeSelector } from "@/components/control/ControlModeSelector";
import { AIDecisionHUD } from "@/components/ai/AIDecisionHUD";
import { AIDetectionControlBar } from "@/components/control/AIDetectionControlBar";
import {
  Activity,
  Gauge,
  Radar,
  Radio,
  Clock,
  Cpu,
  Tv,
  Gamepad2,
  AlertTriangle,
  ArrowRight,
  Shield,
  ShieldAlert,
  CheckCircle2,
  Navigation,
  Wifi,
  Layers,
  Crosshair,
  Sliders,
  Sparkles,
  Zap,
  Eye,
  Maximize2,
  Minimize2,
  Thermometer,
  Droplets,
  Compass,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  RotateCw,
  Square,
  Video,
} from "lucide-react";

export default function AdminLiveMultiviewPage() {
  const shouldReduceMotion = useReducedMotion();

  // ─── Store Subscriptions ───────────────────────────────────────────────────
  const { telemetry, connectionStatus, latencyMs, deviceOnline } =
    useSystemStore();
  const { isAutoBrakeActive, alerts } = useAlertStore();
  const { selectedRobotId } = useAuthStore();

  // ─── Local UI State ────────────────────────────────────────────────────────
  const [mapMode, setMapMode] = useState<"gis" | "radar">("gis");
  const [expandedPanel, setExpandedPanel] = useState<"none" | "video" | "map">(
    "none",
  );
  const [telemetryDensity, setTelemetryDensity] = useState<
    "detailed" | "compact"
  >("detailed");

  // ─── Telemetry Data Calculations ───────────────────────────────────────────
  const isConnected = connectionStatus === "connected" && deviceOnline;
  const isConnecting = connectionStatus === "connecting";

  const isRestricted = telemetry?.geofence.insideRestrictedZone ?? false;
  const zoneName =
    telemetry?.geofence.nearestZoneName ?? "Campus Quiet Zone Alpha";
  const distanceToZone = telemetry?.geofence.distanceToZoneM ?? 85;

  const leftPWM = telemetry?.motors.leftPWM ?? 0;
  const rightPWM = telemetry?.motors.rightPWM ?? 0;
  const motorDirection = telemetry?.motors.direction ?? "STOP";

  const ultrasonicCm = telemetry?.ultrasonic.distanceCm ?? 999;
  const isObstacleHazard =
    ultrasonicCm < 20 || (telemetry?.ultrasonic.isObstacleDetected ?? false);

  const tempC = telemetry?.environment.temperatureC ?? 28.5;
  const humidity = telemetry?.environment.humidityPercent ?? 62;

  const voltage = telemetry?.battery.voltageV ?? 11.8;
  const soc = telemetry?.battery.percentEstimate ?? 82;

  const uptimeSec = Math.floor((telemetry?.system.uptimeMs ?? 0) / 1000);
  const freeHeapKB = Math.round(
    (telemetry?.system.freeHeapBytes ?? 184320) / 1024,
  );
  const rssi = telemetry?.system.wifiRssiDbm ?? -62;

  const gpsSpeed = telemetry?.gps.speedKmh ?? 0;
  const satellites = telemetry?.gps.satellites ?? 0;
  const isValidGps = validateCoordinates(telemetry?.gps.latitude, telemetry?.gps.longitude);
  const hasGpsFix = Boolean(telemetry?.gps.hasFix && isValidGps);
  const currentLat = hasGpsFix && telemetry?.gps ? telemetry.gps.latitude : DEFAULT_LOCATION.lat;
  const currentLng = hasGpsFix && telemetry?.gps ? telemetry.gps.longitude : DEFAULT_LOCATION.lng;
  const headingDeg = telemetry?.gps.headingDeg ?? 45;

  // ─── Safety State Calculation ───
  const safetyState = useMemo(() => {
    if (!isConnected)
      return {
        label: "DISCONNECTED",
        color: "text-slate-400",
        bg: "bg-slate-900 border-slate-700",
      };
    if (isAutoBrakeActive || isObstacleHazard) {
      return {
        label: "CRITICAL E-STOP",
        color: "text-rose-400",
        bg: "bg-rose-500/20 border-rose-500/50 animate-pulse",
      };
    }
    if (isRestricted) {
      return {
        label: "RESTRICTED ZONE (100 PWM)",
        color: "text-amber-400",
        bg: "bg-amber-500/20 border-amber-500/50",
      };
    }
    if (!hasGpsFix) {
      return {
        label: "GPS ACQUIRING",
        color: "text-sky-400",
        bg: "bg-sky-500/20 border-sky-500/40",
      };
    }
    return {
      label: "NORMAL / NOMINAL",
      color: "text-emerald-400",
      bg: "bg-emerald-500/15 border-emerald-500/40",
    };
  }, [
    isConnected,
    isAutoBrakeActive,
    isObstacleHazard,
    isRestricted,
    hasGpsFix,
  ]);

  const getDirectionIcon = (dir: string) => {
    switch (dir) {
      case "FORWARD":
        return <ArrowUp className="w-3.5 h-3.5 text-emerald-400" />;
      case "BACKWARD":
        return <ArrowDown className="w-3.5 h-3.5 text-rose-400" />;
      case "LEFT":
      case "PIVOT_LEFT":
        return <RotateCcw className="w-3.5 h-3.5 text-sky-400" />;
      case "RIGHT":
      case "PIVOT_RIGHT":
        return <RotateCw className="w-3.5 h-3.5 text-sky-400" />;
      default:
        return <Square className="w-3 h-3 text-slate-400" />;
    }
  };

  return (
    <div className="flex flex-col gap-5 max-w-[1600px] mx-auto w-full font-sans select-none pb-12">
      {/* ═══════════════════════════════════════════════════════════════
          1. LIVE OPERATIONS COMMAND BAR (Top Status & Subsystems)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-md transition-colors duration-300">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] text-[var(--sys-accent)] shrink-0">
            <Tv className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-extrabold font-mono text-[var(--sys-text-primary)] uppercase tracking-tight">
                {selectedRobotId} // LIVE OPERATIONS CENTER
              </h1>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${safetyState.bg} ${safetyState.color}`}
              >
                ● {safetyState.label}
              </span>
            </div>
            <p className="text-xs text-[var(--sys-text-secondary)] font-mono mt-0.5">
              Dual-Viewport Surveillance: OV2640 MJPEG Stream &bull; Geodetic
              GIS Tracking &bull; 10Hz Telemetry
            </p>
          </div>
        </div>

        {/* Real-Time Telemetric Subsystem Health Chips */}
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap font-mono text-xs">
          {/* Signal & Heartbeat */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
            <span>{rssi} dBm</span>
            <span className="text-[var(--sys-border)]">|</span>
            <span className="text-[var(--sys-text-primary)] font-bold">
              {latencyMs > 0 ? `${latencyMs}ms` : "12ms"}
            </span>
          </div>

          {/* Battery Status */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
            <Zap className="w-3.5 h-3.5 text-sky-400" />
            <span className="text-[var(--sys-text-primary)] font-bold">
              {soc}%
            </span>
            <span className="text-[10px] text-slate-400">
              ({voltage.toFixed(1)}V)
            </span>
          </div>

          {/* GPS Constellation */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
            <Navigation className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-[var(--sys-text-primary)] font-bold">
              {satellites} SATS
            </span>
            <span className="text-[10px] text-emerald-400">
              {hasGpsFix ? "3D FIX" : "SEARCH"}
            </span>
          </div>

          {/* Telemetry Density Switcher */}
          <div className="flex items-center p-0.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
            <button
              type="button"
              onClick={() => setTelemetryDensity("detailed")}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition-colors cursor-pointer ${
                telemetryDensity === "detailed"
                  ? "bg-[var(--sys-accent)] text-white shadow-xs"
                  : "text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
              }`}
            >
              DETAILED
            </button>
            <button
              type="button"
              onClick={() => setTelemetryDensity("compact")}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition-colors cursor-pointer ${
                telemetryDensity === "compact"
                  ? "bg-[var(--sys-accent)] text-white shadow-xs"
                  : "text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
              }`}
            >
              COMPACT
            </button>
          </div>
        </div>
      </div>

      {/* ── Control Mode & AI Detection Authoritative Control Bars ── */}
      <ControlModeSelector />
      <AIDetectionControlBar />

      {/* ═══════════════════════════════════════════════════════════════
          2. DUAL-VIEWPORT SPLIT SCREEN (Video Left, Map Right)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ── PANEL 1: AI Vision Intelligence Viewport (Video) ── */}
        <div
          className={`transition-all duration-300 ${
            expandedPanel === "video"
              ? "lg:col-span-12"
              : expandedPanel === "map"
                ? "hidden"
                : "lg:col-span-6"
          }`}
        >
          <div className="flex flex-col rounded-3xl overflow-hidden border border-[var(--sys-border)] bg-[var(--sys-bg-secondary)] shadow-xl">
            {/* Panel Top Header Bar */}
            <div className="flex items-center justify-between px-4 py-2.5 bg-[var(--sys-bg-tertiary)] border-b border-[var(--sys-border)] font-mono text-xs">
              <div className="flex items-center gap-2">
                <Video className="w-4 h-4 text-sky-400" />
                <span className="font-bold text-[var(--sys-text-primary)] uppercase">
                  AI VISION // LIVE STREAM
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-[color-mix(in_srgb,var(--sys-accent)_10%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] text-[var(--sys-accent)]">
                  OV2640 VGA
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] text-emerald-400 font-bold bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30">
                  YOLOv8-N (18ms)
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setExpandedPanel(
                      expandedPanel === "video" ? "none" : "video",
                    )
                  }
                  className="p-1 rounded-lg bg-[var(--sys-bg-secondary)] hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] transition-colors cursor-pointer"
                  title={
                    expandedPanel === "video"
                      ? "Restore Split Screen"
                      : "Expand Video Viewport"
                  }
                  aria-label="Toggle Full Viewport Video"
                >
                  {expandedPanel === "video" ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Video Viewport Stream Container */}
            <div className="h-[460px] w-full bg-black relative">
              <LiveVideoPlayer streamUrl="/api/bot1/stream" />
            </div>

            {/* Sub-viewport Quick Bar */}
            <div className="flex items-center justify-between px-4 py-2 bg-[var(--sys-bg-tertiary)] border-t border-[var(--sys-border)] text-[11px] font-mono text-[var(--sys-text-secondary)]">
              <span>PORT 81 &bull; DIRECT-TO-PSRAM</span>
              <span className="text-emerald-400 font-bold">
                &bull; 0.50m COLLISION GUARD ACTIVE
              </span>
            </div>
          </div>
        </div>

        {/* ── PANEL 2: Spatial Intelligence & Geofence (Map) ── */}
        <div
          className={`transition-all duration-300 ${
            expandedPanel === "map"
              ? "lg:col-span-12"
              : expandedPanel === "video"
                ? "hidden"
                : "lg:col-span-6"
          }`}
        >
          <div className="flex flex-col rounded-3xl overflow-hidden border border-[var(--sys-border)] bg-[var(--sys-bg-secondary)] shadow-xl">
            {/* Panel Top Header Bar & Mode Switcher */}
            <div className="flex items-center justify-between px-4 py-2.5 bg-[var(--sys-bg-tertiary)] border-b border-[var(--sys-border)] font-mono text-xs">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-sky-400" />
                <span className="font-bold text-[var(--sys-text-primary)] uppercase">
                  SPATIAL INTELLIGENCE
                </span>
                <span className="hidden sm:inline-block text-[10px] text-[var(--sys-text-secondary)]">
                  {currentLat.toFixed(4)}°, {currentLng.toFixed(4)}°
                </span>
              </div>

              <div className="flex items-center gap-2">
                {/* Segmented GIS vs Radar Switch */}
                <div className="flex items-center p-0.5 rounded-xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)]">
                  <button
                    type="button"
                    onClick={() => setMapMode("gis")}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition-colors cursor-pointer ${
                      mapMode === "gis"
                        ? "bg-[var(--sys-accent)] text-white shadow-xs"
                        : "text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
                    }`}
                  >
                    <Layers className="w-3 h-3" />
                    <span>GIS MAP</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapMode("radar")}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition-colors cursor-pointer ${
                      mapMode === "radar"
                        ? "bg-[var(--sys-accent)] text-white shadow-xs"
                        : "text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
                    }`}
                  >
                    <Radar className="w-3 h-3" />
                    <span>RADAR</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setExpandedPanel(expandedPanel === "map" ? "none" : "map")
                  }
                  className="p-1 rounded-lg bg-[var(--sys-bg-secondary)] hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] transition-colors cursor-pointer"
                  title={
                    expandedPanel === "map"
                      ? "Restore Split Screen"
                      : "Expand Map Viewport"
                  }
                  aria-label="Toggle Full Viewport Map"
                >
                  {expandedPanel === "map" ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Live Map Render Area */}
            <div className="h-[460px] w-full relative bg-[var(--sys-bg-secondary)]">
              {mapMode === "gis" ? (
                <GoogleLiveMap
                  gps={telemetry?.gps}
                  geofence={telemetry?.geofence}
                  vehicleId={selectedRobotId}
                  height="100%"
                />
              ) : (
                <LiveGeofenceMap
                  gps={telemetry?.gps}
                  geofence={telemetry?.geofence}
                />
              )}
            </div>

            {/* Sub-viewport Geofence Bar */}
            <div className="flex items-center justify-between px-4 py-2 bg-[var(--sys-bg-tertiary)] border-t border-[var(--sys-border)] text-[11px] font-mono text-[var(--sys-text-secondary)]">
              <span>
                NEAREST:{" "}
                <strong className="text-[var(--sys-text-primary)]">
                  {zoneName}
                </strong>{" "}
                ({distanceToZone}m)
              </span>
              <span
                className={
                  isRestricted
                    ? "text-amber-400 font-bold"
                    : "text-emerald-400 font-bold"
                }
              >
                {isRestricted ? "THROTTLED: 100 PWM" : "SPEED: 255 PWM (FULL)"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Real-Time AI Autonomous Decision & 3-Sector Spatial Radar HUD ── */}
      <AIDecisionHUD />

      {/* ═══════════════════════════════════════════════════════════════
          3. UNIFIED VEHICLE INTELLIGENCE CONSOLE (Grouped Telemetry)
          ═══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* ── CARD 1: Drive Kinematics Console ── */}
        <div className="flex flex-col justify-between p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-md">
          <div className="flex items-center justify-between border-b border-[var(--sys-border)] pb-3 font-mono">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-sky-400" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--sys-text-primary)]">
                Drive Kinematics
              </h2>
            </div>
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-xs font-bold text-[var(--sys-text-primary)]">
              {getDirectionIcon(motorDirection)}
              <span>{motorDirection}</span>
            </div>
          </div>

          {/* Radial Dual Speed Gauges */}
          <div className="flex items-center justify-around py-4">
            <div className="flex flex-col items-center">
              <MotorSpeedGauge label="Left Drive" pwm={leftPWM} size={105} />
              <span className="text-[9px] font-mono text-[var(--sys-text-secondary)] mt-0.5">
                CH-A (GPIO32)
              </span>
            </div>

            <div className="h-24 w-[1px] bg-[var(--sys-border)] hidden sm:block opacity-60" />

            <div className="flex flex-col items-center">
              <MotorSpeedGauge label="Right Drive" pwm={rightPWM} size={105} />
              <span className="text-[9px] font-mono text-[var(--sys-text-secondary)] mt-0.5">
                CH-B (GPIO14)
              </span>
            </div>
          </div>

          {/* Kinematic Parameters */}
          <div className="space-y-1.5 pt-3 border-t border-[var(--sys-border)] font-mono text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--sys-text-secondary)]">
                GROUND SPEED:
              </span>
              <strong className="text-emerald-400">
                {gpsSpeed.toFixed(1)} km/h
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--sys-text-secondary)]">
                PWM FREQUENCY:
              </span>
              <span className="text-[var(--sys-text-primary)]">
                1000 Hz (8-Bit)
              </span>
            </div>
          </div>
        </div>

        {/* ── CARD 2: Safety & Collision Awareness Array ── */}
        <div className="flex flex-col justify-between p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-md">
          <div className="flex items-center justify-between border-b border-[var(--sys-border)] pb-3 font-mono">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-400" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--sys-text-primary)]">
                Safety &amp; Collision Array
              </h2>
            </div>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                isObstacleHazard
                  ? "bg-rose-500/20 border-rose-500/50 text-rose-300 animate-pulse"
                  : "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
              }`}
            >
              SONAR: {ultrasonicCm < 900 ? `${ultrasonicCm} cm` : "CLEAR"}
            </span>
          </div>

          {/* 4-Quadrant IR Sensor Channels */}
          <div className="grid grid-cols-2 gap-2 py-3 font-mono text-xs">
            {[
              {
                label: "FL",
                name: "Front-Left",
                active: telemetry?.ir.frontLeft,
              },
              {
                label: "FR",
                name: "Front-Right",
                active: telemetry?.ir.frontRight,
              },
              {
                label: "RL",
                name: "Rear-Left",
                active: telemetry?.ir.rearLeft,
              },
              {
                label: "RR",
                name: "Rear-Right",
                active: telemetry?.ir.rearRight,
              },
            ].map((sensor) => (
              <div
                key={sensor.label}
                className={`p-2 rounded-xl border text-center transition-colors ${
                  sensor.active
                    ? "bg-rose-500/20 border-rose-500/50 text-rose-300 font-bold"
                    : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)]"
                }`}
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold">{sensor.label}</span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${sensor.active ? "bg-rose-400 animate-ping" : "bg-slate-600"}`}
                  />
                </div>
                <div className="text-[11px] font-bold mt-0.5">
                  {sensor.active ? "OBSTACLE" : "CLEAR"}
                </div>
              </div>
            ))}
          </div>

          {/* Geofence Proximity Meter */}
          <div className="pt-2 border-t border-[var(--sys-border)]">
            <GeofenceProximityBar
              distanceM={distanceToZone}
              zoneName={zoneName}
              isInside={isRestricted}
            />
          </div>
        </div>

        {/* ── CARD 3: Hardware Diagnostics & Atmospheric Conditions ── */}
        <div className="flex flex-col justify-between p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-md">
          <div className="flex items-center justify-between border-b border-[var(--sys-border)] pb-3 font-mono">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-purple-400" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--sys-text-primary)]">
                Hardware &amp; Atmosphere
              </h2>
            </div>
            <span className="text-[10px] text-emerald-400 font-bold">
              240 MHz DUAL
            </span>
          </div>

          {/* Battery State Gauge */}
          <div className="py-2">
            <BatteryGauge voltageV={voltage} percentEstimate={soc} />
          </div>

          {/* Environmental Sensors & Free Heap */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--sys-border)] font-mono text-xs">
            <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col justify-between">
              <div className="flex items-center justify-between text-[10px] text-[var(--sys-text-secondary)]">
                <span>TEMP</span>
                <Thermometer className="w-3 h-3 text-rose-400" />
              </div>
              <div className="text-base font-bold text-[var(--sys-text-primary)] mt-1">
                {tempC.toFixed(1)}°C
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col justify-between">
              <div className="flex items-center justify-between text-[10px] text-[var(--sys-text-secondary)]">
                <span>HUMIDITY</span>
                <Droplets className="w-3 h-3 text-sky-400" />
              </div>
              <div className="text-base font-bold text-[var(--sys-text-primary)] mt-1">
                {humidity.toFixed(0)}%
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 text-[11px] font-mono text-[var(--sys-text-secondary)]">
            <span>
              UPTIME:{" "}
              <strong className="text-[var(--sys-text-primary)]">
                {uptimeSec}s
              </strong>
            </span>
            <span>
              HEAP:{" "}
              <strong className="text-[var(--sys-text-primary)]">
                {freeHeapKB} KB
              </strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
