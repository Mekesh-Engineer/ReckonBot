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

class AIService {
  /**
   * Fetches all registered AI models and active model state.
   */
  async getModels(): Promise<{ models: ModelVersion[]; activeModel: ModelVersion } | null> {
    try {
      const res = await fetch('/api/bot1/ai/models', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
      });

      if (!res.ok) return null;
      return await res.json();
    } catch (err) {
      console.warn('Failed to fetch AI models:', err);
      return null;
    }
  }

  /**
   * Switches the active AI model version.
   */
  async setActiveModel(modelId: string): Promise<boolean> {
    try {
      const res = await fetch('/api/bot1/ai/models/active', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modelId }),
      });

      return res.ok;
    } catch (err) {
      console.warn('Failed to set active AI model:', err);
      return false;
    }
  }

  /**
   * Fetches real-time detection events log.
   */
  async getEvents(limit = 50): Promise<AIDetectionEvent[]> {
    try {
      const res = await fetch(`/api/bot1/ai/events?limit=${limit}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
      });

      if (!res.ok) return [];
      const data = await res.json();
      return data.events || [];
    } catch (err) {
      console.warn('Failed to fetch AI events:', err);
      return [];
    }
  }
}

export const aiService = new AIService();
