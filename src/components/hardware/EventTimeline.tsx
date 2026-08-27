"use client";

import React, { useState } from "react";
import {
  Clock,
  Filter,
  Search,
  Activity,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  RefreshCw,
  Radio,
  Camera,
  Cpu,
  Server,
  Zap,
} from "lucide-react";
import { useSystemStore, type ConnectionEvent } from "@/store/systemStore";

export function EventTimeline() {
  const { connectionEvents } = useSystemStore();

  const [filterDevice, setFilterDevice] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredEvents = connectionEvents.filter((evt) => {
    const matchesFilter = filterDevice === "ALL" || evt.device === filterDevice;
    const matchesSearch =
      evt.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.device.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.type.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getDeviceIcon = (device: ConnectionEvent["device"]) => {
    switch (device) {
      case "ESP32_BOT":
        return <Cpu className="w-3.5 h-3.5 text-cyan-400" />;
      case "ESP32_CAM":
        return <Camera className="w-3.5 h-3.5 text-emerald-400" />;
      case "GATEWAY":
        return <Server className="w-3.5 h-3.5 text-purple-400" />;
      case "AI_SERVICE":
        return <Zap className="w-3.5 h-3.5 text-amber-400" />;
      default:
        return <Activity className="w-3.5 h-3.5 text-slate-400" />;
    }
  };

  const getTypeBadge = (type: ConnectionEvent["type"]) => {
    switch (type) {
      case "CONNECT":
      case "STREAM":
      case "HEARTBEAT":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
      case "RECONNECT":
      case "WARN":
        return "bg-amber-500/10 text-amber-400 border-amber-500/30";
      case "DISCONNECT":
      case "ERROR":
        return "bg-rose-500/10 text-rose-400 border-rose-500/30";
      default:
        return "bg-slate-500/10 text-slate-400 border-slate-500/30";
    }
  };

  return (
    <div className="rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] p-6 shadow-xl">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[var(--sys-border)]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold font-mono tracking-tight text-[var(--sys-text-primary)]">
              EVENT TIMELINE & AUDIT LOG
            </h3>
            <p className="text-[11px] font-mono text-[var(--sys-text-secondary)]">
              Real-time hardware connectivity transitions and heartbeat pulses
            </p>
          </div>
        </div>

        {/* Filter Pills & Search */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Box */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-xs font-mono">
            <Search className="w-3.5 h-3.5 text-[var(--sys-text-secondary)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events..."
              className="bg-transparent text-xs text-[var(--sys-text-primary)] placeholder-[var(--sys-text-secondary)] outline-none w-28 sm:w-36"
            />
          </div>

          {/* Filter Dropdown */}
          <div className="flex items-center gap-1 text-[11px] font-mono">
            {["ALL", "ESP32_BOT", "ESP32_CAM", "GATEWAY"].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilterDevice(f)}
                className={`px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                  filterDevice === f
                    ? "bg-[var(--sys-accent)] text-white border-[var(--sys-accent)] font-bold shadow-xs"
                    : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Events Stream List */}
      <div className="space-y-2 max-h-[320px] overflow-y-auto font-mono text-xs pr-1">
        {filteredEvents.length === 0 ? (
          <div className="py-10 text-center text-xs text-[var(--sys-text-secondary)]">
            No events found matching current filter query.
          </div>
        ) : (
          filteredEvents.map((evt) => (
            <div
              key={evt.id}
              className="p-3 rounded-xl bg-[var(--sys-bg-tertiary)]/70 hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-start justify-between gap-3 transition-colors"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="mt-0.5 w-6 h-6 shrink-0 rounded-lg flex items-center justify-center bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)]">
                  {getDeviceIcon(evt.device)}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[var(--sys-text-primary)] text-xs">
                      {evt.device}
                    </span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded border font-bold ${getTypeBadge(evt.type)}`}
                    >
                      {evt.type}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--sys-text-secondary)] mt-0.5 leading-relaxed">
                    {evt.message}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-[10px] text-[var(--sys-text-secondary)] block">
                  {evt.timestamp}
                </span>
                {evt.latencyMs !== undefined && (
                  <span className="text-[10px] font-bold text-cyan-400 block mt-0.5">
                    {evt.latencyMs}ms
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
