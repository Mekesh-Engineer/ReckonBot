"""
Simulation CLI Tool for ReckonBot AI Engine.
Generates synthetic frames with configurable obstacle distances and defect anomalies,
executes inference, and displays resulting structured telemetry and safety decisions.
"""

import sys
import os
import argparse
import json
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
from app.vision.distance import distance_estimator
from app.safety.evaluator import safety_evaluator


def main():
    parser = argparse.ArgumentParser(description="ReckonBot AI Simulation Tool")
    parser.add_argument("--class-name", default="damaged_box", choices=["female", "male", "table", "door", "box", "damaged_box"], help="Target object class")
    parser.add_argument("--distance-m", type=float, default=0.45, help="Simulated target distance in meters")
    parser.add_argument("--confidence", type=float, default=0.92, help="Detection confidence score")
    args = parser.parse_args()

    print("=" * 70)
    print("[*] RECKONBOT AI ENGINE - SIMULATION & HAZARD EVALUATOR")
    print("=" * 70)

    model_manager.initialize()

    # Calculate expected bounding box pixel height from distance: h = (f * H) / d
    focal_px = 500.0
    real_h = 0.50 if "box" in args.class_name else (1.70 if "male" in args.class_name or "female" in args.class_name else 0.75)
    calc_bbox_h = (focal_px * real_h) / max(0.1, args.distance_m)

    print(f"\n[Simulation Inputs]")
    print(f"  * Target Class: {args.class_name}")
    print(f"  * Simulated Distance: {args.distance_m:.2f} m")
    print(f"  * Real Height Prior: {real_h:.2f} m")
    print(f"  * Calculated BBox Height: {calc_bbox_h:.1f} px")

    # Generate synthetic image
    frame = np.zeros((480, 640, 3), dtype=np.uint8)
    cx, cy = 320, 240
    half_h = calc_bbox_h / 2.0
    half_w = half_h * 0.75
    x1, y1 = max(0, cx - half_w), max(0, cy - half_h)
    x2, y2 = min(640, cx + half_w), min(480, cy + half_h)

    # Perform prediction / fallback simulation
    raw_dets, latency_ms = inference_engine.predict(frame)
    tracked = object_tracker.update(raw_dets)
    detections = postprocess_detections(tracked, frame_width=640, frame_height=480)

    # Force simulated detection attributes for verification
    if not detections:
        from app.schemas.detection import DetectionObject, BoundingBox
        sim_det = DetectionObject(
            id="sim-det-01",
            class_id=5 if args.class_name == "damaged_box" else 4,
            class_name=args.class_name,
            confidence=args.confidence,
            bbox=BoundingBox(x1=x1, y1=y1, x2=x2, y2=y2),
            track_id=1,
            distance_m=args.distance_m,
            severity="critical" if args.distance_m <= 0.50 or args.class_name == "damaged_box" else "warning",
            semantic_type="defect_anomaly" if args.class_name == "damaged_box" else "cargo",
        )
        detections = [sim_det]

    # Evaluate safety
    hazard_state, should_estop, trigger_det = safety_evaluator.evaluate(detections)

    print(f"\n[AI Perception Results]")
    print(f"  * Inference Latency: {latency_ms:.2f} ms")
    print(f"  * Detected Objects: {len(detections)}")
    for d in detections:
        print(f"    - [{d.class_name.upper()}] Conf: {d.confidence:.2f}, Dist: {d.distance_m}m, Severity: {d.severity}")

    print(f"\n[Safety Evaluation Outcome]")
    print(f"  * Hazard State: {hazard_state}")
    print(f"  * Emergency Stop Triggered: {'[!] YES - CRITICAL AUTO-BRAKE' if should_estop else '[OK] NO'}")
    if trigger_det:
        print(f"  * Trigger Reason: {trigger_det.class_name} at {trigger_det.distance_m}m")

    print("\n" + "=" * 70)


if __name__ == "__main__":
    main()
