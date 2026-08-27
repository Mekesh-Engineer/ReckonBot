"""
Performance Benchmarking Tool for ReckonBot AI Engine.
Measures latency distribution (mean, p50, p95, p99), frame throughput (FPS),
and system resource consumption over a configurable sample set.
"""

import sys
import os
import time
import psutil
import numpy as np

# Ensure UTF-8 output on Windows consoles
if sys.stdout.encoding != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

# Ensure ai-service root is in Python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.model.manager import model_manager
from app.model.inference import inference_engine
from app.vision.tracking import object_tracker
from app.vision.postprocessing import postprocess_detections
from app.vision.visualization import draw_tactical_annotations


def run_benchmark(iterations: int = 50):
    print("=" * 75)
    print("[*] RECKONBOT AI ENGINE - COMPREHENSIVE PERFORMANCE BENCHMARK")
    print("=" * 75)

    print(f"\n[1/3] Initializing Model Engine...")
    model_manager.initialize()

    print(f"\n[2/3] Executing {iterations} End-to-End Pipeline Iterations (640x480 RGB)...")

    # Generate synthetic benchmark frame
    sample_frame = np.zeros((480, 640, 3), dtype=np.uint8)
    sample_frame[120:340, 200:440] = (220, 160, 60)

    inference_times = []
    tracking_times = []
    postprocess_times = []
    render_times = []
    total_pipeline_times = []

    process = psutil.Process()
    cpu_before = psutil.cpu_percent(interval=None)
    mem_before_mb = process.memory_info().rss / (1024 * 1024)

    for i in range(iterations):
        t0 = time.perf_counter()

        # Step A: Inference
        t_inf_start = time.perf_counter()
        raw_dets, inf_latency = inference_engine.predict(sample_frame)
        t_inf_end = time.perf_counter()
        inference_times.append((t_inf_end - t_inf_start) * 1000.0)

        # Step B: Tracking
        t_track_start = time.perf_counter()
        tracked = object_tracker.update(raw_dets)
        t_track_end = time.perf_counter()
        tracking_times.append((t_track_end - t_track_start) * 1000.0)

        # Step C: Postprocessing
        t_post_start = time.perf_counter()
        dets = postprocess_detections(tracked, frame_width=640, frame_height=480)
        t_post_end = time.perf_counter()
        postprocess_times.append((t_post_end - t_post_start) * 1000.0)

        # Step D: Visualization Rendering
        t_draw_start = time.perf_counter()
        _ = draw_tactical_annotations(sample_frame, dets, fps=30.0, latency_ms=inf_latency)
        t_draw_end = time.perf_counter()
        render_times.append((t_draw_end - t_draw_start) * 1000.0)

        total_t_ms = (time.perf_counter() - t0) * 1000.0
        total_pipeline_times.append(total_t_ms)

        if (i + 1) % 10 == 0 or (i + 1) == iterations:
            print(f"  Iteration {i + 1:3d}/{iterations}: Inference = {inf_latency:.1f}ms | Total Pipeline = {total_t_ms:.1f}ms")

    mem_after_mb = process.memory_info().rss / (1024 * 1024)
    cpu_after = psutil.cpu_percent(interval=None)

    # Statistical Breakdown
    inf_arr = np.array(inference_times)
    total_arr = np.array(total_pipeline_times)

    mean_inf = float(np.mean(inf_arr))
    p50_inf = float(np.percentile(inf_arr, 50))
    p95_inf = float(np.percentile(inf_arr, 95))
    p99_inf = float(np.percentile(inf_arr, 99))
    min_inf = float(np.min(inf_arr))
    max_inf = float(np.max(inf_arr))
    std_inf = float(np.std(inf_arr))

    mean_total = float(np.mean(total_arr))
    p95_total = float(np.percentile(total_arr, 95))
    effective_fps = 1000.0 / mean_total if mean_total > 0 else 0.0

    print("\n[3/3] BENCHMARK RESULTS SUMMARY:")
    print("-" * 75)
    print(f"  Model Architecture      : {model_manager.architecture} ({model_manager.model_name})")
    print(f"  Execution Device        : {model_manager.active_device.upper()}")
    print(f"  Sample Passes           : {iterations}")
    print(f"  Input Frame Resolution  : 640 x 480 (RGB)")
    print("-" * 75)
    print(f"  Forward Inference Latency:")
    print(f"    * Mean Latency        : {mean_inf:.2f} ms")
    print(f"    * Median (P50)        : {p50_inf:.2f} ms")
    print(f"    * 95th Percentile(P95): {p95_inf:.2f} ms")
    print(f"    * 99th Percentile(P99): {p99_inf:.2f} ms")
    print(f"    * Min / Max           : {min_inf:.2f} ms / {max_inf:.2f} ms")
    print(f"    * Standard Deviation  : {std_inf:.2f} ms")
    print("-" * 75)
    print(f"  End-to-End Pipeline Latency (Inference + Tracking + Depth + HUD):")
    print(f"    * Mean E2E Latency    : {mean_total:.2f} ms")
    print(f"    * P95 E2E Latency     : {p95_total:.2f} ms")
    print(f"    * Max Frame Rate      : {effective_fps:.1f} FPS")
    print("-" * 75)
    print(f"  System Resource Consumption:")
    print(f"    * Process Memory RSS  : {mem_after_mb:.1f} MB (Delta: +{mem_after_mb - mem_before_mb:.1f} MB)")
    print(f"    * CPU Utilization     : {cpu_after:.1f}%")
    print("=" * 75)


if __name__ == "__main__":
    n_iters = int(sys.argv[1]) if len(sys.argv) > 1 else 50
    run_benchmark(iterations=n_iters)
