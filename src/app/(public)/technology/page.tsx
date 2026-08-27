'use client';

import React from 'react';
import { Layers, CheckCircle2 } from 'lucide-react';

const stack = [
  {
    layer: 'Frontend Command Cockpit',
    tech: ['Next.js 15 (App Router)', 'React 19', 'Tailwind CSS 4', 'Zustand State Management', 'Lucide Icons', 'Socket.IO Client'],
  },
  {
    layer: 'Backend Broker & Gateway',
    tech: ['Node.js & Express 5', 'Socket.IO (10Hz Real-Time Emitter)', 'Server-Sent Events (SSE)', 'BullMQ Background Workers', 'Redis 7.4', 'Zod Schema Validation'],
  },
  {
    layer: 'AI Perception & Computer Vision',
    tech: ['Python 3.11 & FastAPI', 'Ultralytics YOLOv8', 'OpenCV (MJPEG Byte Stream Parser)', 'ONNX Runtime (CUDA / TensorRT)', 'Monocular Geometric Depth Estimator'],
  },
  {
    layer: 'Embedded Firmware & Edge Kinematics',
    tech: ['ESP32 DevKit (FreeRTOS Multi-Tasking)', 'ESP32-CAM (Port 81 MJPEG Server)', 'PlatformIO C++', 'TinyGPSPlus (NMEA Sentence Parser)', 'LEDC 8-Bit PWM Driver'],
  },
  {
    layer: 'Cloud & Persistence Layer',
    tech: ['Firebase Authentication (JWT Claims)', 'Cloud Firestore (Incident Time-Series)', 'Firebase Hosting', 'Cloud Storage'],
  },
];

export default function TechnologyPage() {
  return (
    <div className="flex flex-col gap-12 max-w-5xl mx-auto py-12 px-6">
      <div className="flex flex-col gap-4 text-center items-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/30 text-sky-400 text-xs font-mono">
          TECHNOLOGY MATRIX
        </div>
        <h1 className="text-3xl md:text-5xl font-extrabold text-[var(--sys-text-primary)]">
          Enterprise Technology Stack
        </h1>
        <p className="text-sm md:text-base text-[var(--sys-text-secondary)] max-w-2xl">
          State-of-the-art framework selection combining embedded C++ performance with modern full-stack TypeScript and Python AI.
        </p>
      </div>

      <div className="space-y-6">
        {stack.map((s, idx) => (
          <div key={idx} className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] transition-colors duration-300">
            <h2 className="text-sm font-bold text-sky-400 uppercase font-mono mb-4">{s.layer}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {s.tech.map((item, i) => (
                <div key={i} className="flex items-center gap-2 p-3 rounded-xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] text-xs font-mono text-[var(--sys-text-primary)]">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
