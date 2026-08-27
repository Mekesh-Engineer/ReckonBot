/**
 * Detection Domain Types
 *
 * Defines YOLOv8 bounding box annotations, detection classes,
 * confidence scores, and monocular depth estimates from the AI service.
 */

/** Supported YOLOv8 detection classes */
export type DetectionClass =
  | 'person'
  | 'chair'
  | 'table'
  | 'door'
  | 'box'
  | 'cone'
  | 'damaged_box'
  | 'fire_extinguisher'
  | 'traffic_cone'
  | 'barrier'
  | 'vehicle'
  | 'animal'
  | 'unknown';

/** Severity levels for detected objects */
export type DetectionSeverity = 'critical' | 'warning' | 'info';

/** Single bounding box detection from YOLOv8 */
export interface BoundingBox {
  /** Top-left X coordinate (pixels) */
  x1: number;
  /** Top-left Y coordinate (pixels) */
  y1: number;
  /** Bottom-right X coordinate (pixels) */
  x2: number;
  /** Bottom-right Y coordinate (pixels) */
  y2: number;
}

/** Complete detection result for a single object */
export interface Detection {
  id: string;
  label: DetectionClass;
  confidence: number;        // 0.0–1.0
  bbox: BoundingBox;
  estimatedDistanceM: number; // Monocular depth estimate
  severity: DetectionSeverity;
  timestamp: string;          // ISO 8601
}

/** Frame-level detection results from the AI pipeline */
export interface DetectionFrame {
  frameId: string;
  timestamp: string;          // ISO 8601
  detections: Detection[];
  fps: number;
  inferenceLatencyMs: number;
  modelVersion: string;
}

/** AI service health status */
export interface AIHealthStatus {
  gpuMemoryUsageMB: number;
  fps: number;
  inferenceLatencyMs: number;
  modelsLoaded: string[];
  status: 'healthy' | 'degraded' | 'offline';
}
