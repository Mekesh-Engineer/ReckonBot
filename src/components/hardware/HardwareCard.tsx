"use client";

import React from "react";
import { motion } from "framer-motion";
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
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import type { DeviceInfo, DeviceState } from "@/store/systemStore";

interface HardwareCardProps {
  device: DeviceInfo;
  icon: React.ComponentType<{ className?: string }>;
  onInspect: (deviceId: string) => void;
  onReconnect?: (deviceId: string) => void;
  isReconnecting?: boolean;
}

export function HardwareCard({
  device,
  icon: Icon,
  onInspect,
  onReconnect,
  isReconnecting = false,
}: HardwareCardProps) {
  const getStatusBadge = (status: DeviceState) => {
    switch (status) {
      case "ONLINE":
      case "STREAMING":
        return {
          icon: CheckCircle2,
          label: status === "STREAMING" ? "STREAMING" : "CONNECTED",
          border: "border-emerald-500/40",
          bg: "bg-emerald-500/10 text-emerald-400",
          dot: "bg-emerald-400 animate-ping",
          glow: "group-hover:shadow-[0_0_25px_rgba(16,185,129,0.2)]",
        };
      case "CONNECTING":
      case "RECONNECTING":
        return {
          icon: RefreshCw,
          label: "CONNECTING",
          border: "border-amber-500/40",
          bg: "bg-amber-500/10 text-amber-400",
          dot: "bg-amber-400 animate-spin",
          glow: "group-hover:shadow-[0_0_25px_rgba(245,158,11,0.2)]",
        };
      case "DEGRADED":
        return {
          icon: AlertTriangle,
          label: "UNSTABLE / DEGRADED",
          border: "border-orange-500/40",
          bg: "bg-orange-500/10 text-orange-400",
          dot: "bg-orange-400",
          glow: "group-hover:shadow-[0_0_25px_rgba(249,115,22,0.2)]",
        };
      default:
        return {
          icon: AlertOctagon,
          label: "DISCONNECTED",
          border: "border-rose-500/30",
          bg: "bg-rose-500/10 text-rose-400",
          dot: "bg-rose-400",
          glow: "group-hover:shadow-[0_0_25px_rgba(244,63,94,0.15)]",
        };
    }
  };

  const statusMeta = getStatusBadge(device.status);
  const StatusIcon = statusMeta.icon;

  const formatUptime = (ms?: number) => {
    if (!ms) return "0m";
    const mins = Math.floor(ms / 60000);
    const hrs = Math.floor(mins / 60);
    if (hrs > 0) return `${hrs}h ${mins % 60}m`;
    return `${mins}m`;
  };

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className={`group relative rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] hover:border-[color-mix(in_srgb,var(--sys-accent)_40%,var(--sys-border))] p-5 transition-all duration-300 shadow-sm flex flex-col justify-between ${statusMeta.glow}`}
    >
      {/* Top Header */}
      <div>
        <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[var(--sys-border)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-accent)] group-hover:scale-105 transition-transform">
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold font-mono text-[var(--sys-text-primary)] leading-snug">
                {device.name}
              </h4>
              <p className="text-[10px] font-mono text-[var(--sys-text-secondary)]">
                ID: <span className="text-[var(--sys-text-primary)]">{device.id}</span>
              </p>
            </div>
          </div>

          {/* Status Badge */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border ${statusMeta.border} ${statusMeta.bg}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
            <span>{statusMeta.label}</span>
          </div>
        </div>

        {/* Network & Hardware Key Identifiers */}
        <div className="grid grid-cols-2 gap-2.5 my-3.5 py-2.5 px-3 rounded-xl bg-[var(--sys-bg-tertiary)]/70 border border-[var(--sys-border)] text-xs font-mono">
          <div>
            <span className="text-[10px] text-[var(--sys-text-secondary)] block">IP & Port</span>
            <span className="font-bold text-[var(--sys-text-primary)] truncate block">
              {device.ip ? `${device.ip}:${device.port || 80}` : "Internal Bus"}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-[var(--sys-text-secondary)] block">MAC Address</span>
            <span className="font-bold text-[var(--sys-text-primary)] truncate block">
              {device.mac || "N/A (Local IC)"}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-[var(--sys-text-secondary)] block">Firmware</span>
            <span className="font-bold text-cyan-400 truncate block">
              {device.firmware}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-[var(--sys-text-secondary)] block">Uptime</span>
            <span className="font-bold text-[var(--sys-text-primary)] truncate block">
              {formatUptime(device.uptimeMs)}
            </span>
          </div>
        </div>

        {/* Live Telemetry Metric Strip */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono mb-3.5">
          <div className="p-2 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
            <span className="text-[9px] text-[var(--sys-text-secondary)] block uppercase">Latency</span>
            <span className="font-bold text-[var(--sys-text-primary)]">
              {device.latencyMs > 0 ? `${device.latencyMs}ms` : "0ms"}
            </span>
          </div>

          <div className="p-2 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
            <span className="text-[9px] text-[var(--sys-text-secondary)] block uppercase">Signal</span>
            <span className="font-bold text-emerald-400">
              {device.rssi ? `${device.rssi} dBm` : "Bus Direct"}
            </span>
          </div>

          <div className="p-2 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
            <span className="text-[9px] text-[var(--sys-text-secondary)] block uppercase">Mode</span>
            <span className="font-bold text-purple-400 truncate block">
              {device.operatingMode || "NOMINAL"}
            </span>
          </div>
        </div>

        {/* Diagnostic / Error Notice if any */}
        {device.errorState && (
          <div className="mb-3.5 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[11px] font-mono flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-snug">{device.errorState}</p>
          </div>
        )}
      </div>

      {/* Footer Controls & Actions */}
      <div className="pt-3 border-t border-[var(--sys-border)] flex items-center justify-between gap-2">
        <div className="text-[10px] font-mono text-[var(--sys-text-secondary)]">
          Reconnects: <span className="font-bold text-[var(--sys-text-primary)]">{device.reconnectAttempts}</span>
        </div>

        <div className="flex items-center gap-2">
          {onReconnect && (
            <button
              type="button"
              disabled={isReconnecting}
              onClick={() => onReconnect(device.id)}
              className="p-1.5 size-8 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)] hover:border-[var(--sys-accent)] transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center"
              title="Trigger reconnect probe"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isReconnecting ? "animate-spin text-[var(--sys-accent)]" : ""}`} />
            </button>
          )}

          <button
            type="button"
            onClick={() => onInspect(device.id)}
            className="flex items-center gap-1.5 py-1.5 px-3 rounded-xl bg-[var(--sys-accent)]/15 hover:bg-[var(--sys-accent)]/25 border border-[var(--sys-accent)]/40 text-[var(--sys-accent)] text-xs font-mono font-bold transition-all cursor-pointer"
          >
            <span>Inspect</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
