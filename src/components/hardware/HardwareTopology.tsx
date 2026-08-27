"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Cpu,
  Camera,
  Server,
  Laptop,
  Wifi,
  Zap,
  Activity,
  ArrowRight,
  Shield,
  Radio,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { useSystemStore, type DeviceState } from "@/store/systemStore";
import { useVideoStore } from "@/store/videoStore";

interface TopologyNode {
  id: string;
  name: string;
  subTitle: string;
  type: "BOT" | "CAM" | "GATEWAY" | "DASHBOARD" | "AI";
  icon: React.ComponentType<{ className?: string }>;
  x: number; // percentage
  y: number; // percentage
  status: DeviceState;
  ip?: string;
  port?: number | string;
  protocol: string;
  latencyMs?: number;
}

interface HardwareTopologyProps {
  onSelectNode: (nodeId: string) => void;
  selectedNodeId: string | null;
}

export function HardwareTopology({
  onSelectNode,
  selectedNodeId,
}: HardwareTopologyProps) {
  const {
    connectionStatus,
    latencyMs: botLatency,
    botStatus,
    camStatus,
    hardwareOverview,
  } = useSystemStore();
  const { isStreaming, fps } = useVideoStore();

  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  const isBotOnline = botStatus === "ONLINE";
  const isCamOnline = isStreaming || camStatus === "STREAMING" || camStatus === "ONLINE";
  const isGatewayOnline = connectionStatus === "connected" || isBotOnline || isCamOnline;

  const nodes: TopologyNode[] = [
    {
      id: "ESP32-WROOM-32-DRIVE",
      name: "ESP32 Bot Controller",
      subTitle: "Drive & Safety MCU (240MHz)",
      type: "BOT",
      icon: Cpu,
      x: 18,
      y: 75,
      status: isBotOnline ? "ONLINE" : "OFFLINE",
      ip: "192.168.1.50",
      port: 80,
      protocol: "10Hz Telemetry & FreeRTOS",
      latencyMs: botLatency || 14,
    },
    {
      id: "ESP32-CAM-AI-THINKER",
      name: "ESP32-CAM Vision Node",
      subTitle: "OV2640 2MP + 4MB PSRAM",
      type: "CAM",
      icon: Camera,
      x: 82,
      y: 75,
      status: isCamOnline ? "STREAMING" : "OFFLINE",
      ip: "192.168.1.51",
      port: 81,
      protocol: "MJPEG Video Stream (Port 81)",
      latencyMs: 38,
    },
    {
      id: "GATEWAY-BACKEND",
      name: "IoT Gateway & Broker",
      subTitle: "Express 5 + Socket.IO Server",
      type: "GATEWAY",
      icon: Server,
      x: 50,
      y: 42,
      status: isGatewayOnline ? "ONLINE" : "OFFLINE",
      ip: "127.0.0.1",
      port: 5000,
      protocol: "REST & WebSocket Broker",
      latencyMs: 6,
    },
    {
      id: "ADMIN-DASHBOARD",
      name: "Admin Mission Control",
      subTitle: "Next.js 16 Web Cockpit",
      type: "DASHBOARD",
      icon: Laptop,
      x: 50,
      y: 12,
      status: "ONLINE",
      ip: "localhost",
      port: 3000,
      protocol: "Client React 19 UI",
      latencyMs: 2,
    },
  ];

  const getStatusColor = (status: DeviceState) => {
    switch (status) {
      case "ONLINE":
      case "STREAMING":
        return {
          border: "border-emerald-500/50 hover:border-emerald-400",
          bg: "bg-emerald-500/10",
          text: "text-emerald-400",
          glow: "shadow-[0_0_20px_rgba(16,185,129,0.25)]",
          dot: "bg-emerald-400",
        };
      case "CONNECTING":
      case "RECONNECTING":
        return {
          border: "border-amber-500/50 hover:border-amber-400",
          bg: "bg-amber-500/10",
          text: "text-amber-400",
          glow: "shadow-[0_0_20px_rgba(245,158,11,0.25)]",
          dot: "bg-amber-400",
        };
      case "DEGRADED":
        return {
          border: "border-orange-500/50 hover:border-orange-400",
          bg: "bg-orange-500/10",
          text: "text-orange-400",
          glow: "shadow-[0_0_20px_rgba(249,115,22,0.25)]",
          dot: "bg-orange-400",
        };
      default:
        return {
          border: "border-rose-500/40 hover:border-rose-400",
          bg: "bg-rose-500/10",
          text: "text-rose-400",
          glow: "shadow-[0_0_20px_rgba(244,63,94,0.15)]",
          dot: "bg-rose-400",
        };
    }
  };

  return (
    <div className="relative w-full rounded-2xl bg-radial from-[var(--sys-bg-secondary)] to-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] p-6 overflow-hidden shadow-2xl">
      {/* Background Grid Accent */}
      <div
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(var(--sys-accent) 1px, transparent 1px), linear-gradient(90deg, var(--sys-accent) 1px, transparent 1px)`,
          backgroundSize: "28px 28px",
        }}
      />

      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[var(--sys-border)] relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
            <Radio className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-bold font-mono tracking-tight text-[var(--sys-text-primary)] flex items-center gap-2">
              <span>LIVE HARDWARE TOPOLOGY</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                INTERACTIVE
              </span>
            </h3>
            <p className="text-[11px] font-mono text-[var(--sys-text-secondary)]">
              Real-time communication links, pulse telemetry & node inspector
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-emerald-400 text-[11px] font-bold">
              {isBotOnline && isCamOnline
                ? "ALL NODES SYNCED"
                : isBotOnline || isCamOnline
                  ? "PARTIAL SYNC"
                  : "SYSTEM OFFLINE"}
            </span>
          </div>
          <div className="text-[11px] text-[var(--sys-text-secondary)] border-s border-[var(--sys-border)] ps-3">
            Click node to inspect
          </div>
        </div>
      </div>

      {/* Interactive Canvas */}
      <div className="relative w-full h-[400px] sm:h-[460px] select-none">
        {/* SVG Animated Connection Lines */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
          <defs>
            <linearGradient id="cyanLine" x1="0%" y1="100%" x2="50%" y2="0%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.8" />
            </linearGradient>
            <linearGradient id="emeraldLine" x1="100%" y1="100%" x2="50%" y2="0%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.8" />
            </linearGradient>
            <linearGradient id="dashLine" x1="50%" y1="100%" x2="50%" y2="0%">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.8" />
            </linearGradient>
            <linearGradient id="localSyncLine" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.4" />
            </linearGradient>
          </defs>

          {/* Path: Bot -> Gateway */}
          <path
            d="M 18% 75% Q 30% 60%, 50% 42%"
            fill="none"
            stroke={isBotOnline ? "#06b6d4" : "#475569"}
            strokeWidth={isBotOnline ? "2.5" : "1.5"}
            strokeDasharray={isBotOnline ? "none" : "4,4"}
            className="transition-all duration-300"
          />

          {/* Path: CAM -> Gateway */}
          <path
            d="M 82% 75% Q 70% 60%, 50% 42%"
            fill="none"
            stroke={isCamOnline ? "#10b981" : "#475569"}
            strokeWidth={isCamOnline ? "2.5" : "1.5"}
            strokeDasharray={isCamOnline ? "none" : "4,4"}
            className="transition-all duration-300"
          />

          {/* Path: Gateway -> Dashboard */}
          <path
            d="M 50% 42% L 50% 12%"
            fill="none"
            stroke={isGatewayOnline ? "#8b5cf6" : "#475569"}
            strokeWidth="2.5"
            className="transition-all duration-300"
          />

          {/* Path: Bot <-> CAM Direct Local Sync */}
          <path
            d="M 18% 75% Q 50% 88%, 82% 75%"
            fill="none"
            stroke={isBotOnline && isCamOnline ? "url(#localSyncLine)" : "#334155"}
            strokeWidth="1.5"
            strokeDasharray="6,6"
          />
        </svg>

        {/* Pulse Animations (Framer Motion) */}
        {isBotOnline && (
          <motion.div
            className="absolute w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_12px_#06b6d4] z-10 pointer-events-none"
            animate={{
              left: ["18%", "34%", "50%"],
              top: ["75%", "58%", "42%"],
              opacity: [0.2, 1, 0],
              scale: [0.8, 1.3, 0.8],
            }}
            transition={{
              duration: 1.4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        )}

        {isCamOnline && (
          <motion.div
            className="absolute w-3 h-3 rounded-full bg-emerald-400 shadow-[0_0_12px_#10b981] z-10 pointer-events-none"
            animate={{
              left: ["82%", "66%", "50%"],
              top: ["75%", "58%", "42%"],
              opacity: [0.2, 1, 0],
              scale: [0.8, 1.3, 0.8],
            }}
            transition={{
              duration: 1.2,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 0.3,
            }}
          />
        )}

        {isGatewayOnline && (
          <motion.div
            className="absolute w-3 h-3 rounded-full bg-purple-400 shadow-[0_0_12px_#a855f7] z-10 pointer-events-none"
            animate={{
              left: ["50%", "50%"],
              top: ["42%", "12%"],
              opacity: [0.2, 1, 0],
              scale: [0.8, 1.4, 0.8],
            }}
            transition={{
              duration: 1.0,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 0.5,
            }}
          />
        )}

        {/* Interactive Nodes */}
        {nodes.map((node) => {
          const style = getStatusColor(node.status);
          const isSelected = selectedNodeId === node.id;
          const Icon = node.icon;

          return (
            <motion.div
              key={node.id}
              onClick={() => onSelectNode(node.id)}
              onMouseEnter={() => setHoveredNode(node.id)}
              onMouseLeave={() => setHoveredNode(null)}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.98 }}
              style={{
                left: `${node.x}%`,
                top: `${node.y}%`,
                transform: "translate(-50%, -50%)",
              }}
              className={`absolute z-20 cursor-pointer transition-all duration-300 w-56 sm:w-64 p-3.5 rounded-2xl bg-[var(--sys-bg-secondary)]/95 backdrop-blur-md border ${
                isSelected
                  ? "border-[var(--sys-accent)] shadow-[0_0_25px_rgba(59,130,246,0.4)] ring-2 ring-[var(--sys-accent)]/50"
                  : style.border
              } ${style.glow}`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 shrink-0 rounded-xl flex items-center justify-center ${style.bg} ${style.text} border border-current/20`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <h4 className="text-xs font-bold font-mono text-[var(--sys-text-primary)] truncate">
                      {node.name}
                    </h4>
                    <span
                      className={`w-2 h-2 rounded-full ${style.dot} ${
                        node.status === "ONLINE" || node.status === "STREAMING"
                          ? "animate-pulse"
                          : ""
                      }`}
                    />
                  </div>

                  <p className="text-[10px] font-mono text-[var(--sys-text-secondary)] truncate">
                    {node.subTitle}
                  </p>

                  <div className="mt-2 pt-2 border-t border-[var(--sys-border)] flex items-center justify-between text-[10px] font-mono">
                    <span className="text-[var(--sys-text-secondary)] truncate max-w-[120px]">
                      {node.ip}:{node.port}
                    </span>
                    <span className={`font-bold ${style.text}`}>
                      {node.latencyMs ? `${node.latencyMs}ms` : node.status}
                    </span>
                  </div>
                </div>
              </div>

              {/* Protocol Pill */}
              <div className="mt-2 px-2 py-0.5 rounded bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-center justify-between text-[9px] font-mono text-[var(--sys-text-secondary)]">
                <span className="truncate">{node.protocol}</span>
                <span className="text-[var(--sys-accent)] font-semibold">
                  {isSelected ? "ACTIVE" : "DETAILS →"}
                </span>
              </div>
            </motion.div>
          );
        })}

        {/* Center Communication Protocol Tag */}
        <div className="absolute left-1/2 top-[60%] -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded-full bg-[var(--sys-bg-tertiary)]/90 backdrop-blur-md border border-[var(--sys-border)] text-[10px] font-mono text-[var(--sys-text-secondary)] shadow-sm flex items-center gap-1.5 pointer-events-none">
          <Wifi className="w-3 h-3 text-cyan-400 animate-pulse" />
          <span>Wi-Fi 802.11 b/g/n (2.4GHz Transport)</span>
        </div>
      </div>
    </div>
  );
}
