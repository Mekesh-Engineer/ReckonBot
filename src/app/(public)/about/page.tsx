'use client';

import React from 'react';
import Link from 'next/link';
import { Bot, Shield, Cpu, Target, CheckCircle2, ArrowRight } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="flex flex-col gap-12 max-w-5xl mx-auto py-12 px-6">
      <div className="flex flex-col gap-4 text-center items-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/30 text-sky-400 text-xs font-mono">
          ABOUT RECKONBOT V2X
        </div>
        <h1 className="text-3xl md:text-5xl font-extrabold text-[var(--sys-text-primary)]">
          Autonomous Robotics & V2X Safety Platform
        </h1>
        <p className="text-sm md:text-base text-[var(--sys-text-secondary)] max-w-2xl">
          Engineered for mission-critical industrial navigation, GPS geofenced speed compliance, and sub-50ms vision auto-braking.
        </p>
      </div>

      {/* Mission & Vision */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-8 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col gap-4 transition-colors duration-300">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center">
            <Target className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-bold text-[var(--sys-text-primary)]">Our Core Mission</h2>
          <p className="text-xs text-[var(--sys-text-secondary)] leading-relaxed">
            To eliminate pedestrian-robot collisions in dynamic industrial and urban environments through deterministic multi-layered sensor fusion and real-time V2X safety zones.
          </p>
        </div>

        <div className="p-8 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col gap-4 transition-colors duration-300">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-bold text-[var(--sys-text-primary)]">Zero-Compromise Safety</h2>
          <p className="text-xs text-[var(--sys-text-secondary)] leading-relaxed">
            Hardware-enforced ultrasonic cutoffs, FreeRTOS watchdog timers, and instant visual emergency stops operating in under 50 milliseconds directly onto the L298N drive controller.
          </p>
        </div>
      </div>

      {/* Key Milestones */}
      <div className="p-8 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] transition-colors duration-300">
        <h3 className="text-lg font-bold text-[var(--sys-text-primary)] mb-6 font-mono">SYSTEM SPECIFICATIONS & MILESTONES</h3>
        <div className="space-y-4 text-xs font-mono">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="text-[var(--sys-text-primary)]">Dual-Node ESP32 Edge Topology (Port 80 FreeRTOS Drive + Port 81 MJPEG Camera)</span>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="text-[var(--sys-text-primary)]">YOLOv8 Real-Time Object Detection & Monocular Depth Estimation</span>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="text-[var(--sys-text-primary)]">Haversine GPS Geofencing with Speed Limit Throttling (255 → 100 PWM)</span>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="text-[var(--sys-text-primary)]">Express 5 + Socket.IO 10Hz Real-Time Telemetry Broker with In-Memory Buffer</span>
          </div>
        </div>
      </div>
    </div>
  );
}
