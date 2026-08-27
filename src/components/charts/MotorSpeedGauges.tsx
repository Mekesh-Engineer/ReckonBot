'use client';

import React from 'react';

interface MotorSpeedGaugeProps {
  label: string;
  pwm: number;      // 0–255
  maxPwm?: number;   // Default 255
  color?: string;    // Gradient color
  size?: number;     // SVG size in pixels
}

/**
 * Animated radial SVG gauge displaying motor PWM duty cycle.
 * Features a smooth arc fill with gradient coloring and numeric readout.
 */
export function MotorSpeedGauge({
  label,
  pwm,
  maxPwm = 255,
  color = 'var(--color-accent-primary)',
  size = 140,
}: MotorSpeedGaugeProps) {
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const percentage = Math.min((pwm / maxPwm) * 100, 100);
  const arcLength = circumference * 0.75; // 270° arc
  const offset = arcLength - (arcLength * percentage) / 100;

  const gaugeColor =
    percentage > 80 ? 'var(--color-status-danger)' :
    percentage > 50 ? 'var(--color-accent-amber)' :
    color;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          viewBox="0 0 120 120"
          className="transform -rotate-[135deg]"
          style={{ width: size, height: size }}
        >
          {/* Track */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            className="gauge-track"
            strokeDasharray={`${arcLength} ${circumference}`}
          />
          {/* Fill */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            className="gauge-fill"
            stroke={gaugeColor}
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={offset}
            style={{
              filter: `drop-shadow(0 0 6px ${gaugeColor})`,
            }}
          />
        </svg>

        {/* Center Value */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center"
        >
          <span
            className="text-2xl font-bold font-mono tabular-nums"
            style={{ color: gaugeColor }}
          >
            {pwm}
          </span>
          <span
            className="text-[10px] font-medium uppercase tracking-wider"
            style={{ color: 'var(--color-text-muted)' }}
          >
            PWM
          </span>
        </div>
      </div>

      <span
        className="text-xs font-semibold uppercase tracking-wider"
        style={{ color: 'var(--color-text-secondary)' }}
      >
        {label}
      </span>
    </div>
  );
}
