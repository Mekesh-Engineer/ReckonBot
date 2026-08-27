'use client';

import React from 'react';
import { Layers, Server, Cpu, Eye, Radio, ShieldCheck } from 'lucide-react';

export default function ArchitecturePage() {
  return (
    <div className="flex flex-col gap-12 max-w-6xl mx-auto py-12 px-6">
      <div className="flex flex-col gap-4 text-center items-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/30 text-sky-400 text-xs font-mono">
          5-TIER TOPOLOGY
        </div>
        <h1 className="text-3xl md:text-5xl font-extrabold text-[var(--sys-text-primary)]">
          System & Hardware Architecture
        </h1>
        <p className="text-sm md:text-base text-[var(--sys-text-secondary)] max-w-2xl">
          Deterministic 5-tier architecture bridging edge microcontrollers, Python AI microservices, Express telemetry broker, and Next.js web cockpit.
        </p>
      </div>

      {/* 5-Tier Breakdown */}
      <div className="space-y-6">
        <div className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] transition-colors duration-300">
          <div className="flex items-center gap-3 border-b border-[var(--sys-border)] pb-3 mb-4">
            <Cpu className="w-5 h-5 text-sky-400" />
            <h2 className="text-sm font-bold text-[var(--sys-text-primary)] uppercase font-mono">Tier 1: Embedded Hardware & Physical Actuation</h2>
          </div>
          <p className="text-xs text-[var(--sys-text-secondary)] leading-relaxed">
            ESP32 DevKit running FreeRTOS dual-core firmware. Task 1 (20Hz) controls L298N dual H-Bridge PWM channels. Task 2 (20Hz) handles ultrasonic trigger/echo timings. Task 3 (5Hz) parses NEO-6M NMEA sentences over UART2. Task 4 (2Hz) formats JSON telemetry.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] transition-colors duration-300">
          <div className="flex items-center gap-3 border-b border-[var(--sys-border)] pb-3 mb-4">
            <Eye className="w-5 h-5 text-indigo-400" />
            <h2 className="text-sm font-bold text-[var(--sys-text-primary)] uppercase font-mono">Tier 2: Dedicated Vision Node</h2>
          </div>
          <p className="text-xs text-[var(--sys-text-secondary)] leading-relaxed">
            ESP32-CAM AI-Thinker module with 4MB PSRAM and OV2640 sensor. Hosts multi-client HTTP server on Port 81 streaming VGA 640x480 MJPEG video feeds over dedicated IP subnet.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] transition-colors duration-300">
          <div className="flex items-center gap-3 border-b border-[var(--sys-border)] pb-3 mb-4">
            <Server className="w-5 h-5 text-emerald-400" />
            <h2 className="text-sm font-bold text-[var(--sys-text-primary)] uppercase font-mono">Tier 3: AI Perception & Collision Guard</h2>
          </div>
          <p className="text-xs text-[var(--sys-text-secondary)] leading-relaxed">
            FastAPI Python service executing YOLOv8 inference (ONNX / CUDA) at &ge;25 FPS. Calculates monocular depth and immediately dispatches asynchronous emergency stop commands if obstacle distance &lt; 0.5m.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] transition-colors duration-300">
          <div className="flex items-center gap-3 border-b border-[var(--sys-border)] pb-3 mb-4">
            <Radio className="w-5 h-5 text-amber-400" />
            <h2 className="text-sm font-bold text-[var(--sys-text-primary)] uppercase font-mono">Tier 4: Backend Gateway & Telemetry Broker</h2>
          </div>
          <p className="text-xs text-[var(--sys-text-secondary)] leading-relaxed">
            Express 5 server with in-memory thread-safe TelemetryStore (50-sample buffer), 10Hz Socket.IO telemetry emitter, SSE subscriber manager, and MJPEG chunked stream proxy.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] transition-colors duration-300">
          <div className="flex items-center gap-3 border-b border-[var(--sys-border)] pb-3 mb-4">
            <ShieldCheck className="w-5 h-5 text-rose-400" />
            <h2 className="text-sm font-bold text-[var(--sys-text-primary)] uppercase font-mono">Tier 5: Unified Web Command Cockpit</h2>
          </div>
          <p className="text-xs text-[var(--sys-text-secondary)] leading-relaxed">
            Next.js 15 App Router interface rendering real-time dual motor radial gauges, 8-way precision D-Pad controls, tactical radar map, live video overlays, and safety audit logging.
          </p>
        </div>
      </div>
    </div>
  );
}
