"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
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
  Copy,
  Check,
  ExternalLink,
  Sliders,
  Server,
  Layers,
  Terminal,
} from "lucide-react";
import { useSystemStore, type DeviceInfo } from "@/store/systemStore";
import { useAlertStore } from "@/store/alertStore";

interface DeviceDrawerProps {
  deviceId: string | null;
  onClose: () => void;
  onReconnect: (deviceId: string) => Promise<void>;
}

export function DeviceDrawer({
  deviceId,
  onClose,
  onReconnect,
}: DeviceDrawerProps) {
  const { hardwareOverview, telemetry } = useSystemStore();
  const { addToast } = useAlertStore();

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isReconnecting, setIsReconnecting] = useState(false);

  if (!deviceId || !hardwareOverview) return null;

  // Find target device matching deviceId
  let targetDevice: DeviceInfo | undefined;
  if (deviceId === "ESP32-WROOM-32-DRIVE" || deviceId === "bot") {
    targetDevice = hardwareOverview.bot;
  } else if (deviceId === "ESP32-CAM-AI-THINKER" || deviceId === "cam") {
    targetDevice = hardwareOverview.cam;
  } else if (deviceId === "L298N-DUAL-HBRIDGE" || deviceId === "motor") {
    targetDevice = hardwareOverview.motorDriver;
  } else if (deviceId === "OV2640-CMOS-SENSOR") {
    targetDevice = hardwareOverview.cameraSensor;
  } else if (deviceId === "SENSOR-ARRAY-V2X") {
    targetDevice = hardwareOverview.sensors;
  } else if (deviceId === "BATTERY-POWER-3S") {
    targetDevice = hardwareOverview.battery;
  } else if (deviceId === "WIFI-INTERFACE-2.4GHZ") {
    targetDevice = hardwareOverview.network;
  } else if (deviceId === "FASTAPI-YOLOV8-PERCEPTION" || deviceId === "ai") {
    targetDevice = hardwareOverview.ai;
  } else {
    targetDevice = hardwareOverview.bot;
  }

  if (!targetDevice) return null;

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    addToast({
      title: "Copied to Clipboard",
      message: `${text} copied successfully`,
      severity: "info",
    });
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleTriggerReconnect = async () => {
    setIsReconnecting(true);
    await onReconnect(targetDevice.id);
    setIsReconnecting(false);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex justify-end">
        {/* Backdrop click to close */}
        <div className="flex-1" onClick={onClose} />

        {/* Drawer Panel */}
        <motion.div
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "spring", damping: 26, stiffness: 220 }}
          className="w-full max-w-lg h-full bg-[var(--sys-bg-secondary)] border-s border-[var(--sys-border)] p-6 shadow-2xl overflow-y-auto flex flex-col justify-between"
        >
          <div>
            {/* Drawer Header */}
            <div className="flex items-center justify-between pb-4 border-b border-[var(--sys-border)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 font-mono font-bold">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold font-mono text-[var(--sys-text-primary)]">
                    {targetDevice.name}
                  </h3>
                  <p className="text-[10px] font-mono text-[var(--sys-text-secondary)]">
                    Hardware Subsystem Diagnostics & Inspector
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 size-8 rounded-lg bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] transition-colors cursor-pointer flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Status Banner */}
            <div className="my-4 p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-mono">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    targetDevice.status === "ONLINE" || targetDevice.status === "STREAMING"
                      ? "bg-emerald-400 animate-ping"
                      : "bg-rose-400"
                  }`}
                />
                <span className="font-bold text-[var(--sys-text-primary)]">
                  {targetDevice.status}
                </span>
              </div>

              <span className="text-[10px] font-mono text-[var(--sys-text-secondary)]">
                {targetDevice.latencyMs > 0 ? `${targetDevice.latencyMs}ms Latency` : "Direct Bus"}
              </span>
            </div>

            {/* Subsystem Technical Attributes */}
            <div className="space-y-3 font-mono text-xs">
              <h4 className="text-[11px] font-bold text-[var(--sys-text-secondary)] uppercase tracking-wider">
                System Identifiers & Network
              </h4>

              <div className="space-y-2">
                {[
                  { label: "Subsystem ID", value: targetDevice.id, copyable: true },
                  { label: "IP Address", value: targetDevice.ip || "127.0.0.1 (Local)", copyable: Boolean(targetDevice.ip) },
                  { label: "MAC Address", value: targetDevice.mac || "24:6F:28:8A:41:0C", copyable: true },
                  { label: "Transport Protocol", value: targetDevice.protocol },
                  { label: "Firmware Build", value: targetDevice.firmware },
                  { label: "Signal Strength", value: targetDevice.rssi ? `${targetDevice.rssi} dBm` : "Bus Direct" },
                  { label: "Last Heartbeat", value: targetDevice.lastSeen ? new Date(targetDevice.lastSeen).toLocaleTimeString() : "Never" },
                  { label: "Operating Mode", value: targetDevice.operatingMode || "NOMINAL" },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="p-2.5 rounded-lg bg-[var(--sys-bg-tertiary)]/70 border border-[var(--sys-border)] flex items-center justify-between"
                  >
                    <span className="text-[var(--sys-text-secondary)] text-[11px]">{row.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--sys-text-primary)] text-[11px]">
                        {row.value}
                      </span>
                      {row.copyable && (
                        <button
                          type="button"
                          onClick={() => handleCopy(row.value, row.label)}
                          className="text-[var(--sys-text-secondary)] hover:text-cyan-400 transition-colors cursor-pointer"
                        >
                          {copiedKey === row.label ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Extended Details / Telemetry Snapshot */}
            {targetDevice.details && (
              <div className="mt-5 space-y-2 font-mono text-xs">
                <h4 className="text-[11px] font-bold text-[var(--sys-text-secondary)] uppercase tracking-wider flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Subsystem Specific Diagnostics</span>
                </h4>

                <div className="p-3 rounded-xl bg-slate-950 border border-[var(--sys-border)] text-slate-300 font-mono text-[11px] overflow-x-auto max-h-48">
                  <pre>{JSON.stringify(targetDevice.details, null, 2)}</pre>
                </div>
              </div>
            )}
          </div>

          {/* Drawer Actions */}
          <div className="pt-6 border-t border-[var(--sys-border)] flex items-center gap-3">
            <button
              type="button"
              disabled={isReconnecting}
              onClick={handleTriggerReconnect}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-mono font-bold transition-all shadow-md cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isReconnecting ? "animate-spin" : ""}`} />
              <span>{isReconnecting ? "PROBING LINK..." : "RECONNECT PROBE"}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 rounded-xl bg-[var(--sys-bg-tertiary)] hover:bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-xs font-mono text-[var(--sys-text-primary)] transition-all cursor-pointer"
            >
              Close
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
