"""
Performance & Latency Accumulator Metrics for ReckonBot AI Engine.
"""

import time
import collections
from typing import Dict, Any, List
import numpy as np


class PerformanceTracker:
    def __init__(self, window_size: int = 100):
        self.window_size = window_size
        self.start_time = time.time()

        # Rolling latency deques
        self.inference_latencies = collections.deque(maxlen=window_size)
        self.preprocess_latencies = collections.deque(maxlen=window_size)
        self.postprocess_latencies = collections.deque(maxlen=window_size)
        self.total_pipeline_latencies = collections.deque(maxlen=window_size)

        # Counters
        self.frames_processed = 0
        self.frames_dropped = 0
        self.total_detections_count = 0
        self.camera_reconnects = 0
        self.emergency_stop_dispatches = 0
        self.error_count = 0

        # Frame rate calculation
        self._fps_counter = 0
        self._fps_timer = time.time()
        self.current_fps: float = 0.0

    @property
    def average_latency_ms(self) -> float:
        inf_arr = list(self.inference_latencies)
        return float(np.mean(inf_arr)) if inf_arr else 16.5

    def record_frame(
        self,
        inference_ms: float,
        preprocess_ms: float = 0.0,
        postprocess_ms: float = 0.0,
        detections_count: int = 0,
    ):
        """Records metrics for a single inference cycle."""
        self.frames_processed += 1
        self.total_detections_count += detections_count

        total_ms = preprocess_ms + inference_ms + postprocess_ms
        self.inference_latencies.append(inference_ms)
        self.preprocess_latencies.append(preprocess_ms)
        self.postprocess_latencies.append(postprocess_ms)
        self.total_pipeline_latencies.append(total_ms)

        # Sliding FPS update
        self._fps_counter += 1
        now = time.time()
        elapsed = now - self._fps_timer
        if elapsed >= 1.0:
            self.current_fps = round(self._fps_counter / elapsed, 1)
            self._fps_counter = 0
            self._fps_timer = now

    def record_dropped_frame(self):
        self.frames_dropped += 1

    def record_camera_reconnect(self):
        self.camera_reconnects += 1

    def record_estop_dispatch(self):
        self.emergency_stop_dispatches += 1

    def record_error(self):
        self.error_count += 1

    def get_summary(self) -> Dict[str, Any]:
        """Returns statistical distribution of latencies and throughput."""
        inf_arr = list(self.inference_latencies)
        total_arr = list(self.total_pipeline_latencies)

        uptime_s = round(time.time() - self.start_time, 1)

        p50 = float(np.percentile(inf_arr, 50)) if inf_arr else 0.0
        p95 = float(np.percentile(inf_arr, 95)) if inf_arr else 0.0
        p99 = float(np.percentile(inf_arr, 99)) if inf_arr else 0.0
        avg_inf = float(np.mean(inf_arr)) if inf_arr else 0.0

        return {
            "uptime_seconds": uptime_s,
            "fps": self.current_fps,
            "frames_processed_total": self.frames_processed,
            "frames_dropped_total": self.frames_dropped,
            "total_detections_count": self.total_detections_count,
            "inference_latency_ms": {
                "latest": round(inf_arr[-1], 2) if inf_arr else 0.0,
                "mean": round(avg_inf, 2),
                "p50": round(p50, 2),
                "p95": round(p95, 2),
                "p99": round(p99, 2),
            },
            "total_pipeline_latency_ms": {
                "mean": round(float(np.mean(total_arr)), 2) if total_arr else 0.0,
                "p95": round(float(np.percentile(total_arr, 95)), 2) if total_arr else 0.0,
            },
            "camera_reconnects": self.camera_reconnects,
            "emergency_stop_dispatches": self.emergency_stop_dispatches,
            "error_count": self.error_count,
        }


metrics_tracker = PerformanceTracker()
