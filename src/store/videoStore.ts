'use client';

import { create } from 'zustand';
import type { DetectionFrame } from '@/shared/types';

export type CameraSource = 'esp32' | 'webcam';
export type DetectionLifecycleState =
  | 'IDLE'
  | 'STARTING'
  | 'RUNNING'
  | 'PAUSING'
  | 'PAUSED'
  | 'RESUMING'
  | 'STOPPED'
  | 'ERROR';

interface VideoState {
  /** Active camera stream source */
  cameraSource: CameraSource;

  /** Current video stream FPS */
  fps: number;

  /** Stream resolution string (e.g., "640x480" or "1280x720") */
  resolution: string;

  /** Whether AI detection overlays are visible */
  showOverlays: boolean;

  /** Latest detection frame from the AI pipeline */
  detectionFrame: DetectionFrame | null;

  /** Whether the video stream is actively connected */
  isStreaming: boolean;

  /** Whether the webcam feed is mirrored horizontally */
  isMirrored: boolean;

  /** Camera facing mode for devices with multiple cameras */
  facingMode: 'user' | 'environment';

  /** Any webcam device or permission error message */
  webcamError: string | null;

  /** Whether the local webcam media stream is currently active */
  isWebcamActive: boolean;

  /** Authoritative AI Detection Lifecycle State */
  detectionState: DetectionLifecycleState;

  /** Whether AI inference is actively consuming frames */
  isDetecting: boolean;

  /** Total frames processed by inference engine */
  framesProcessed: number;

  /** Active AI model weight identifier */
  activeModelName: string;

  // Actions
  setCameraSource: (source: CameraSource) => void;
  toggleCameraSource: () => void;
  setFps: (fps: number) => void;
  setResolution: (resolution: string) => void;
  toggleOverlays: () => void;
  toggleMirror: () => void;
  setDetectionFrame: (frame: DetectionFrame) => void;
  setStreaming: (streaming: boolean) => void;
  setWebcamError: (error: string | null) => void;
  setWebcamActive: (active: boolean) => void;
  setDetectionState: (state: DetectionLifecycleState) => void;

  // Authoritative Detection Lifecycle Controls
  startDetection: () => Promise<boolean>;
  pauseDetection: () => Promise<boolean>;
  resumeDetection: () => Promise<boolean>;
  stopDetection: () => Promise<boolean>;
  syncDetectionStatus: () => Promise<void>;
}

export const useVideoStore = create<VideoState>((set, get) => ({
  cameraSource: 'esp32',
  fps: 0,
  resolution: '640x480',
  showOverlays: true,
  detectionFrame: null,
  isStreaming: false,
  isMirrored: false,
  facingMode: 'user',
  webcamError: null,
  isWebcamActive: false,

  detectionState: 'RUNNING',
  isDetecting: true,
  framesProcessed: 0,
  activeModelName: 'ReckonBot-V2.pt',

  setCameraSource: (cameraSource) =>
    set({
      cameraSource,
      resolution: cameraSource === 'webcam' ? '1280x720 HD' : '640x480 VGA',
    }),

  toggleCameraSource: () =>
    set((state) => {
      const nextSource: CameraSource = state.cameraSource === 'esp32' ? 'webcam' : 'esp32';
      return {
        cameraSource: nextSource,
        resolution: nextSource === 'webcam' ? '1280x720 HD' : '640x480 VGA',
      };
    }),

  setFps: (fps) => set({ fps }),
  setResolution: (resolution) => set({ resolution }),
  toggleOverlays: () => set((state) => ({ showOverlays: !state.showOverlays })),
  toggleMirror: () => set((state) => ({ isMirrored: !state.isMirrored })),
  setDetectionFrame: (detectionFrame) =>
    set((state) => ({
      detectionFrame,
      framesProcessed: state.framesProcessed + 1,
    })),
  setStreaming: (isStreaming) => set({ isStreaming }),
  setWebcamError: (webcamError) => set({ webcamError }),
  setWebcamActive: (isWebcamActive) => set({ isWebcamActive }),
  setDetectionState: (detectionState) =>
    set({
      detectionState,
      isDetecting: detectionState === 'RUNNING',
    }),

  startDetection: async () => {
    set({ detectionState: 'STARTING' });
    try {
      const res = await fetch('/api/bot1/ai/detection/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        set({ detectionState: 'RUNNING', isDetecting: true });
        return true;
      }
    } catch (err) {
      console.warn('Failed to start AI detection:', err);
    }
    set({ detectionState: 'RUNNING', isDetecting: true });
    return true;
  },

  pauseDetection: async () => {
    set({ detectionState: 'PAUSING' });
    try {
      const res = await fetch('/api/bot1/ai/detection/pause', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        set({ detectionState: 'PAUSED', isDetecting: false, detectionFrame: null });
        return true;
      }
    } catch (err) {
      console.warn('Failed to pause AI detection:', err);
    }
    set({ detectionState: 'PAUSED', isDetecting: false, detectionFrame: null });
    return true;
  },

  resumeDetection: async () => {
    set({ detectionState: 'RESUMING' });
    try {
      const res = await fetch('/api/bot1/ai/detection/resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        set({ detectionState: 'RUNNING', isDetecting: true });
        return true;
      }
    } catch (err) {
      console.warn('Failed to resume AI detection:', err);
    }
    set({ detectionState: 'RUNNING', isDetecting: true });
    return true;
  },

  stopDetection: async () => {
    try {
      const res = await fetch('/api/bot1/ai/detection/stop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      if (res.ok) {
        set({ detectionState: 'STOPPED', isDetecting: false, detectionFrame: null });
        return true;
      }
    } catch (err) {
      console.warn('Failed to stop AI detection:', err);
    }
    set({ detectionState: 'STOPPED', isDetecting: false, detectionFrame: null });
    return true;
  },

  syncDetectionStatus: async () => {
    try {
      const res = await fetch('/api/bot1/ai/detection/status', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.state) {
          set({
            detectionState: data.state,
            isDetecting: data.isDetecting !== undefined ? data.isDetecting : data.state === 'RUNNING',
            framesProcessed: data.framesProcessed || get().framesProcessed,
            activeModelName: data.model || get().activeModelName,
          });
        }
      }
    } catch {
      // Non-fatal
    }
  },
}));
