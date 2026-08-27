'use client';

import React from 'react';
import type { Detection } from '@/shared/types';

interface BoundingBoxOverlayProps {
  detections: Detection[];
  videoWidth?: number;
  videoHeight?: number;
  isMirrored?: boolean;
}

const CLASS_COLORS: Record<string, string> = {
  female: '#38bdf8',       // Cyan
  male: '#38bdf8',         // Cyan
  person: '#38bdf8',       // Cyan
  box: '#f59e0b',          // Amber
  cargo: '#f59e0b',        // Amber
  damaged_box: '#ef4444',  // Crimson Red (Defect)
  defect: '#ef4444',       // Crimson Red
  door: '#10b981',         // Green
  table: '#a855f7',        // Purple
  chair: '#a855f7',        // Purple
  cone: '#f97316',         // Orange
};

export function BoundingBoxOverlay({
  detections,
  videoWidth = 640,
  videoHeight = 480,
  isMirrored = false,
}: BoundingBoxOverlayProps) {
  if (!detections || detections.length === 0) return null;

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
      <svg
        viewBox={`0 0 ${videoWidth} ${videoHeight}`}
        className="w-full h-full"
        preserveAspectRatio="none"
      >
        {detections.map((det) => {
          const rawX1 = det.bbox?.x1 ?? 0;
          const rawX2 = det.bbox?.x2 ?? 0;
          const y1 = det.bbox?.y1 ?? 0;
          const y2 = det.bbox?.y2 ?? 0;

          const x1 = isMirrored ? Math.max(0, videoWidth - rawX2) : rawX1;
          const x2 = isMirrored ? Math.min(videoWidth, videoWidth - rawX1) : rawX2;
          const width = Math.max(10, x2 - x1);
          const height = Math.max(10, y2 - y1);

          const isCritical = det.severity === 'critical' || det.estimatedDistanceM < 0.6;
          const baseColor = CLASS_COLORS[det.label?.toLowerCase()] || '#38bdf8';
          const strokeColor = isCritical ? '#ef4444' : baseColor;
          const bgColor = isCritical ? 'rgba(239, 68, 68, 0.18)' : 'rgba(56, 189, 248, 0.12)';

          const tagWidth = Math.max(100, Math.min(width, 180));

          return (
            <g key={det.id || `${det.label}-${x1}-${y1}`} className="transition-all duration-150">
              {/* Bounding Box Rect */}
              <rect
                x={x1}
                y={y1}
                width={width}
                height={height}
                fill={bgColor}
                stroke={strokeColor}
                strokeWidth="2.5"
                rx="6"
                style={{
                  filter: `drop-shadow(0 0 8px ${strokeColor})`,
                }}
              />

              {/* Corner Accent Brackets */}
              <path
                d={`M ${x1} ${y1 + 14} L ${x1} ${y1} L ${x1 + 14} ${y1}`}
                stroke={strokeColor}
                strokeWidth="3.5"
                fill="none"
              />
              <path
                d={`M ${x2 - 14} ${y1} L ${x2} ${y1} L ${x2} ${y1 + 14}`}
                stroke={strokeColor}
                strokeWidth="3.5"
                fill="none"
              />
              <path
                d={`M ${x1} ${y2 - 14} L ${x1} ${y2} L ${x1 + 14} ${y2}`}
                stroke={strokeColor}
                strokeWidth="3.5"
                fill="none"
              />
              <path
                d={`M ${x2 - 14} ${y2} L ${x2} ${y2} L ${x2} ${y2 - 14}`}
                stroke={strokeColor}
                strokeWidth="3.5"
                fill="none"
              />

              {/* Top Tag Banner */}
              <rect
                x={x1}
                y={Math.max(0, y1 - 22)}
                width={tagWidth}
                height="22"
                fill={strokeColor}
                rx="4"
              />

              {/* Tag Text */}
              <text
                x={x1 + 6}
                y={Math.max(0, y1 - 22) + 15}
                fill="#0f172a"
                fontSize="10"
                fontWeight="bold"
                fontFamily="monospace"
              >
                {det.label?.toUpperCase()} {Math.round((det.confidence || 0.9) * 100)}% | {(det.estimatedDistanceM || 1.0).toFixed(1)}m
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
