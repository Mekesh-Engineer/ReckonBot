"use client";

import React from "react";
import {
  Layers,
  CheckCircle2,
  Clock,
  ExternalLink,
  Zap,
  TrendingUp,
  Cpu,
  Shield,
  RefreshCw,
} from "lucide-react";
import type { ModelVersion } from "@/services/aiService";

interface ModelVersionSelectorProps {
  models: ModelVersion[];
  activeModelId: string;
  onSelectModel: (modelId: string) => Promise<void>;
  isSwitching?: boolean;
}

export function ModelVersionSelector({
  models,
  activeModelId,
  onSelectModel,
  isSwitching = false,
}: ModelVersionSelectorProps) {
  const getStatusBadge = (status: ModelVersion["status"]) => {
    switch (status) {
      case "ACTIVE":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
      case "STANDBY":
        return "bg-cyan-500/10 text-cyan-400 border-cyan-500/30";
      case "TRAINING":
        return "bg-amber-500/10 text-amber-400 border-amber-500/30";
      default:
        return "bg-slate-500/10 text-slate-400 border-slate-500/30";
    }
  };

  return (
    <div className="rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] p-6 shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-[var(--sys-border)]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-purple-500/15 border border-purple-500/30 text-purple-400">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold font-mono tracking-tight text-[var(--sys-text-primary)]">
              MODEL VERSION REGISTRY & DEPLOYMENT
            </h3>
            <p className="text-[11px] font-mono text-[var(--sys-text-secondary)]">
              Switch active computer vision checkpoint in real time
            </p>
          </div>
        </div>

        <span className="text-[11px] font-mono text-[var(--sys-text-secondary)]">
          {models.length} Versions Registered
        </span>
      </div>

      {/* Model Cards List */}
      <div className="space-y-3">
        {models.map((model) => {
          const isActive = model.id === activeModelId || model.status === "ACTIVE";

          return (
            <div
              key={model.id}
              className={`p-4 rounded-xl border transition-all ${
                isActive
                  ? "bg-[var(--sys-bg-tertiary)] border-cyan-500/50 shadow-md ring-1 ring-cyan-500/30"
                  : "bg-[var(--sys-bg-tertiary)]/50 border-[var(--sys-border)] hover:border-[var(--sys-border)]/80"
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2.5 border-b border-[var(--sys-border)]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold font-mono text-[var(--sys-text-primary)]">
                      {model.name}
                    </span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] text-cyan-400">
                      {model.version}
                    </span>
                    <span
                      className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border ${getStatusBadge(
                        model.status
                      )}`}
                    >
                      {model.status}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-[var(--sys-text-secondary)] mt-0.5">
                    {model.architecture} • {model.datasetVersion} ({model.trainingImages.toLocaleString()} images)
                  </p>
                </div>

                {/* Switch / Activate Action */}
                <div>
                  {isActive ? (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>CURRENTLY ACTIVE</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isSwitching}
                      onClick={() => onSelectModel(model.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-mono font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>DEPLOY MODEL</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Metrics Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 text-xs font-mono">
                <div>
                  <span className="text-[10px] text-[var(--sys-text-secondary)] block">mAP@50</span>
                  <span className="font-bold text-cyan-400">{model.metrics.mAP50.toFixed(1)}%</span>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--sys-text-secondary)] block">Precision / Recall</span>
                  <span className="font-bold text-[var(--sys-text-primary)]">
                    {model.metrics.precision.toFixed(1)}% / {model.metrics.recall.toFixed(1)}%
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--sys-text-secondary)] block">Inference Speed</span>
                  <span className="font-bold text-emerald-400">{model.metrics.inferenceFps.toFixed(1)} FPS</span>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--sys-text-secondary)] block">Latency</span>
                  <span className="font-bold text-purple-400">{model.metrics.inferenceLatencyMs.toFixed(1)} ms</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
