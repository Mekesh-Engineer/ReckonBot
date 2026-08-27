"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Cpu,
  Camera,
  Wifi,
  Radio,
  Zap,
  Activity,
  Shield,
  ShieldAlert,
  Sliders,
  Sparkles,
  Compass,
  ArrowUp,
  Battery,
  Gauge,
  Eye,
} from "lucide-react";
import { useSystemStore } from "@/store/systemStore";
import { useVideoStore } from "@/store/videoStore";

export function DigitalTwinView() {
  const { telemetry, connectionStatus, botStatus } = useSystemStore();
  const { isStreaming, fps } = useVideoStore();

  const isConnected = connectionStatus === "connected" && botStatus === "ONLINE";

  const leftPWM = telemetry?.motors.leftPWM ?? (isConnected ? 140 : 0);
  const rightPWM = telemetry?.motors.rightPWM ?? (isConnected ? 140 : 0);
  const direction = telemetry?.motors.direction ?? (isConnected ? "FORWARD" : "STOP");

  const ultrasonicCm = telemetry?.ultrasonic.distanceCm ?? (isConnected ? 45 : 999);
  const isObstacle = ultrasonicCm < 20;

  const headingDeg = telemetry?.gps.headingDeg ?? 45;
  const batteryV = telemetry?.battery.voltageV ?? 12.2;
  const batterySoc = telemetry?.battery.percentEstimate ?? 84;
  const rssi = telemetry?.system.wifiRssiDbm ?? -54;

  const ir = telemetry?.ir ?? {
    frontLeft: false,
    frontRight: false,
    rearLeft: false,
    rearRight: false,
  };

  return (
    <div className="relative w-full rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] p-6 overflow-hidden shadow-xl">
      {/* Background Accent Grid */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle, var(--sys-accent) 1px, transparent 1px)`,
          backgroundSize: "20px 20px",
        }}
      />

      {/* Header */}
      <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-[var(--sys-border)] relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-purple-500/15 border border-purple-500/30 text-purple-400">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold font-mono tracking-tight text-[var(--sys-text-primary)] flex items-center gap-2">
              <span>DIGITAL TWIN SIMULATION</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/20">
                2D CHASSIS HUD
              </span>
            </h3>
            <p className="text-[11px] font-mono text-[var(--sys-text-secondary)]">
              Real-time physical rover orientation, actuators & sensor beams
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <div className="flex items-center gap-1.5 text-[var(--sys-text-secondary)]">
            <Compass className="w-3.5 h-3.5 text-cyan-400" />
            <span>HEADING:</span>
            <span className="font-bold text-[var(--sys-text-primary)]">{headingDeg}°</span>
          </div>
        </div>
      </div>

      {/* Main Digital Twin Interactive Blueprint */}
      <div className="relative w-full h-[320px] flex items-center justify-center select-none">
        {/* Sonar Sensor Wave Emitting from Front */}
        {isConnected && (
          <motion.div
            className="absolute top-8 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none z-0"
            animate={{ opacity: [0.2, 0.8, 0], scale: [0.8, 1.4, 1.8] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
          >
            <div
              className={`w-36 h-16 rounded-t-full border-t-2 border-x ${
                isObstacle ? "border-rose-500/60 bg-rose-500/10" : "border-cyan-500/50 bg-cyan-500/10"
              }`}
            />
          </motion.div>
        )}

        {/* Rover Chassis Graphic */}
        <motion.div
          className="relative w-48 h-64 rounded-3xl bg-[var(--sys-bg-tertiary)] border-2 border-cyan-500/40 shadow-[0_0_30px_rgba(6,182,212,0.15)] flex flex-col justify-between p-3.5 z-10 backdrop-blur-sm"
          animate={{
            rotate: isConnected && direction === "LEFT" ? -4 : isConnected && direction === "RIGHT" ? 4 : 0,
          }}
          transition={{ duration: 0.3 }}
        >
          {/* Front Perimeter / Ultrasonic Sensor */}
          <div className="flex flex-col items-center">
            {/* Front Arrow Direction */}
            <div className="flex items-center gap-1 text-[9px] font-mono font-bold text-cyan-400 mb-1">
              <ArrowUp className="w-3 h-3 animate-bounce" />
              <span>FRONT</span>
            </div>

            {/* Ultrasonic Sensor Eyes */}
            <div
              className={`flex items-center justify-center gap-3 px-3 py-1 rounded-full border ${
                isObstacle
                  ? "bg-rose-500/20 border-rose-500/50 text-rose-400"
                  : "bg-cyan-500/10 border-cyan-500/30 text-cyan-400"
              }`}
            >
              <div className="w-2.5 h-2.5 rounded-full bg-current" />
              <span className="text-[9px] font-mono font-bold">
                HC-SR04: {ultrasonicCm < 999 ? `${ultrasonicCm}cm` : "CLEAR"}
              </span>
              <div className="w-2.5 h-2.5 rounded-full bg-current" />
            </div>

            {/* Front IR Proximity Status */}
            <div className="flex justify-between w-full mt-1.5 px-2 text-[8px] font-mono">
              <span className={ir.frontLeft ? "text-rose-400 font-bold" : "text-slate-500"}>
                IR-FL: {ir.frontLeft ? "TRIGGER" : "OK"}
              </span>
              <span className={ir.frontRight ? "text-rose-400 font-bold" : "text-slate-500"}>
                IR-FR: {ir.frontRight ? "TRIGGER" : "OK"}
              </span>
            </div>
          </div>

          {/* Center Platform: ESP32 MCU & ESP32-CAM Elevated Mount */}
          <div className="flex flex-col items-center gap-2 py-2 px-2.5 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)]">
            {/* ESP32-CAM Node */}
            <div className="w-full flex items-center justify-between px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono">
              <div className="flex items-center gap-1.5">
                <Camera className="w-3 h-3" />
                <span className="font-bold">OV2640</span>
              </div>
              <span>{isStreaming ? `${fps > 0 ? fps : 30} FPS` : "STANDBY"}</span>
            </div>

            {/* ESP32 Master DevKit */}
            <div className="w-full flex items-center justify-between px-2 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 text-[10px] font-mono">
              <div className="flex items-center gap-1.5">
                <Cpu className="w-3 h-3" />
                <span className="font-bold">WROOM-32</span>
              </div>
              <span>{isConnected ? "10Hz" : "OFFLINE"}</span>
            </div>
          </div>

          {/* Left / Right Wheels & Drive PWM */}
          <div className="absolute -left-3.5 top-8 w-3 h-14 rounded-md bg-slate-800 border border-cyan-500/50 shadow-md" />
          <div className="absolute -left-3.5 bottom-8 w-3 h-14 rounded-md bg-slate-800 border border-cyan-500/50 shadow-md" />

          <div className="absolute -right-3.5 top-8 w-3 h-14 rounded-md bg-slate-800 border border-cyan-500/50 shadow-md" />
          <div className="absolute -right-3.5 bottom-8 w-3 h-14 rounded-md bg-slate-800 border border-cyan-500/50 shadow-md" />

          {/* Rear Battery & Wi-Fi Station */}
          <div className="flex flex-col items-center">
            <div className="w-full flex items-center justify-between px-2 py-1 rounded-lg bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-[9px] font-mono text-[var(--sys-text-secondary)]">
              <div className="flex items-center gap-1">
                <Battery className="w-3 h-3 text-emerald-400" />
                <span className="text-[var(--sys-text-primary)] font-bold">{batteryV.toFixed(1)}V</span>
              </div>
              <div className="flex items-center gap-1">
                <Wifi className="w-3 h-3 text-cyan-400" />
                <span>{rssi} dBm</span>
              </div>
            </div>

            <div className="text-[9px] font-mono text-[var(--sys-text-secondary)] uppercase mt-1">
              {direction} • PWM: {leftPWM}/{rightPWM}
            </div>
          </div>
        </motion.div>
      </div>

      {/* Bottom Key Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-2 pt-4 border-t border-[var(--sys-border)] text-xs font-mono">
        <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
          <span className="text-[10px] text-[var(--sys-text-secondary)] block">Motor State</span>
          <span className="font-bold text-cyan-400">{direction} ({leftPWM} PWM)</span>
        </div>

        <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
          <span className="text-[10px] text-[var(--sys-text-secondary)] block">Proximity Guard</span>
          <span className={`font-bold ${isObstacle ? "text-rose-400" : "text-emerald-400"}`}>
            {isObstacle ? "HAZARD (<20cm)" : "NOMINAL"}
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
          <span className="text-[10px] text-[var(--sys-text-secondary)] block">Battery SoC</span>
          <span className="font-bold text-emerald-400">{batterySoc}% ({batteryV.toFixed(1)}V)</span>
        </div>

        <div className="p-2.5 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
          <span className="text-[10px] text-[var(--sys-text-secondary)] block">Camera Stream</span>
          <span className="font-bold text-purple-400">{isStreaming ? "MJPEG ACTIVE" : "STANDBY"}</span>
        </div>
      </div>
    </div>
  );
}
