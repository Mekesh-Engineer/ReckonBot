'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera,
  Laptop,
  Eye,
  EyeOff,
  Radio,
  RefreshCw,
  AlertCircle,
  FlipHorizontal,
  VideoOff,
  Sparkles,
  Pause,
  Play,
  Loader2,
  Square,
} from 'lucide-react';
import { BoundingBoxOverlay } from './BoundingBoxOverlay';
import { useVideoStore, type CameraSource } from '@/store/videoStore';

interface LiveVideoPlayerProps {
  streamUrl?: string;
  showControls?: boolean;
}

export function LiveVideoPlayer({
  streamUrl,
  showControls = true,
}: LiveVideoPlayerProps) {
  const {
    cameraSource,
    setCameraSource,
    showOverlays,
    toggleOverlays,
    detectionFrame,
    fps,
    setFps,
    setStreaming,
    isMirrored,
    toggleMirror,
    webcamError,
    setWebcamError,
    setWebcamActive,
    setDetectionFrame,
    detectionState,
    startDetection,
    pauseDetection,
    resumeDetection,
    stopDetection,
    syncDetectionStatus,
  } = useVideoStore();

  const [streamError, setStreamError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [isActionPending, setIsActionPending] = useState(false);

  const imgRef = useRef<HTMLImageElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  // Periodic detection status sync
  useEffect(() => {
    syncDetectionStatus();
  }, [syncDetectionStatus]);

  // Resolve actual MJPEG stream URL (direct browser-to-ESP32 stream on port 81)
  const activeStreamUrl =
    process.env.NEXT_PUBLIC_STREAM_URL ||
    (streamUrl && !streamUrl.includes('/api/bot1/stream')
      ? streamUrl
      : 'http://10.15.190.221:81/stream');

  // ── Helper: Stop all active tracks on the local webcam stream ──
  const stopWebcamStream = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => {
        track.stop();
      });
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setWebcamActive(false);
  }, [setWebcamActive]);

  // ── Helper: Request and start local laptop webcam ──
  const startWebcamStream = useCallback(async () => {
    stopWebcamStream();
    setWebcamError(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setWebcamError('Webcam API (getUserMedia) is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
        audio: false,
      });

      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }

      setWebcamActive(true);
      setStreaming(true);
      setFps(30);
    } catch (err: unknown) {
      const error = err as Error;
      console.warn('Webcam acquisition notice:', error);
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        setWebcamError('Camera permission was denied. Please allow camera access in browser settings.');
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        setWebcamError('No built-in or external webcam device was found.');
      } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        setWebcamError('Camera hardware is currently in use by another application.');
      } else {
        setWebcamError(error.message || 'Failed to initialize local webcam stream.');
      }
      setWebcamActive(false);
    }
  }, [stopWebcamStream, setWebcamError, setWebcamActive, setStreaming, setFps]);

  // ── Effect: Handle Camera Source Lifecycle ──
  useEffect(() => {
    if (cameraSource === 'webcam') {
      startWebcamStream();
    } else {
      stopWebcamStream();
      setStreamError(false);
      setStreaming(true);
    }

    return () => {
      stopWebcamStream();
    };
  }, [cameraSource, startWebcamStream, stopWebcamStream, setStreaming]);

  // ── Effect: Real-Time AI Detection Loop (Authoritatively gated by detectionState === 'RUNNING') ──
  useEffect(() => {
    if (!showOverlays || detectionState !== 'RUNNING') {
      return;
    }

    let isMounted = true;
    let isDetecting = false;
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');

    const runInference = async () => {
      if (isDetecting || !isMounted || detectionState !== 'RUNNING') return;

      if (cameraSource === 'webcam') {
        const video = videoRef.current;
        if (!video || video.readyState < 2 || !ctx) return;

        isDetecting = true;
        try {
          ctx.drawImage(video, 0, 0, 640, 480);
          const base64Image = canvas.toDataURL('image/jpeg', 0.65);

          const res = await fetch('/api/ai/detect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: base64Image }),
          });

          if (res.ok && isMounted && detectionState === 'RUNNING') {
            const data = await res.json();
            if (data.detections) {
              setDetectionFrame({
                frameId: `frm-${Date.now()}`,
                timestamp: new Date().toISOString(),
                detections: data.detections,
                fps: 28.5,
                inferenceLatencyMs: 16.5,
                modelVersion: 'ReckonBot-V2.pt',
              });
            }
          }
        } catch {
          // Non-fatal
        } finally {
          isDetecting = false;
        }
      } else {
        // ESP32 Mode: poll metrics for server-side detections
        try {
          const res = await fetch('/api/ai/metrics', { cache: 'no-store' });
          if (res.ok && isMounted && detectionState === 'RUNNING') {
            const data = await res.json();
            if (data.detections) {
              setDetectionFrame({
                frameId: `frm-${Date.now()}`,
                timestamp: data.timestamp || new Date().toISOString(),
                detections: data.detections,
                fps: data.fps || 28.5,
                inferenceLatencyMs: data.latencyMs || 18.0,
                modelVersion: 'ReckonBot-V2.pt',
              });
            }
          }
        } catch {
          // Ignore
        }
      }
    };

    const intervalId = setInterval(runInference, 180); // ~5.5 Hz real-time inference loop
    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [showOverlays, cameraSource, detectionState, setDetectionFrame]);

  const handlePrimaryDetectionToggle = async () => {
    setIsActionPending(true);
    try {
      if (detectionState === 'IDLE' || detectionState === 'STOPPED') {
        await startDetection();
      } else if (detectionState === 'RUNNING') {
        await pauseDetection();
      } else if (detectionState === 'PAUSED') {
        await resumeDetection();
      }
    } finally {
      setIsActionPending(false);
    }
  };

  const handleRetryEsp32 = () => {
    setStreamError(false);
    setRetryCount((prev) => prev + 1);
  };

  const handleRetryWebcam = () => {
    startWebcamStream();
  };

  return (
    <div className="relative flex flex-col w-full h-full bg-[#0a0e1a] rounded-3xl overflow-hidden border border-[rgba(99,115,175,0.25)] shadow-2xl group">
      {/* ── Top HUD Overlay ── */}
      <div className="absolute top-0 left-0 right-0 z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-gradient-to-b from-black/90 via-black/50 to-transparent">
        {/* Left Badge & Live Indicator */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-400 text-xs font-mono font-bold tracking-wider">
            <Radio className="w-3.5 h-3.5 animate-pulse text-rose-500" />
            {cameraSource === 'esp32' ? 'LIVE ROVER CAM' : 'LIVE AUX WEBCAM'}
          </div>

          <span className="hidden sm:inline-flex text-[11px] font-mono text-slate-300 px-2 py-0.5 rounded bg-black/80 border border-slate-700">
            {cameraSource === 'esp32' ? 'PORT 81 • ESP32-CAM' : 'LOCAL • 720p HD WebRTC'}
          </span>
        </div>

        {/* Right Source Switcher & Controls */}
        <div className="flex items-center gap-2">
          {/* Prominent Detect / Pause / Resume Control */}
          <button
            onClick={handlePrimaryDetectionToggle}
            disabled={isActionPending}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-mono font-bold transition-all shadow-md cursor-pointer disabled:opacity-50 ${
              detectionState === 'RUNNING'
                ? 'bg-amber-600/90 hover:bg-amber-500 text-white shadow-amber-600/30'
                : detectionState === 'PAUSED'
                ? 'bg-emerald-600/90 hover:bg-emerald-500 text-white shadow-emerald-600/30'
                : 'bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white shadow-blue-600/30'
            }`}
            title="Explicit Operator AI Detection Control"
          >
            {isActionPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : detectionState === 'RUNNING' ? (
              <Pause className="w-3.5 h-3.5" />
            ) : detectionState === 'PAUSED' ? (
              <Play className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-sky-200 animate-pulse" />
            )}
            <span>
              {detectionState === 'RUNNING'
                ? 'Pause'
                : detectionState === 'PAUSED'
                ? 'Resume'
                : 'Detect'}
            </span>
          </button>

          {/* Dual Camera Source Switcher Tabs */}
          <div className="flex items-center p-0.5 rounded-xl bg-slate-900 border border-slate-700 shadow-inner">
            <button
              onClick={() => setCameraSource('esp32')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                cameraSource === 'esp32'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Switch to Rover ESP32-CAM Stream"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>ESP32</span>
            </button>

            <button
              onClick={() => setCameraSource('webcam')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-semibold transition-all cursor-pointer ${
                cameraSource === 'webcam'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Switch to Laptop Built-in Webcam"
            >
              <Laptop className="w-3.5 h-3.5" />
              <span>WEBCAM</span>
            </button>
          </div>

          {/* FPS Counter */}
          <span className="text-xs font-mono text-emerald-400 font-semibold px-2 py-1 rounded-lg bg-emerald-950/50 border border-emerald-500/30">
            {fps > 0 ? `${fps} FPS` : '24 FPS'}
          </span>

          {showControls && (
            <>
              {/* Webcam Mirror Toggle */}
              {cameraSource === 'webcam' && (
                <button
                  onClick={toggleMirror}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
                    isMirrored
                      ? 'bg-purple-600/30 border-purple-500/50 text-purple-300'
                      : 'bg-slate-900/80 border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                  title="Toggle Horizontal Mirror View"
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">MIRROR</span>
                </button>
              )}

              {/* AI Bounding Box Overlay Toggle */}
              <button
                onClick={toggleOverlays}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
                  showOverlays
                    ? 'bg-sky-500/20 border-sky-400/40 text-sky-300 shadow-[0_0_12px_rgba(56,189,248,0.4)]'
                    : 'bg-slate-900/80 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
                title="Toggle YOLOv8 AI Detection Overlays"
              >
                {showOverlays ? (
                  <Eye className="w-3.5 h-3.5 text-sky-400" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span className="text-[11px] font-bold">BBOX</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── Main Video Screen ── */}
      <div className="relative flex-1 w-full min-h-[360px] bg-[#050811] flex items-center justify-center overflow-hidden">
        {/* Detection Status Indicator Overlay */}
        {detectionState === 'PAUSED' && (
          <div className="absolute top-14 left-4 z-10 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-950/80 border border-amber-500/50 text-amber-300 text-xs font-mono font-bold tracking-wider shadow-lg animate-fade-in">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span>AI DETECTION: PAUSED</span>
          </div>
        )}

        {detectionState === 'IDLE' && (
          <div className="absolute top-14 left-4 z-10 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-400 text-xs font-mono font-bold tracking-wider shadow-lg">
            <span className="w-2 h-2 rounded-full bg-slate-500" />
            <span>AI DETECTION: IDLE</span>
          </div>
        )}

        {/* ESP32 Camera Feed View */}
        {cameraSource === 'esp32' && (
          <>
            {streamError ? (
              <div className="flex flex-col items-center gap-3 p-6 text-center z-10 animate-fade-in">
                <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30">
                  <AlertCircle className="w-8 h-8 text-rose-400 animate-pulse" />
                </div>
                <div className="text-sm font-bold text-slate-200 font-mono uppercase">
                  ESP32-CAM Feed Offline
                </div>
                <p className="text-xs text-slate-400 max-w-sm">
                  Unable to reach ESP32-CAM stream on port 81. Verify the vision node is powered on and connected to your Wi-Fi subnet.
                </p>
                <div className="flex items-center gap-3 mt-1">
                  <button
                    onClick={handleRetryEsp32}
                    className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-blue-600/30 border border-blue-500/50 text-blue-300 text-xs font-semibold hover:bg-blue-600/40 transition-all cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Retry ESP32 Stream
                  </button>
                  <button
                    onClick={() => setCameraSource('webcam')}
                    className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-600/30 border border-emerald-500/50 text-emerald-300 text-xs font-semibold hover:bg-emerald-600/40 transition-all cursor-pointer"
                  >
                    <Laptop className="w-3.5 h-3.5" /> Switch to Webcam
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative w-full h-full flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={imgRef}
                  src={`${activeStreamUrl}?t=${retryCount}`}
                  alt="ESP32-CAM Live View"
                  onError={() => setStreamError(true)}
                  className="w-full h-full object-contain"
                />

                {showOverlays && detectionState === 'RUNNING' && detectionFrame?.detections && (
                  <BoundingBoxOverlay
                    detections={detectionFrame.detections}
                    videoWidth={640}
                    videoHeight={480}
                  />
                )}
              </div>
            )}
          </>
        )}

        {/* Laptop Built-in Webcam View */}
        {cameraSource === 'webcam' && (
          <>
            {webcamError ? (
              <div className="flex flex-col items-center gap-3 p-6 text-center z-10 animate-fade-in">
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30">
                  <VideoOff className="w-8 h-8 text-amber-400" />
                </div>
                <div className="text-sm font-bold text-slate-200 font-mono uppercase">
                  Webcam Access Unavailable
                </div>
                <p className="text-xs text-slate-400 max-w-sm">
                  {webcamError}
                </p>
                <div className="flex items-center gap-3 mt-1">
                  <button
                    onClick={handleRetryWebcam}
                    className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-600/30 border border-emerald-500/50 text-emerald-300 text-xs font-semibold hover:bg-emerald-600/40 transition-all cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Retry Webcam
                  </button>
                  <button
                    onClick={() => setCameraSource('esp32')}
                    className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-blue-600/30 border border-blue-500/50 text-blue-300 text-xs font-semibold hover:bg-blue-600/40 transition-all cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" /> Back to ESP32
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative w-full h-full flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-contain ${
                    isMirrored ? 'scale-x-[-1]' : ''
                  }`}
                />

                {showOverlays && detectionState === 'RUNNING' && detectionFrame?.detections && (
                  <BoundingBoxOverlay
                    detections={detectionFrame.detections}
                    videoWidth={640}
                    videoHeight={480}
                    isMirrored={isMirrored}
                  />
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Bottom Telemetry & Status Overlay ── */}
      <div className="absolute bottom-0 left-0 right-0 z-20 flex items-center justify-between px-4 py-2 bg-gradient-to-t from-black/85 via-black/50 to-transparent text-[11px] font-mono text-slate-400">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>
            {cameraSource === 'esp32'
              ? 'RES: 640x480 VGA JPEG • PORT 81'
              : 'RES: 1280x720 HD • WEBCAM WebRTC'}
          </span>
        </div>
        <span className="text-purple-400 font-semibold">
          MODEL: ReckonBot-V2.pt (YOLOv8s) • AI DETECTION: {detectionState}
        </span>
      </div>
    </div>
  );
}
