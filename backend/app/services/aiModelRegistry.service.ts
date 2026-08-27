/**
 * AI Model Registry & Detection Event Service
 * Manages computer vision models, performance metrics, versioning,
 * and rolling event logs for the ReckonBot vision system.
 */

export interface ModelMetrics {
  mAP50: number;
  mAP50_95: number;
  precision: number;
  recall: number;
  f1Score: number;
  inferenceFps: number;
  inferenceLatencyMs: number;
}

export interface ModelVersion {
  id: string;
  name: string;
  version: string;
  status: 'ACTIVE' | 'STANDBY' | 'DEPRECATED' | 'TRAINING';
  architecture: string;
  datasetVersion: string;
  trainingImages: number;
  classesCount: number;
  trainingDate: string;
  epochs: number;
  batchSize: number;
  imageSize: number;
  metrics: ModelMetrics;
  exportFormats: string[];
  author: string;
  notes: string;
}

export interface AIDetectionEvent {
  id: string;
  timestamp: string;
  label: string;
  category: 'person' | 'obstacle' | 'furniture' | 'safety';
  confidence: number;
  estimatedDistanceM: number;
  severity: 'critical' | 'warning' | 'info';
  cameraId: string;
  frameId: string;
  bbox: { x1: number; y1: number; x2: number; y2: number };
  autoBrakeTriggered: boolean;
}

class AIModelRegistryService {
  private activeModelId: string = 'model-v3.1';

  private models: ModelVersion[] = [
    {
      id: 'model-v3.1',
      name: 'ReckonBot-Vision-YOLOv8n-Depth',
      version: 'v3.1',
      status: 'ACTIVE',
      architecture: 'YOLOv8n + Monocular Geometric Depth',
      datasetVersion: 'v3.2-augmented',
      trainingImages: 4850,
      classesCount: 8,
      trainingDate: '2026-08-20T14:30:00Z',
      epochs: 100,
      batchSize: 32,
      imageSize: 640,
      metrics: {
        mAP50: 91.4,
        mAP50_95: 73.2,
        precision: 93.1,
        recall: 89.7,
        f1Score: 91.3,
        inferenceFps: 28.4,
        inferenceLatencyMs: 35.2,
      },
      exportFormats: ['ONNX', 'TFLite (FP16)', 'PyTorch (.pt)', 'TensorRT (FP16)'],
      author: 'ReckonBot Perception Team',
      notes: 'Optimized for pedestrian, obstacle and hazard detection with sub-50ms auto-brake response.',
    },
    {
      id: 'model-v3.0',
      name: 'ReckonBot-Vision-YOLOv8n',
      version: 'v3.0',
      status: 'STANDBY',
      architecture: 'YOLOv8n Standard',
      datasetVersion: 'v3.0-clean',
      trainingImages: 3600,
      classesCount: 8,
      trainingDate: '2026-07-15T10:00:00Z',
      epochs: 80,
      batchSize: 32,
      imageSize: 640,
      metrics: {
        mAP50: 88.6,
        mAP50_95: 69.8,
        precision: 90.2,
        recall: 86.4,
        f1Score: 88.2,
        inferenceFps: 31.0,
        inferenceLatencyMs: 32.2,
      },
      exportFormats: ['ONNX', 'PyTorch (.pt)'],
      author: 'ReckonBot Perception Team',
      notes: 'Baseline YOLOv8n detector with standard augmentations.',
    },
    {
      id: 'model-v2.0',
      name: 'ReckonBot-Vision-YOLOv5s',
      version: 'v2.0',
      status: 'DEPRECATED',
      architecture: 'YOLOv5s',
      datasetVersion: 'v2.1',
      trainingImages: 2400,
      classesCount: 6,
      trainingDate: '2026-04-10T12:00:00Z',
      epochs: 60,
      batchSize: 16,
      imageSize: 640,
      metrics: {
        mAP50: 82.3,
        mAP50_95: 61.5,
        precision: 84.1,
        recall: 80.6,
        f1Score: 82.3,
        inferenceFps: 22.0,
        inferenceLatencyMs: 45.4,
      },
      exportFormats: ['ONNX', 'TorchScript'],
      author: 'ReckonBot Perception Team',
      notes: 'Legacy YOLOv5 model. Replaced by YOLOv8n v3.x series.',
    },
  ];

  private recentEvents: AIDetectionEvent[] = [
    {
      id: 'ai-evt-1',
      timestamp: new Date(Date.now() - 4000).toISOString(),
      label: 'person',
      category: 'person',
      confidence: 0.947,
      estimatedDistanceM: 1.42,
      severity: 'warning',
      cameraId: 'ESP32-CAM-01',
      frameId: 'FRM-98421',
      bbox: { x1: 180, y1: 65, x2: 360, y2: 440 },
      autoBrakeTriggered: false,
    },
    {
      id: 'ai-evt-2',
      timestamp: new Date(Date.now() - 15000).toISOString(),
      label: 'traffic_cone',
      category: 'obstacle',
      confidence: 0.912,
      estimatedDistanceM: 0.85,
      severity: 'warning',
      cameraId: 'ESP32-CAM-01',
      frameId: 'FRM-98390',
      bbox: { x1: 420, y1: 220, x2: 510, y2: 390 },
      autoBrakeTriggered: false,
    },
    {
      id: 'ai-evt-3',
      timestamp: new Date(Date.now() - 42000).toISOString(),
      label: 'barrier',
      category: 'obstacle',
      confidence: 0.885,
      estimatedDistanceM: 0.44,
      severity: 'critical',
      cameraId: 'ESP32-CAM-01',
      frameId: 'FRM-98312',
      bbox: { x1: 120, y1: 180, x2: 540, y2: 430 },
      autoBrakeTriggered: true,
    },
  ];

  getModels(): ModelVersion[] {
    return this.models;
  }

  getActiveModel(): ModelVersion {
    const active = this.models.find((m) => m.id === this.activeModelId);
    return active || this.models[0];
  }

  setActiveModel(modelId: string): boolean {
    const target = this.models.find((m) => m.id === modelId);
    if (!target) return false;

    this.models.forEach((m) => {
      if (m.id === modelId) {
        m.status = 'ACTIVE';
      } else if (m.status === 'ACTIVE') {
        m.status = 'STANDBY';
      }
    });

    this.activeModelId = modelId;
    return true;
  }

  getRecentEvents(limit = 50): AIDetectionEvent[] {
    return this.recentEvents.slice(0, limit);
  }

  logDetectionEvent(event: Omit<AIDetectionEvent, 'id' | 'timestamp'>): AIDetectionEvent {
    const newEvent: AIDetectionEvent = {
      id: `ai-evt-${Date.now()}`,
      timestamp: new Date().toISOString(),
      ...event,
    };

    this.recentEvents.unshift(newEvent);
    if (this.recentEvents.length > 200) {
      this.recentEvents.pop();
    }

    return newEvent;
  }
}

export const aiModelRegistry = new AIModelRegistryService();
