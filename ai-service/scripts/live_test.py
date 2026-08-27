"""
Live Webcam Testing & Verification Tool for ReckonBot AI Engine.
Runs real-time YOLOv8 object detection, monocular depth estimation,
temporal tracking, and safety hazard evaluation using your laptop's webcam.

Usage:
    uv run python scripts/live_test.py
    uv run python scripts/live_test.py --cam 0 --conf 0.45 --device auto
"""

import sys
import os
import time
import argparse
import cv2
import numpy as np

# Ensure UTF-8 console output on Windows
if sys.stdout.encoding != "utf-8":
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

# Ensure ai-service root is in Python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.config import settings
from app.model.manager import model_manager
from app.model.inference import inference_engine
from app.model.registry import CLASS_REGISTRY, get_class_metadata
from app.vision.distance import distance_estimator
from app.vision.tracking import object_tracker
from app.vision.postprocessing import postprocess_detections
from app.vision.visualization import draw_tactical_annotations
from app.safety.evaluator import safety_evaluator


def run_live_webcam_test(
    camera_index: int = 0,
    confidence_thresh: float = 0.45,
    enable_tracking: bool = True,
    device: str = "auto",
):
    print("=" * 75)
    print("[*] RECKONBOT AI ENGINE - LIVE WEBCAM PERCEPTION TEST")
    print("=" * 75)

    # 1. Initialize and load model
    print(f"\n[1/3] Loading model: {settings.MODEL_PATH}...")
    if device != "auto":
        settings.MODEL_DEVICE = device
    settings.CONFIDENCE_THRESHOLD = confidence_thresh
    settings.ENABLE_TRACKING = enable_tracking

    success = model_manager.initialize()
    if not success or not model_manager.is_loaded:
        print(f"[X] ERROR: Failed to load model weights: {model_manager.load_error}")
        sys.exit(1)

    print(f"  [OK] Model '{model_manager.model_name}' loaded successfully on device '{model_manager.active_device}'.")
    print(f"  [OK] Verified Classes ({len(model_manager.classes)}): {model_manager.classes}")

    # 2. Open Laptop Webcam
    print(f"\n[2/3] Connecting to webcam device (Camera Index: {camera_index})...")
    
    # Try DirectShow on Windows for fastest camera startup
    cap = None
    if os.name == 'nt':
        cap = cv2.VideoCapture(camera_index, cv2.CAP_DSHOW)
        if not cap.isOpened():
            cap.release()
            cap = cv2.VideoCapture(camera_index)
    else:
        cap = cv2.VideoCapture(camera_index)

    if not cap.isOpened():
        print(f"\n[X] ERROR: Could not open webcam at index {camera_index}.")
        print("  Tips:")
        print("  - Make sure your webcam is not being used by another application (Zoom, Teams, Browser, Camera App).")
        print("  - Try a different camera index: `uv run python scripts/live_test.py --cam 1`")
        sys.exit(1)

    # Configure optimal camera properties
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
    cap.set(cv2.CAP_PROP_FPS, 30)

    actual_w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    actual_h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    print(f"  [OK] Webcam stream opened: {actual_w}x{actual_h} resolution.")

    # 3. Interactive Loop & Tactical HUD Display
    print("\n[3/3] Live Inference Started! Showing interactive window...")
    print("-" * 75)
    print("  [KEYBOARD CONTROLS]")
    print("    * 'q' or 'ESC' : Exit Live Test")
    print("    * 's'         : Save Snapshot Screenshot to disk")
    print("    * 't'         : Toggle Object Tracking ON/OFF")
    print("    * 'd'         : Toggle Distance Estimation ON/OFF")
    print("    * '+' / '-'   : Increase / Decrease Confidence Threshold")
    print("-" * 75)

    window_name = "ReckonBot V2X - Live AI Perception Test (Press 'q' to exit)"
    cv2.namedWindow(window_name, cv2.WINDOW_NORMAL)
    cv2.resizeWindow(window_name, 960, 720)

    fps_timer = time.time()
    fps_counter = 0
    current_fps = 0.0
    frame_idx = 0

    try:
        while True:
            ret, frame = cap.read()
            if not ret or frame is None:
                print("\n[WARN] Failed to read frame from webcam. Retrying...")
                time.sleep(0.05)
                continue

            frame_idx += 1
            h, w = frame.shape[:2]

            # 1. Forward Model Inference
            raw_dets, inference_ms = inference_engine.predict(frame)

            # 2. Tracking
            if settings.ENABLE_TRACKING:
                tracked_dets = object_tracker.update(raw_dets)
            else:
                tracked_dets = [(d, None) for d in raw_dets]

            # 3. Postprocessing (Depth, Severity, Classes)
            detections = postprocess_detections(tracked_dets, frame_width=w, frame_height=h)

            # 4. Multi-Sensor Safety Evaluation
            hazard_state, should_estop, trigger_det = safety_evaluator.evaluate(detections)

            # FPS calculation
            fps_counter += 1
            now = time.time()
            if now - fps_timer >= 1.0:
                current_fps = fps_counter / (now - fps_timer)
                fps_counter = 0
                fps_timer = now

            # 5. Draw Tactical Visual Annotations
            annotated = draw_tactical_annotations(
                frame=frame,
                detections=detections,
                fps=current_fps,
                latency_ms=inference_ms,
                model_name=model_manager.model_name,
                hazard_state=hazard_state,
            )

            # Draw Real-Time Overlay Info Bar at Bottom
            overlay_info = f"CONF: {settings.CONFIDENCE_THRESHOLD:.2f} | TRACKING: {'ON' if settings.ENABLE_TRACKING else 'OFF'} | DETECTIONS: {len(detections)}"
            cv2.putText(annotated, overlay_info, (12, h - 30), cv2.FONT_HERSHEY_SIMPLEX, 0.42, (200, 200, 200), 1, cv2.LINE_AA)

            # Flash Screen Border on Critical Emergency Stop Trigger
            if should_estop and trigger_det:
                cv2.rectangle(annotated, (0, 0), (w - 1, h - 1), (0, 0, 255), 6)
                alert_text = f"! CRITICAL AUTO-BRAKE ! {trigger_det.class_name.upper()} AT {trigger_det.distance_m}m"
                cv2.putText(annotated, alert_text, (w // 2 - 240, h // 2), cv2.FONT_HERSHEY_SIMPLEX, 0.75, (0, 0, 255), 2, cv2.LINE_AA)

            # Display Frame
            cv2.imshow(window_name, annotated)

            # Print detection summary every 30 frames to terminal
            if frame_idx % 30 == 0:
                det_summary = ", ".join([f"{d.class_name} ({int(d.confidence*100)}%, {d.distance_m or '?'}m)" for d in detections]) if detections else "None"
                print(f"[Frame {frame_idx:5d}] FPS: {current_fps:4.1f} | Latency: {inference_ms:5.1f}ms | Hazard: {hazard_state:8s} | Detections: {det_summary}")

            # Keyboard Input Handling
            key = cv2.waitKey(1) & 0xFF
            if key == ord('q') or key == 27:  # 'q' or ESC
                print("\n[INFO] Exit key pressed. Shutting down live test...")
                break
            elif key == ord('s'):
                snap_filename = f"snapshot_reckonbot_{int(time.time())}.jpg"
                cv2.imwrite(snap_filename, annotated)
                print(f"\n[✓] Snapshot saved to: {snap_filename}")
            elif key == ord('t'):
                settings.ENABLE_TRACKING = not settings.ENABLE_TRACKING
                print(f"\n[INFO] Tracking toggled: {'ENABLED' if settings.ENABLE_TRACKING else 'DISABLED'}")
            elif key == ord('d'):
                settings.ENABLE_DISTANCE_ESTIMATION = not settings.ENABLE_DISTANCE_ESTIMATION
                print(f"\n[INFO] Distance estimation toggled: {'ENABLED' if settings.ENABLE_DISTANCE_ESTIMATION else 'DISABLED'}")
            elif key == ord('+') or key == ord('='):
                settings.CONFIDENCE_THRESHOLD = min(0.95, round(settings.CONFIDENCE_THRESHOLD + 0.05, 2))
                print(f"\n[INFO] Confidence threshold increased to: {settings.CONFIDENCE_THRESHOLD:.2f}")
            elif key == ord('-') or key == ord('_'):
                settings.CONFIDENCE_THRESHOLD = max(0.10, round(settings.CONFIDENCE_THRESHOLD - 0.05, 2))
                print(f"\n[INFO] Confidence threshold decreased to: {settings.CONFIDENCE_THRESHOLD:.2f}")

    except KeyboardInterrupt:
        print("\n[INFO] Interrupted by user.")
    finally:
        cap.release()
        cv2.destroyAllWindows()
        print("\n[✓] Webcam released and windows closed cleanly.")
        print("=" * 75)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="ReckonBot AI Live Webcam Tester")
    parser.add_argument("--cam", type=int, default=0, help="Camera device index (default: 0)")
    parser.add_argument("--conf", type=float, default=0.45, help="Confidence threshold (default: 0.45)")
    parser.add_argument("--no-track", action="store_true", help="Disable multi-object tracking")
    parser.add_argument("--device", default="auto", choices=["auto", "cuda", "cpu"], help="Inference device")
    args = parser.parse_args()

    run_live_webcam_test(
        camera_index=args.cam,
        confidence_thresh=args.conf,
        enable_tracking=not args.no_track,
        device=args.device,
    )
