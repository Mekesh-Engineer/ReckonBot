'use client';

import React from 'react';
import { useSystemStore } from '@/store/systemStore';
import { BatteryGauge } from '@/components/charts/BatteryGauge';
import { Activity, Thermometer, Droplets, Radar, Zap, Cpu, Clock, Terminal } from 'lucide-react';

export default function AdminTelemetryPage() {
  const { telemetry } = useSystemStore();

  const tempC = telemetry?.environment.temperatureC ?? 28.5;
  const humidity = telemetry?.environment.humidityPercent ?? 62;
  const voltage = telemetry?.battery.voltageV ?? 11.8;
  const soc = telemetry?.battery.percentEstimate ?? 82;
  const ultrasonicCm = telemetry?.ultrasonic.distanceCm ?? 999;
  const freeHeap = telemetry?.system.freeHeapBytes ?? 194000;

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto font-sans">
      <div className="flex items-center justify-between p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-md transition-colors duration-300">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-[color-mix(in_srgb,var(--sys-accent)_12%,transparent)] border border-[color-mix(in_srgb,var(--sys-accent)_25%,transparent)] text-[var(--sys-accent)] shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold font-mono text-[var(--sys-text-primary)] uppercase">
              HARDWARE SENSOR &amp; TELEMETRY LAB
            </h1>
            <p className="text-xs text-[var(--sys-text-secondary)] font-mono">
              Microsecond-level diagnostic readouts for all physical sensors and power rails.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Battery Diagnostics */}
        <BatteryGauge voltageV={voltage} percentEstimate={soc} />

        {/* Environmental Sensors */}
        <div className="flex flex-col gap-3 p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] shadow-md transition-colors duration-300">
          <span className="text-xs font-mono font-bold text-[var(--sys-text-primary)] uppercase">
            DHT Environmental Station
          </span>
          <div className="grid grid-cols-2 gap-3 mt-2">
            <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
              <div className="flex items-center gap-1.5 text-xs text-[var(--sys-text-secondary)]">
                <Thermometer className="w-3.5 h-3.5 text-rose-500" /> Temp
              </div>
              <span className="text-xl font-bold font-mono text-[var(--sys-text-primary)] mt-1 block">
                {tempC.toFixed(1)}°C
              </span>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)]">
              <div className="flex items-center gap-1.5 text-xs text-[var(--sys-text-secondary)]">
                <Droplets className="w-3.5 h-3.5 text-sky-500" /> Humidity
              </div>
              <span className="text-xl font-bold font-mono text-[var(--sys-text-primary)] mt-1 block">
                {humidity.toFixed(0)}%
              </span>
            </div>
          </div>
        </div>

        {/* FreeRTOS Node Stats */}
        <div className="flex flex-col justify-between p-5 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] font-mono text-xs shadow-md transition-colors duration-300">
          <span className="font-bold text-[var(--sys-text-primary)] uppercase">
            ESP32 Kernel Health
          </span>
          <div className="space-y-2 text-[var(--sys-text-secondary)] mt-2">
            <div className="flex justify-between">
              <span>FREE HEAP RAM:</span>
              <span className="text-emerald-500 font-bold">{Math.round(freeHeap / 1024)} KB</span>
            </div>
            <div className="flex justify-between">
              <span>TICK RATE:</span>
              <span className="text-[var(--sys-accent)] font-bold">1000 Hz</span>
            </div>
            <div className="flex justify-between">
              <span>WIFI RSSI:</span>
              <span className="text-[var(--sys-text-primary)]">{telemetry?.system.wifiRssiDbm ?? -60} dBm</span>
            </div>
          </div>
        </div>
      </div>

      {/* Proximity Matrix & Raw JSON Viewer */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col gap-4 shadow-md transition-colors duration-300">
          <div className="flex items-center justify-between border-b border-[var(--sys-border)] pb-3">
            <span className="text-xs font-mono font-bold text-[var(--sys-text-primary)] uppercase">
              Infrared 4-Channel Matrix
            </span>
            <span className="text-xs font-mono text-emerald-500 font-bold">
              HC-SR04: {ultrasonicCm} cm
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div
              className={`p-4 rounded-2xl border text-center text-xs font-mono font-bold transition-colors ${
                telemetry?.ir.frontLeft
                  ? "bg-rose-500/15 border-rose-500/40 text-rose-500"
                  : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)]"
              }`}
            >
              FRONT LEFT: {telemetry?.ir.frontLeft ? "TRIGGERED" : "CLEAR"}
            </div>
            <div
              className={`p-4 rounded-2xl border text-center text-xs font-mono font-bold transition-colors ${
                telemetry?.ir.frontRight
                  ? "bg-rose-500/15 border-rose-500/40 text-rose-500"
                  : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)]"
              }`}
            >
              FRONT RIGHT: {telemetry?.ir.frontRight ? "TRIGGERED" : "CLEAR"}
            </div>
            <div
              className={`p-4 rounded-2xl border text-center text-xs font-mono font-bold transition-colors ${
                telemetry?.ir.rearLeft
                  ? "bg-rose-500/15 border-rose-500/40 text-rose-500"
                  : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)]"
              }`}
            >
              REAR LEFT: {telemetry?.ir.rearLeft ? "TRIGGERED" : "CLEAR"}
            </div>
            <div
              className={`p-4 rounded-2xl border text-center text-xs font-mono font-bold transition-colors ${
                telemetry?.ir.rearRight
                  ? "bg-rose-500/15 border-rose-500/40 text-rose-500"
                  : "bg-[var(--sys-bg-tertiary)] border-[var(--sys-border)] text-[var(--sys-text-secondary)]"
              }`}
            >
              REAR RIGHT: {telemetry?.ir.rearRight ? "TRIGGERED" : "CLEAR"}
            </div>
          </div>
        </div>

        {/* Live JSON Snapshot Stream */}
        <div className="p-6 rounded-3xl bg-[var(--sys-bg-secondary)] border border-[var(--sys-border)] flex flex-col gap-2 font-mono shadow-md transition-colors duration-300">
          <div className="flex items-center justify-between text-xs text-[var(--sys-text-secondary)] pb-2 border-b border-[var(--sys-border)]">
            <span className="flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-[var(--sys-accent)]" /> Live JSON Telemetry Feed
            </span>
            <span className="text-[10px] text-emerald-500 font-bold">STREAMING @ 10Hz</span>
          </div>
          <pre className="text-[11px] text-[var(--sys-text-secondary)] bg-[var(--sys-bg-tertiary)] border border-[var(--sys-border)] rounded-2xl overflow-x-auto h-48 p-3">
            {JSON.stringify(telemetry || { status: "waiting_for_telemetry" }, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}
