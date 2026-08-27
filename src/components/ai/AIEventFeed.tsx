"use client";

import React, { useState } from "react";
import {
  Activity,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Filter,
  Search,
  User,
  Shield,
  Zap,
  Clock,
  Eye,
} from "lucide-react";
import type { AIDetectionEvent } from "@/services/aiService";

interface AIEventFeedProps {
  events: AIDetectionEvent[];
}

export function AIEventFeed({ events }: AIEventFeedProps) {
  const [filterSeverity, setFilterSeverity] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredEvents = events.filter((evt) => {
    const matchesSeverity =
      filterSeverity === "ALL" || evt.severity === filterSeverity;
    const matchesSearch =
      evt.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      evt.cameraId.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSeverity && matchesSearch;
  });

  const getSeverityBadge = (sev: AIDetectionEvent["severity"]) => {
    switch (sev) {
      case "critical":
        return "bg-rose-500/10 text-rose-400 border-rose-500/30";
      case "warning":
        return "bg-amber-500/10 text-amber-400 border-amber-500/30";
      default:
        return "bg-cyan-500/10 text-cyan-400 border-cyan-500/30";
    }
  };

  return (
    <div className="rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] p-6 shadow-xl">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[var(--sys-border)]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
            <Eye className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold font-mono tracking-tight text-[var(--sys-text-primary)]">
              AI DETECTION EVENTS & VISION TIMELINE
            </h3>
            <p className="text-[11px] font-mono text-[var(--sys-text-secondary)]">
              Real-time perception alerts, monocular distance & auto-brake triggers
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
              placeholder="Search detections..."
              className="bg-transparent text-xs text-[var(--sys-text-primary)] placeholder-[var(--sys-text-secondary)] outline-none w-28 sm:w-36"
            />
          </div>

          {/* Filter Dropdown */}
          <div className="flex items-center gap-1 text-[11px] font-mono">
            {["ALL", "critical", "warning", "info"].map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setFilterSeverity(sev)}
                className={`px-2.5 py-1 rounded-lg border uppercase transition-colors cursor-pointer ${
                  filterSeverity === sev
                    ? "bg-[var(--sys-accent)] text-white border-[var(--sys-accent)] font-bold shadow-xs"
                    : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)] hover:text-[var(--sys-text-primary)]"
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-2.5 max-h-[340px] overflow-y-auto font-mono text-xs pr-1">
        {filteredEvents.length === 0 ? (
          <div className="py-10 text-center text-xs text-[var(--sys-text-secondary)]">
            No AI perception events matching current query.
          </div>
        ) : (
          filteredEvents.map((evt) => (
            <div
              key={evt.id}
              className="p-3.5 rounded-xl bg-[var(--sys-bg-tertiary)]/70 hover:bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] flex items-start justify-between gap-3 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="mt-0.5 w-7 h-7 shrink-0 rounded-lg flex items-center justify-center bg-cyan-500/10 text-cyan-400 font-bold border border-cyan-500/20">
                  {evt.label === "person" ? <User className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[var(--sys-text-primary)] text-xs uppercase">
                      {evt.label.replace("_", " ")}
                    </span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded border uppercase font-bold ${getSeverityBadge(
                        evt.severity
                      )}`}
                    >
                      {evt.severity}
                    </span>
                    <span className="text-[10px] text-cyan-400 font-bold">
                      {(evt.confidence * 100).toFixed(1)}% Conf
                    </span>
                  </div>

                  <p className="text-[11px] text-[var(--sys-text-secondary)] mt-1">
                    Camera: <span className="text-[var(--sys-text-primary)]">{evt.cameraId}</span> • Est. Distance:{" "}
                    <span className="font-bold text-amber-400">{evt.estimatedDistanceM.toFixed(2)}m</span> • Frame ID: {evt.frameId}
                  </p>

                  {evt.autoBrakeTriggered && (
                    <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-rose-400">
                      <Zap className="w-3 h-3 animate-pulse" />
                      <span>CRITICAL AUTO-BRAKE STOP DISPATCHED</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="text-[10px] text-[var(--sys-text-secondary)] block">
                  {new Date(evt.timestamp).toLocaleTimeString()}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
