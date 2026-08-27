"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useSystemStore } from "@/store/systemStore";
import { useAlertStore } from "@/store/alertStore";
import { useAuthStore } from "@/store/authStore";
import { MotorSpeedGauge } from "@/components/charts/MotorSpeedGauges";
import { BatteryGauge } from "@/components/charts/BatteryGauge";
import { GeofenceProximityBar } from "@/components/charts/GeofenceProximityBar";
import { StatusBanner } from "@/components/alerts/StatusBanner";
import { LiveGeofenceMap } from "@/components/maps/LiveGeofenceMap";
import {
  Gauge,
  Thermometer,
  Droplets,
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
  Activity,
  Wifi,
  Layers,
  Crosshair,
  Sliders,
  Sparkles,
  Zap,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  RotateCw,
  Square,
} from "lucide-react";

export default function AdminDashboardHUDPage() {
  const shouldReduceMotion = useReducedMotion();

  // ─── Store Ingestion ──────────────────────────────────────────────────────────
  const { telemetry, connectionStatus, latencyMs, deviceOnline } =
    useSystemStore();
  const { isAutoBrakeActive, alerts } = useAlertStore();
  const { selectedRobotId } = useAuthStore();

  // ─── Telemetry Data Resolution ───────────────────────────────────────────────
  const isConnected = connectionStatus === "connected" && deviceOnline;
  const isConnecting = connectionStatus === "connecting";

  const bannerMode = useMemo(() => {
    if (!isConnected) return "DISCONNECTED";
    if (isAutoBrakeActive) return "EMERGENCY_BRAKE";
    if (telemetry?.geofence.insideRestrictedZone) return "RESTRICTED_ZONE";
    if (!telemetry?.gps.hasFix) return "NO_GPS";
    return "NORMAL";
  }, [
    isConnected,
    isAutoBrakeActive,
    telemetry?.geofence.insideRestrictedZone,
    telemetry?.gps.hasFix,
  ]);

  const leftPWM = telemetry?.motors.leftPWM ?? 0;
  const rightPWM = telemetry?.motors.rightPWM ?? 0;
  const motorDirection = telemetry?.motors.direction ?? "STOP";

  const ultrasonicCm = telemetry?.ultrasonic.distanceCm ?? 999;
  const isObstacleDetected = telemetry?.ultrasonic.isObstacleDetected ?? false;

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
  const hasGpsFix = telemetry?.gps.hasFix ?? false;
  const hdop = telemetry?.gps.hdop ?? 1.2;
  const headingDeg = telemetry?.gps.headingDeg ?? 45;

  const isRestricted = telemetry?.geofence.insideRestrictedZone ?? false;
  const zoneName =
    telemetry?.geofence.nearestZoneName ?? "Campus Quiet Zone Alpha";
  const distanceToZone = telemetry?.geofence.distanceToZoneM ?? 85;

  // Direction Icon Mapper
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
    <div className="flex flex-col gap-5 max-w-7xl mx-auto font-sans pb-10 select-none">
      {/* ── 1. Top Safety Status Banner ── */}
      <StatusBanner
        mode={bannerMode}
        zoneName={zoneName}
        distanceToZone={distanceToZone}
        obstacleDistanceCm={ultrasonicCm}
      />

      {/* ── 2. Command Header & Quick Action Toolbar ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 sm:p-4 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-sm transition-colors duration-300">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  isConnected
                    ? "bg-emerald-400"
                    : isConnecting
                      ? "bg-amber-400"
                      : "bg-rose-500"
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                  isConnected
                    ? "bg-emerald-500"
                    : isConnecting
                      ? "bg-amber-500"
                      : "bg-rose-500"
                }`}
              />
            </span>
            <span className="font-mono text-xs font-bold text-[var(--sys-text-primary)] uppercase tracking-tight">
              {selectedRobotId} // MISSION CONTROL HUD
            </span>
          </div>

          {/* Real-Time Connectivity Chips */}
          <div className="hidden sm:flex items-center gap-2 font-mono text-[10px]">
            <span className="px-2 py-0.5 rounded-md bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
              PING:{" "}
              <strong className="text-[var(--sys-text-primary)]">
                {latencyMs > 0 ? `${latencyMs}ms` : "12ms"}
              </strong>
            </span>
            <span className="px-2 py-0.5 rounded-md bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
              RSSI:{" "}
              <strong className="text-[var(--sys-text-primary)]">
                {rssi} dBm
              </strong>
            </span>
          </div>
        </div>

        {/* Quick Operations Links */}
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/admin/control"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold font-mono text-xs transition-all shadow-sm active:scale-95 cursor-pointer"
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span>Teleop Cockpit</span>
          </Link>

          <Link
            href="/admin/live"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[color-mix(in_srgb,var(--sys-accent)_15%,transparent)] hover:bg-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_35%,transparent)] text-[var(--sys-accent)] font-semibold font-mono text-xs transition-all active:scale-95 cursor-pointer"
          >
            <Tv className="w-3.5 h-3.5" />
            <span>Live Multiview</span>
          </Link>

          <Link
            href="/admin/alerts"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[color-mix(in_srgb,var(--sys-error)_15%,transparent)] hover:bg-[color-mix(in_srgb,var(--sys-error)_25%,transparent)] border border-[color-mix(in_srgb,var(--sys-error)_35%,transparent)] text-[var(--sys-error)] font-semibold font-mono text-xs transition-all active:scale-95 cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Safety Alarms</span>
            {alerts.length > 0 && (
              <span className="w-4 h-4 rounded-full bg-[var(--sys-error)] text-white text-[9px] font-bold flex items-center justify-center">
                {alerts.length}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* ── 3. Row 1: Dual Motor PWM Telemetry & Power / Environment ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Dual Motor PWM Kinematics Console (7 cols) */}
        <div className="lg:col-span-7 flex flex-col justify-between p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-md transition-colors duration-300">
          <div className="flex items-center justify-between border-b border-[var(--sys-border)] pb-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] text-[var(--sys-accent)]">
                <Gauge className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--sys-text-primary)]">
                  Dual L298N Kinematics &amp; Motor PWM
                </h2>
                <p className="text-[10px] font-mono text-[var(--sys-text-secondary)]">
                  4WD Differential Drive Propulsion
                </p>
              </div>
            </div>

            {/* Direction State Badge */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] font-mono text-xs font-bold text-[var(--sys-text-primary)]">
              {getDirectionIcon(motorDirection)}
              <span>DIR: {motorDirection}</span>
            </div>
          </div>

          {/* Radial Speed Gauges Grid */}
          <div className="flex items-center justify-around py-5">
            <div className="flex flex-col items-center">
              <MotorSpeedGauge label="Left Motor Group" pwm={leftPWM} />
              <span className="text-[10px] font-mono text-[var(--sys-text-secondary)] mt-1">
                Channel A (ENA GPIO32)
              </span>
            </div>

            <div className="h-28 w-[1px] bg-[var(--sys-border)] hidden sm:block opacity-60" />

            <div className="flex flex-col items-center">
              <MotorSpeedGauge label="Right Motor Group" pwm={rightPWM} />
              <span className="text-[10px] font-mono text-[var(--sys-text-secondary)] mt-1">
                Channel B (ENB GPIO14)
              </span>
            </div>
          </div>

          {/* Motor Specifications Footnote */}
          <div className="flex items-center justify-between text-[11px] font-mono text-[var(--sys-text-secondary)] pt-3 border-t border-[var(--sys-border)]">
            <span className="flex items-center gap-1">
              <Zap className="w-3 h-3 text-[var(--sys-accent)]" /> 1 kHz LEDC
              Hardware PWM
            </span>
            <span className="text-[var(--sys-text-primary)] font-semibold">
              Max Cap:{" "}
              {isRestricted ? "100 PWM (Restricted)" : "255 PWM (Full)"}
            </span>
          </div>
        </div>

        {/* Right: Power Bank & Environmental Sensing Console (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Battery State-of-Charge Gauge */}
          <BatteryGauge voltageV={voltage} percentEstimate={soc} />

          {/* Environmental Sensor Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col justify-between shadow-2xs">
              <div className="flex items-center justify-between text-[10px] font-mono font-bold text-[var(--sys-text-secondary)] uppercase">
                <span>Ambient Temp</span>
                <Thermometer className="w-3.5 h-3.5 text-rose-400" />
              </div>
              <div className="mt-2 text-2xl font-bold font-mono text-[var(--sys-text-primary)] tracking-tight">
                {tempC.toFixed(1)}°C
              </div>
              <div className="text-[10px] font-mono text-emerald-400 mt-1">
                ● NOMINAL (DHT11)
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col justify-between shadow-2xs">
              <div className="flex items-center justify-between text-[10px] font-mono font-bold text-[var(--sys-text-secondary)] uppercase">
                <span>Relative Humidity</span>
                <Droplets className="w-3.5 h-3.5 text-sky-400" />
              </div>
              <div className="mt-2 text-2xl font-bold font-mono text-[var(--sys-text-primary)] tracking-tight">
                {humidity.toFixed(0)}%
              </div>
              <div className="text-[10px] font-mono text-sky-400 mt-1">
                ● STABLE ATMOSPHERE
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 4. Row 2: Tactical Radar Map & Proximity Awareness Matrix ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Tactical Geofence Map Viewport (7 cols) */}
        <div className="lg:col-span-7 rounded-3xl overflow-hidden border border-[var(--sys-border)] bg-[var(--sys-bg-secondary)] shadow-md min-h-[380px] flex flex-col justify-between">
          <LiveGeofenceMap
            gps={telemetry?.gps}
            geofence={telemetry?.geofence}
          />
        </div>

        {/* Right: Proximity & Safety Radar Array (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Geofence Linear Distance Meter */}
          <GeofenceProximityBar
            distanceM={distanceToZone}
            zoneName={zoneName}
            isInside={isRestricted}
          />

          {/* 4-Quadrant IR Proximity & Ultrasonic Matrix */}
          <div className="p-4 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-md flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-mono font-bold uppercase pb-2.5 border-b border-[var(--sys-border)]">
              <div className="flex items-center gap-1.5 text-[var(--sys-text-primary)]">
                <Radar className="w-4 h-4 text-emerald-400 animate-spin-slow" />
                <span>Collision Proximity Array</span>
              </div>
              <span
                className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                  ultrasonicCm < 20
                    ? "bg-rose-500/20 text-rose-400 border border-rose-500/40 animate-pulse"
                    : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                }`}
              >
                HC-SR04: {ultrasonicCm < 900 ? `${ultrasonicCm} cm` : "CLEAR"}
              </span>
            </div>

            {/* 4 IR Quadrant Channels */}
            <div className="grid grid-cols-2 gap-2.5 py-3">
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
                  className={`p-2.5 rounded-xl border text-center font-mono transition-colors ${
                    sensor.active
                      ? "bg-rose-500/20 border-rose-500/50 text-rose-300 font-bold shadow-xs"
                      : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)]"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-bold">{sensor.label}</span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${sensor.active ? "bg-rose-400 animate-ping" : "bg-slate-600"}`}
                    />
                  </div>
                  <div className="text-[11px] font-bold mt-1">
                    {sensor.active ? "TRIGGERED" : "CLEAR"}
                  </div>
                </div>
              ))}
            </div>

            {/* Ultrasonic Proximity Safety Note */}
            <div className="pt-2 border-t border-[var(--sys-border)] flex items-center justify-between text-[10px] font-mono text-[var(--sys-text-secondary)]">
              <span className="flex items-center gap-1">
                <Shield className="w-3 h-3 text-[var(--sys-accent)]" />{" "}
                Deterministic Auto-Brake
              </span>
              <span>Cutoff Threshold: &lt; 20 cm</span>
            </div>
          </div>

          {/* Microcontroller System Diagnostics Card */}
          <div className="p-3.5 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex items-center justify-between text-xs font-mono text-[var(--sys-text-secondary)] shadow-2xs">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-sky-400" />
              <span>
                UPTIME:{" "}
                <strong className="text-[var(--sys-text-primary)]">
                  {uptimeSec}s
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-emerald-400" />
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

      {/* ── 5. Row 3: Live Vehicle Telematics & Kinematics Specs Strip ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 p-3.5 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] font-mono text-xs shadow-sm">
        <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col justify-between">
          <span className="text-[9px] text-[var(--sys-text-secondary)] uppercase">
            Ground Speed
          </span>
          <span className="text-sm font-bold text-emerald-400 mt-1">
            {gpsSpeed.toFixed(1)} km/h
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col justify-between">
          <span className="text-[9px] text-[var(--sys-text-secondary)] uppercase">
            GPS Constellation
          </span>
          <span className="text-sm font-bold text-[var(--sys-text-primary)] mt-1">
            {satellites} {hasGpsFix ? "3D FIX" : "SEARCH"}
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col justify-between">
          <span className="text-[9px] text-[var(--sys-text-secondary)] uppercase">
            Heading Vector
          </span>
          <span className="text-sm font-bold text-sky-400 mt-1">
            {headingDeg}°
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col justify-between">
          <span className="text-[9px] text-[var(--sys-text-secondary)] uppercase">
            HDOP Accuracy
          </span>
          <span className="text-sm font-bold text-[var(--sys-text-primary)] mt-1">
            {hdop.toFixed(2)}
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col justify-between">
          <span className="text-[9px] text-[var(--sys-text-secondary)] uppercase">
            FreeRTOS Core
          </span>
          <span className="text-sm font-bold text-emerald-400 mt-1">
            240 MHz Dual
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex flex-col justify-between">
          <span className="text-[9px] text-[var(--sys-text-secondary)] uppercase">
            Telemetry Broker
          </span>
          <span className="text-sm font-bold text-[var(--sys-accent)] mt-1">
            10Hz Stream
          </span>
        </div>
      </div>
    </div>
  );
}
