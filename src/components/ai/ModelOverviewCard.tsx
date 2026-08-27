"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Eye,
  Activity,
  Cpu,
  Server,
  CheckCircle2,
  TrendingUp,
  Layers,
  Zap,
  Shield,
  Clock,
  Sparkles,
  Sliders,
  Radio,
} from "lucide-react";
import type { ModelVersion } from "@/services/aiService";

interface ModelOverviewCardProps {
  activeModel: ModelVersion;
  detectionsCountToday?: number;
  confidenceThreshold?: number;
}

export function ModelOverviewCard({
  activeModel,
  detectionsCountToday = 1284,
  confidenceThreshold = 0.55,
}: ModelOverviewCardProps) {
  const metrics = activeModel.metrics;

  return (
    <div className="rounded-2xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] p-6 shadow-xl relative overflow-hidden">
      {/* Background Accent Glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[var(--sys-border)] relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <Eye className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold font-mono text-[var(--sys-text-primary)]">
                {activeModel.name}
              </h3>
              <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                {activeModel.version}
              </span>
              <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                <span>ACTIVE DEPLOYMENT</span>
              </span>
            </div>
            <p className="text-xs font-mono text-[var(--sys-text-secondary)] mt-0.5">
              {activeModel.architecture} • Dataset: {activeModel.datasetVersion} ({activeModel.trainingImages.toLocaleString()} images)
            </p>
          </div>
        </div>

        <div className="text-right font-mono text-xs text-[var(--sys-text-secondary)]">
          <span>Trained: {new Date(activeModel.trainingDate).toLocaleDateString()}</span>
        </div>
      </div>

      {/* Primary Key Metrics Grid (mAP, Precision, Recall, FPS, Latency) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        <div className="p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-center">
          <span className="text-[10px] font-mono text-[var(--sys-text-secondary)] block uppercase">
            mAP@50
          </span>
          <span className="text-xl font-bold font-mono text-cyan-400">
            {metrics.mAP50.toFixed(1)}%
          </span>
          <span className="text-[9px] font-mono text-emerald-400 block mt-0.5">
            +2.8% vs v3.0
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-center">
          <span className="text-[10px] font-mono text-[var(--sys-text-secondary)] block uppercase">
            Precision
          </span>
          <span className="text-xl font-bold font-mono text-emerald-400">
            {metrics.precision.toFixed(1)}%
          </span>
          <span className="text-[9px] font-mono text-[var(--sys-text-secondary)] block mt-0.5">
            High Confidence
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-center">
          <span className="text-[10px] font-mono text-[var(--sys-text-secondary)] block uppercase">
            Recall
          </span>
          <span className="text-xl font-bold font-mono text-purple-400">
            {metrics.recall.toFixed(1)}%
          </span>
          <span className="text-[9px] font-mono text-[var(--sys-text-secondary)] block mt-0.5">
            Low False Neg
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-center">
          <span className="text-[10px] font-mono text-[var(--sys-text-secondary)] block uppercase">
            F1-Score
          </span>
          <span className="text-xl font-bold font-mono text-amber-400">
            {metrics.f1Score.toFixed(1)}%
          </span>
          <span className="text-[9px] font-mono text-[var(--sys-text-secondary)] block mt-0.5">
            Harmonic Mean
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-center">
          <span className="text-[10px] font-mono text-[var(--sys-text-secondary)] block uppercase">
            Inference Speed
          </span>
          <span className="text-xl font-bold font-mono text-cyan-400">
            {metrics.inferenceFps.toFixed(1)} FPS
          </span>
          <span className="text-[9px] font-mono text-emerald-400 block mt-0.5">
            Real-time VGA
          </span>
        </div>

        <div className="p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-center">
          <span className="text-[10px] font-mono text-[var(--sys-text-secondary)] block uppercase">
            Latency
          </span>
          <span className="text-xl font-bold font-mono text-emerald-400">
            {metrics.inferenceLatencyMs.toFixed(1)} ms
          </span>
          <span className="text-[9px] font-mono text-[var(--sys-text-secondary)] block mt-0.5">
            Sub-50ms Guard
          </span>
        </div>
      </div>

      {/* Operational Highlights & Detections Today */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-4 border-t border-[var(--sys-border)] text-xs font-mono">
        <div className="p-3 rounded-xl bg-[var(--sys-bg-tertiary)]/70 border border-[var(--sys-border)] flex items-center justify-between">
          <div>
            <span className="text-[10px] text-[var(--sys-text-secondary)] block">Detections Today</span>
            <span className="text-sm font-bold text-[var(--sys-text-primary)]">{detectionsCountToday.toLocaleString()}</span>
          </div>
          <Activity className="w-5 h-5 text-cyan-400 opacity-60" />
        </div>

        <div className="p-3 rounded-xl bg-[var(--sys-bg-tertiary)]/70 border border-[var(--sys-border)] flex items-center justify-between">
          <div>
            <span className="text-[10px] text-[var(--sys-text-secondary)] block">Confidence Threshold</span>
            <span className="text-sm font-bold text-amber-400">{(confidenceThreshold * 100).toFixed(0)}% Min Score</span>
          </div>
          <Sliders className="w-5 h-5 text-amber-400 opacity-60" />
        </div>

        <div className="p-3 rounded-xl bg-[var(--sys-bg-tertiary)]/70 border border-[var(--sys-border)] flex items-center justify-between">
          <div>
            <span className="text-[10px] text-[var(--sys-text-secondary)] block">Supported Export Formats</span>
            <span className="text-sm font-bold text-purple-400">ONNX, TFLite, PyTorch</span>
          </div>
          <Layers className="w-5 h-5 text-purple-400 opacity-60" />
        </div>
      </div>
    </div>
  );
}
