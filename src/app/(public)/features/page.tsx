'use client';

import React from 'react';
import { Cpu, Eye, Shield, Radio, Gauge, Zap, VolumeX, Radar } from 'lucide-react';

const features = [
  {
    icon: Cpu,
    title: 'Dual-Node ESP32 Edge Computing',
    desc: 'Isolates high-frequency FreeRTOS motor kinematics on Node 1 from camera JPEG buffer allocations on Node 2 for zero frame drops.',
  },
  {
    icon: Eye,
    title: 'YOLOv8 & Monocular Depth',
    desc: 'Real-time object detection recognizing pedestrians, vehicles, and barriers with sub-50ms emergency auto-braking at <0.5m.',
  },
  {
    icon: Shield,
    title: 'Dynamic GPS Geofencing',
    desc: 'Haversine geodesic boundary evaluation with automatic motor PWM speed clamping (255 down to 100 PWM) upon perimeter entry.',
  },
  {
    icon: VolumeX,
    title: 'Acoustic Quiet-Zone Policies',
    desc: 'Automated horn suppression inside hospitals and quiet perimeters to prevent noise pollution in sensitive environments.',
  },
  {
    icon: Radar,
    title: 'Multi-Sensor Matrix',
    desc: 'HC-SR04 ultrasonic echo timing, 4-channel TCRT5000 infrared obstacle grid, and DHT ambient temperature/humidity monitoring.',
  },
  {
    icon: Radio,
    title: '10Hz Telemetry Broker',
    desc: 'Express 5 and Socket.IO real-time data pipeline with in-memory circular buffers and Server-Sent Events (SSE).',
  },
];

export default function FeaturesPage() {
  return (
    <div className="flex flex-col gap-12 max-w-6xl mx-auto py-12 px-6">
      <div className="flex flex-col gap-4 text-center items-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/30 text-sky-400 text-xs font-mono">
          SYSTEM CAPABILITIES
        </div>
        <h1 className="text-3xl md:text-5xl font-extrabold text-[var(--sys-text-primary)]">
          Engineered for Extreme Reliability
        </h1>
        <p className="text-sm md:text-base text-[var(--sys-text-secondary)] max-w-2xl">
          Multi-tiered safety, deterministic embedded control, and computer vision intelligence.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map((f, i) => {
          const Icon = f.icon;
          return (
            <div key={i} className="flex flex-col gap-3 p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] hover:border-sky-500/40 transition-all duration-300">
              <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold text-[var(--sys-text-primary)]">{f.title}</h2>
              <p className="text-xs text-[var(--sys-text-secondary)] leading-relaxed">{f.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
