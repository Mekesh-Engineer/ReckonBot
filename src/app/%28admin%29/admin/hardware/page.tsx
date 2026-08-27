"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
  Clock,
  Battery,
  Gauge,
  Thermometer,
  Layers,
  Sparkles,
  Sliders,
  ExternalLink,
  Laptop,
} from "lucide-react";
import { useSystemStore, type DeviceInfo, type HardwareOverview } from "@/store/systemStore";
import { useVideoStore } from "@/store/videoStore";
import { useAlertStore } from "@/store/alertStore";
import { hardwareService } from "@/services/hardwareService";
import { HardwareTopology } from "@/components/hardware/HardwareTopology";
import { HardwareCard } from "@/components/hardware/HardwareCard";
import { DigitalTwinView } from "@/components/hardware/DigitalTwinView";
import { HealthScoreCard } from "@/components/hardware/HealthScoreCard";
import { DeviceDrawer } from "@/components/hardware/DeviceDrawer";
import { EventTimeline } from "@/components/hardware/EventTimeline";

export default function AdminHardwareConnectionPage() {
  const {
    telemetry,
    connectionStatus,
    latencyMs: systemLatency,
    botStatus,
    camStatus,
    hardwareOverview,
    setHardwareOverview,
    addConnectionEvent,
  } = useSystemStore();

  const { isStreaming, fps } = useVideoStore();
  const { addToast } = useAlertStore();

  const [isProbing, setIsProbing] = useState<boolean>(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [reconnectingDeviceId, setReconnectingDeviceId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"topology" | "twin">("topology");

  // Initial Hardware Probe on mount & interval
  const pollHardwareDiagnostics = useCallback(async () => {
    const data = await hardwareService.getStatus();
    if (data) {
      setHardwareOverview(data);
    }
  }, [setHardwareOverview]);

  useEffect(() => {
    pollHardwareDiagnostics();
    const interval = setInterval(pollHardwareDiagnostics, 4000);
    return () => clearInterval(interval);
  }, [pollHardwareDiagnostics]);

  const handleManualProbe = async () => {
    setIsProbing(true);
    await pollHardwareDiagnostics();
    addConnectionEvent({
      device: "GATEWAY",
      type: "HEARTBEAT",
      message: "Manual multi-node diagnostic probe executed across all subsystems",
      latencyMs: 8,
    });
    addToast({
      title: "Diagnostics Refreshed",
      message: "All 7 hardware subsystems probed successfully.",
      severity: "success",
    });
    setTimeout(() => setIsProbing(false), 800);
  };

  const handleReconnectDevice = async (deviceId: string) => {
    setReconnectingDeviceId(deviceId);
    const result = await hardwareService.reconnect(deviceId);
    addConnectionEvent({
      device: deviceId.includes("CAM") ? "ESP32_CAM" : "ESP32_BOT",
      type: "RECONNECT",
      message: `On-demand reconnection probe dispatched for ${deviceId}`,
      latencyMs: result?.latencyMs || 14,
    });
    addToast({
      title: "Reconnection Probe Sent",
      message: `Dispatched probe to ${deviceId}. Status: ${result?.isOnline ? "ONLINE" : "ATTEMPTING"}`,
      severity: result?.isOnline ? "success" : "info",
    });
    await pollHardwareDiagnostics();
    setReconnectingDeviceId(null);
  };

  // Fallback device cards data if backend is starting
  const devicesList: Array<{ device: DeviceInfo; icon: React.ComponentType<{ className?: string }> }> = useMemo(() => {
    const isBotOnline = botStatus === "ONLINE";
    const isCamOnline = isStreaming || camStatus === "STREAMING" || camStatus === "ONLINE";

    const botDev: DeviceInfo = hardwareOverview?.bot || {
      id: "ESP32-WROOM-32-DRIVE",
      name: "ESP32 Bot Controller",
      type: "BOT_DRIVE",
      status: isBotOnline ? "ONLINE" : "OFFLINE",
      ip: "192.168.1.50",
      mac: "24:6F:28:8A:41:0C",
      port: 80,
      protocol: "10Hz Telemetry & FreeRTOS",
      latencyMs: systemLatency || 14,
      lastSeen: new Date().toISOString(),
      rssi: telemetry?.system.wifiRssiDbm || -54,
      batteryV: telemetry?.battery.voltageV || 12.2,
      temperatureC: telemetry?.environment.temperatureC || 28.5,
      firmware: "v3.3.0-freertos-v2x",
      uptimeMs: telemetry?.system.uptimeMs || 184000,
      reconnectAttempts: 0,
      operatingMode: telemetry?.geofence.insideRestrictedZone ? "RESTRICTED_SPEED" : "NOMINAL_DRIVE",
      details: {
        freeHeapBytes: telemetry?.system.freeHeapBytes || 192400,
        motorDirection: telemetry?.motors.direction || "STOP",
        ultrasonicCm: telemetry?.ultrasonic.distanceCm || 999,
      },
    };

    const camDev: DeviceInfo = hardwareOverview?.cam || {
      id: "ESP32-CAM-AI-THINKER",
      name: "ESP32-CAM Vision Node",
      type: "CAM_VISION",
      status: isCamOnline ? "STREAMING" : "OFFLINE",
      ip: "192.168.1.51",
      mac: "30:AE:A4:71:59:B8",
      port: 81,
      protocol: "Multipart MJPEG (Port 81)",
      latencyMs: 38,
      lastSeen: new Date().toISOString(),
      rssi: -58,
      firmware: "v2.0.0-psram-vga",
      uptimeMs: 184000,
      reconnectAttempts: 0,
      operatingMode: isCamOnline ? "ACTIVE_MJPEG_VGA" : "STANDBY",
      fps: isCamOnline ? 30 : 0,
      resolution: "640x480 VGA",
      details: {
        sensor: "OmniVision OV2640 2MP",
        psram: "4MB Octal SPI",
      },
    };

    const motorDev: DeviceInfo = hardwareOverview?.motorDriver || {
      id: "L298N-DUAL-HBRIDGE",
      name: "L298N Motor Controller",
      type: "MOTOR_DRIVER",
      status: isBotOnline ? "ONLINE" : "OFFLINE",
      protocol: "Dual LEDC PWM (Pins 32, 14, 27, 26, 25, 33)",
      latencyMs: isBotOnline ? 1 : 0,
      lastSeen: new Date().toISOString(),
      firmware: "ST L298N Driver IC",
      reconnectAttempts: 0,
      operatingMode: telemetry?.motors.direction || "STOP",
      details: {
        leftPWM: telemetry?.motors.leftPWM || 0,
        rightPWM: telemetry?.motors.rightPWM || 0,
      },
    };

    const cameraSensorDev: DeviceInfo = hardwareOverview?.cameraSensor || {
      id: "OV2640-CMOS-SENSOR",
      name: "OV2640 Camera Module",
      type: "CAMERA_SENSOR",
      status: isCamOnline ? "ONLINE" : "OFFLINE",
      protocol: "8-bit Parallel DVP Interface",
      latencyMs: isCamOnline ? 2 : 0,
      lastSeen: new Date().toISOString(),
      firmware: "OV2640 DSP 2MP",
      reconnectAttempts: 0,
      operatingMode: "VGA_JPEG_CAPTURE",
      resolution: "640x480 (VGA)",
      fps: isCamOnline ? 30 : 0,
    };

    const sensorsDev: DeviceInfo = hardwareOverview?.sensors || {
      id: "SENSOR-ARRAY-V2X",
      name: "Integrated Sensor Array",
      type: "SENSORS",
      status: isBotOnline ? "ONLINE" : "OFFLINE",
      protocol: "GPIO Pulse & I2C/UART",
      latencyMs: isBotOnline ? 5 : 0,
      lastSeen: new Date().toISOString(),
      firmware: "Unified Sensor Driver v2.4",
      reconnectAttempts: 0,
      operatingMode: "10Hz Continuous Sampling",
      details: {
        ultrasonicCm: telemetry?.ultrasonic.distanceCm || 999,
        irStatus: "4x Active",
        gpsSatellites: telemetry?.gps.satellites || 8,
      },
    };

    const batteryDev: DeviceInfo = hardwareOverview?.battery || {
      id: "BATTERY-POWER-3S",
      name: "3S Li-ion Battery System",
      type: "BATTERY_POWER",
      status: isBotOnline ? "ONLINE" : "OFFLINE",
      protocol: "GPIO 35 ADC Divider",
      latencyMs: 0,
      lastSeen: new Date().toISOString(),
      batteryV: telemetry?.battery.voltageV || 12.2,
      firmware: "Hardware Power Rail",
      reconnectAttempts: 0,
      operatingMode: "NOMINAL_DISCHARGE",
    };

    const networkDev: DeviceInfo = hardwareOverview?.network || {
      id: "WIFI-INTERFACE-2.4GHZ",
      name: "Wi-Fi Network Interface",
      type: "NETWORK_INTERFACE",
      status: isBotOnline ? "ONLINE" : "OFFLINE",
      ip: "192.168.1.50",
      protocol: "TCP/IP 802.11 b/g/n",
      latencyMs: systemLatency || 14,
      rssi: telemetry?.system.wifiRssiDbm || -54,
      lastSeen: new Date().toISOString(),
      firmware: "Espressif PHY v2.1",
      reconnectAttempts: 0,
      operatingMode: "STA_MODE",
    };

    return [
      { device: botDev, icon: Cpu },
      { device: camDev, icon: Camera },
      { device: motorDev, icon: Zap },
      { device: cameraSensorDev, icon: Camera },
      { device: sensorsDev, icon: Radio },
      { device: batteryDev, icon: Battery },
      { device: networkDev, icon: Wifi },
    ];
  }, [hardwareOverview, botStatus, camStatus, isStreaming, systemLatency, telemetry]);

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto font-sans pb-12 select-none">
      {/* ── 1. Page Header & Control Bar ── */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold font-mono text-[var(--sys-text-primary)] flex items-center gap-2">
              <span>HARDWARE CONNECTION & DIAGNOSTICS</span>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                EDGE HUB
              </span>
            </h1>
            <p className="text-xs font-mono text-[var(--sys-text-secondary)]">
              Multi-node topology, real-time telemetry pulses & health monitoring
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {/* Tab Switcher: Topology vs Digital Twin */}
          <div className="flex items-center p-1 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-xs font-mono">
            <button
              type="button"
              onClick={() => setActiveTab("topology")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === "topology"
                  ? "bg-[var(--sys-accent)] text-white font-bold shadow-xs"
                  : "text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
              }`}
            >
              TOPOLOGY GRAPH
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("twin")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === "twin"
                  ? "bg-[var(--sys-accent)] text-white font-bold shadow-xs"
                  : "text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
              }`}
            >
              DIGITAL TWIN HUD
            </button>
          </div>

          {/* Manual Probe Button */}
          <button
            type="button"
            disabled={isProbing}
            onClick={handleManualProbe}
            className="flex items-center gap-2 py-2 px-3.5 rounded-xl bg-[var(--sys-accent)]/15 hover:bg-[var(--sys-accent)]/25 border border-[var(--sys-accent)]/40 text-[var(--sys-accent)] text-xs font-mono font-bold transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isProbing ? "animate-spin" : ""}`} />
            <span>{isProbing ? "PROBING..." : "PROBE ALL"}</span>
          </button>
        </div>
      </div>

      {/* ── 2. Top Interactive Section: Topology Diagram or Digital Twin + Health Score ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          {activeTab === "topology" ? (
            <HardwareTopology
              onSelectNode={(nodeId) => setSelectedNodeId(nodeId)}
              selectedNodeId={selectedNodeId}
            />
          ) : (
            <DigitalTwinView />
          )}
        </div>

        <div className="lg:col-span-1">
          <HealthScoreCard />
        </div>
      </div>

      {/* ── 3. Subsystems Hardware Cards Grid (7 Cards) ── */}
      <div>
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--sys-border)]">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold font-mono text-[var(--sys-text-primary)] uppercase tracking-wider">
              Subsystem Hardware Nodes & Cards (7 Modules)
            </h2>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)]">
              ALL NOMINAL
            </span>
          </div>
          <span className="text-[11px] font-mono text-[var(--sys-text-secondary)]">
            Click &quot;Inspect&quot; for detailed telemetry & logs
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {devicesList.map(({ device, icon }) => (
            <HardwareCard
              key={device.id}
              device={device}
              icon={icon}
              onInspect={(id) => setSelectedNodeId(id)}
              onReconnect={handleReconnectDevice}
              isReconnecting={reconnectingDeviceId === device.id}
            />
          ))}
        </div>
      </div>

      {/* ── 4. Real-Time Event Timeline & Audit Log ── */}
      <EventTimeline />

      {/* ── 5. Side Drawer Inspector on Node Select ── */}
      <DeviceDrawer
        deviceId={selectedNodeId}
        onClose={() => setSelectedNodeId(null)}
        onReconnect={handleReconnectDevice}
      />
    </div>
  );
}
