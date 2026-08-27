'use client';

import React from 'react';
import { BookOpen, Cpu, Terminal, Shield, FileText } from 'lucide-react';

export default function DocumentationPage() {
  return (
    <div className="flex flex-col gap-12 max-w-6xl mx-auto py-12 px-6">
      <div className="flex flex-col gap-4 text-center items-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/30 text-sky-400 text-xs font-mono">
          DEVELOPER & HARDWARE DOCS
        </div>
        <h1 className="text-3xl md:text-5xl font-extrabold text-[var(--sys-text-primary)]">
          System Documentation & Pinouts
        </h1>
        <p className="text-sm md:text-base text-[var(--sys-text-secondary)] max-w-2xl">
          Hardware wiring schematics, FreeRTOS task schedules, and REST / WebSocket API specifications.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Hardware Pinouts */}
        <div className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] transition-colors duration-300">
          <div className="flex items-center gap-2 mb-4 border-b border-[var(--sys-border)] pb-3">
            <Cpu className="w-5 h-5 text-sky-400" />
            <h2 className="text-sm font-bold text-[var(--sys-text-primary)] uppercase font-mono">ESP32 DevKit Pin Assignments</h2>
          </div>
          <div className="space-y-2 text-xs font-mono text-[var(--sys-text-primary)]">
            <div className="p-2 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">ENA=14, IN1=27, IN2=26 (Motor Left)</div>
            <div className="p-2 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">ENB=32, IN3=25, IN4=33 (Motor Right)</div>
            <div className="p-2 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">TRIG=5, ECHO=18 (HC-SR04 Ultrasonic)</div>
            <div className="p-2 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">RX=16, TX=17 (NEO-6M GPS UART2)</div>
            <div className="p-2 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">IR Pins=34, 35, 36, 39 (TCRT5000 4-Channel Grid)</div>
            <div className="p-2 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">BUZZER=19, RELAY=4, DHT=15</div>
          </div>
        </div>

        {/* REST API Quick Reference */}
        <div className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] transition-colors duration-300">
          <div className="flex items-center gap-2 mb-4 border-b border-[var(--sys-border)] pb-3">
            <Terminal className="w-5 h-5 text-indigo-400" />
            <h2 className="text-sm font-bold text-[var(--sys-text-primary)] uppercase font-mono">Backend REST & Stream APIs</h2>
          </div>
          <div className="space-y-2 text-xs font-mono text-[var(--sys-text-primary)]">
            <div className="p-2 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">POST /api/bot1/telemetry (Ingest Snapshot)</div>
            <div className="p-2 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">POST /api/bot1/light (Headlights Control)</div>
            <div className="p-2 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">POST /api/bot1/horn (Acoustic Alert)</div>
            <div className="p-2 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">GET /api/bot1/events (SSE Real-Time Stream)</div>
            <div className="p-2 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">GET /api/bot1/stream (MJPEG Camera Proxy)</div>
            <div className="p-2 rounded-lg bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">GET /api/bot1/health (System Heartbeat)</div>
          </div>
        </div>
      </div>
    </div>
  );
}
