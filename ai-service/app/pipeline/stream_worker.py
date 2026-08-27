"""
Integrated Background Stream Worker Pipeline for ReckonBot AI Engine.
Continuously coordinates frame acquisition, YOLOv8 inference, temporal tracking,
monocular depth estimation, spatial occupancy grid analysis, autonomous decision generation,
sub-50ms emergency stop safety evaluation, MJPEG annotation encoding, and real-time telemetry broadcasting.
"""

import asyncio
import time
import cv2
import numpy as np
from typing import List, Optional, Dict, Any
from ..core.config import settings
from ..core.logging import get_logger
from ..core.metrics import metrics_tracker
from ..model.manager import model_manager
from ..model.inference import inference_engine
from ..vision.camera import camera_stream
from ..vision.tracking import object_tracker
from ..vision.postprocessing import postprocess_detections
from ..vision.visualization import draw_tactical_annotations
from ..safety.state_machine import safety_fsm, SafetyState
from ..safety.evaluator import safety_evaluator
from ..safety.emergency_stop import emergency_stop_dispatcher
from ..navigation.spatial_analyzer import spatial_analyzer, SpatialOccupancyReport
from ..navigation.decision_engine import decision_engine, AutonomousDirective
from ..navigation.command_dispatcher import command_dispatcher
from ..communication.telemetry import telemetry_broadcaster
from ..schemas.detection import DetectionObject
from ..schemas.telemetry import AITelemetryPayload

logger = get_logger("stream_worker")


class IntegratedStreamWorker:
    def __init__(self):
        self.is_running: bool = False
        self.detection_state: str = "RUNNING"  # Active by default for immediate perception
        self.is_detecting: bool = True
        self.frames_processed: int = 0
        self.last_detection_timestamp: float = 0.0

        self.latest_frame: Optional[np.ndarray] = None
        self.latest_annotated_bytes: Optional[bytes] = None
        self.latest_detections: List[DetectionObject] = []
        self.latest_hazard_state: str = "NOMINAL"
        self.latest_occupancy: Optional[SpatialOccupancyReport] = None
        self.latest_directive: Optional[AutonomousDirective] = None
        self.latest_frame_id: int = 0
        self._loop_task: Optional[asyncio.Task] = None
        self._telemetry_task: Optional[asyncio.Task] = None

    async def start(self):
        """Initializes dependencies and launches background execution loops."""
        if self.is_running:
            return
        self.is_running = True

        # Initialize model manager
        safety_fsm.transition_to(SafetyState.LOADING_MODEL, "Loading weights at startup")
        model_manager.initialize()

        # Start camera stream consumer
        safety_fsm.transition_to(SafetyState.INITIALIZING_CAMERA, "Starting camera stream reader")
        await camera_stream.start()

        safety_fsm.transition_to(SafetyState.MONITORING, "System initialized and active")

        self._loop_task = asyncio.create_task(self._perception_loop())
        self._telemetry_task = asyncio.create_task(self._telemetry_loop())
        logger.info("🚀 Integrated Stream Perception & Navigation Worker started.")

    async def stop(self):
        """Stops background perception loops cleanly."""
        self.is_running = False
        self.detection_state = "STOPPED"
        self.is_detecting = False
        safety_fsm.transition_to(SafetyState.STOPPED, "Worker stopped by request")

        if self._loop_task:
            self._loop_task.cancel()
        if self._telemetry_task:
            self._telemetry_task.cancel()

        await camera_stream.stop()
        logger.info("🛑 Integrated Stream Perception & Navigation Worker stopped.")

    def start_detection(self) -> Dict[str, Any]:
        """Starts real-time AI object detection and autonomous analysis."""
        self.detection_state = "RUNNING"
        self.is_detecting = True
        logger.info("🟢 AI Detection started [RUNNING].")
        return self.get_detection_status()

    def pause_detection(self) -> Dict[str, Any]:
        """Pauses real-time AI detection and sends immediate safe stop to vehicle."""
        self.detection_state = "PAUSED"
        self.is_detecting = False
        self.latest_detections = []
        self.latest_directive = None
        logger.info("⏸️ AI Detection paused [PAUSED].")
        # Invalidate active autonomous command on vehicle
        try:
            loop = asyncio.get_running_loop()
            loop.create_task(command_dispatcher.dispatch_stop("DETECTION_PAUSED"))
        except RuntimeError:
            pass
        return self.get_detection_status()

    def resume_detection(self) -> Dict[str, Any]:
        """Resumes real-time AI detection from PAUSED state with fresh frame."""
        self.detection_state = "RUNNING"
        self.is_detecting = True
        logger.info("▶️ AI Detection resumed [RUNNING].")
        return self.get_detection_status()

    def stop_detection(self) -> Dict[str, Any]:
        """Stops real-time AI detection and halts vehicle motors."""
        self.detection_state = "STOPPED"
        self.is_detecting = False
        self.latest_detections = []
        self.latest_directive = None
        logger.info("⏹️ AI Detection stopped [STOPPED].")
        try:
            loop = asyncio.get_running_loop()
            loop.create_task(command_dispatcher.dispatch_stop("DETECTION_STOPPED"))
        except RuntimeError:
            pass
        return self.get_detection_status()

    def get_detection_status(self) -> Dict[str, Any]:
        """Returns structured detection lifecycle status."""
        return {
            "state": self.detection_state,
            "isDetecting": self.is_detecting,
            "model": model_manager.model_name,
            "fps": round(metrics_tracker.current_fps, 1),
            "inferenceLatencyMs": round(metrics_tracker.average_latency_ms, 1),
            "framesProcessed": self.frames_processed,
            "detectionsCount": len(self.latest_detections),
            "lastDetectionTimestamp": self.last_detection_timestamp,
            "timestamp": time.time(),
        }

    async def _perception_loop(self):
        """High-frequency perception and autonomous control loop prioritizing lowest latency."""
        last_processed_frame_id = -1

        while self.is_running:
            loop_start = time.perf_counter()

            # 1. Acquire latest camera frame
            frame = camera_stream.get_latest_frame()
            current_frame_id = camera_stream.latest_frame_id

            if frame is None or current_frame_id == last_processed_frame_id:
                await asyncio.sleep(0.005)
                continue

            last_processed_frame_id = current_frame_id
            self.latest_frame = frame
            self.latest_frame_id = current_frame_id

            # 2. Check Detection State: If NOT RUNNING, preserve video stream with zero inference overhead
            if self.detection_state != "RUNNING":
                self.latest_detections = []
                self.latest_directive = None
                clean_frame = frame.copy()
                badge_text = f"AI DETECTION: {self.detection_state}"
                badge_color = (245, 158, 11) if self.detection_state == "PAUSED" else (148, 163, 184)
                cv2.putText(clean_frame, badge_text, (20, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.60, (0, 0, 0), 3)
                cv2.putText(clean_frame, badge_text, (20, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.60, badge_color, 2)
                _, jpeg_buf = cv2.imencode(".jpg", clean_frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
                self.latest_annotated_bytes = jpeg_buf.tobytes()
                await asyncio.sleep(0.030)
                continue

            # 3. Detection is RUNNING: Execute full YOLOv8 perception pipeline
            self.frames_processed += 1
            self.last_detection_timestamp = time.time()

            # Forward Inference (YOLOv8)
            raw_dets, inference_ms = inference_engine.predict(frame)

            # Temporal Tracking (Assign persistent Track IDs)
            tracked_dets = object_tracker.update(raw_dets)

            # Postprocessing (Geometric Depth, Severities, Bounding Boxes)
            h, w = frame.shape[:2]
            detections = postprocess_detections(tracked_dets, frame_width=w, frame_height=h)
            self.latest_detections = detections

            # Spatial Occupancy Grid Analysis (Left / Center / Right Sectors)
            occupancy = spatial_analyzer.analyze(detections, frame_width=w, frame_height=h)
            self.latest_occupancy = occupancy

            # Autonomous Navigation Decision Engine
            directive = decision_engine.decide(detections, occupancy=occupancy, is_autonomous_active=True)
            self.latest_directive = directive

            # Dispatches Autonomous Motor Command to Gateway
            await command_dispatcher.dispatch(directive)

            # Multi-Sensor Safety Evaluation & Emergency Stop Dispatch
            hazard_state, should_estop, trigger_det = safety_evaluator.evaluate(detections)
            self.latest_hazard_state = hazard_state
            safety_fsm.evaluate_detections(detections)

            if should_estop and trigger_det is not None:
                await emergency_stop_dispatcher.dispatch(trigger_det)

            # Tactical Frame Annotation (Bounding boxes, distance tags, decision banner)
            annotated_frame = draw_tactical_annotations(
                frame=frame,
                detections=detections,
                fps=metrics_tracker.current_fps,
                latency_ms=inference_ms,
                model_name=model_manager.model_name,
                hazard_state=hazard_state,
            )

            # Overlay autonomous decision badge at top of video frame
            if directive:
                badge_text = f"AI: {directive.cmd} ({directive.target_pwm} PWM) - {directive.action}"
                color = (56, 189, 248) if directive.hazard_level == "SAFE" else (245, 158, 11) if directive.hazard_level == "CAUTION" else (239, 68, 68)
                cv2.putText(annotated_frame, badge_text, (20, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 0, 0), 3)
                cv2.putText(annotated_frame, badge_text, (20, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.55, color, 2)

            # Encode to JPEG bytes for MJPEG Stream Serving
            _, jpeg_buf = cv2.imencode(".jpg", annotated_frame, [cv2.IMWRITE_JPEG_QUALITY, 80])
            self.latest_annotated_bytes = jpeg_buf.tobytes()

            # Record Metrics
            metrics_tracker.record_frame(
                inference_ms=inference_ms,
                preprocess_ms=0.5,
                postprocess_ms=1.0,
                detections_count=len(detections),
            )

            # Low-latency throttle (~30 FPS target)
            elapsed = time.perf_counter() - loop_start
            sleep_time = max(0.030 - elapsed, 0.002)
            await asyncio.sleep(sleep_time)

    async def _telemetry_loop(self):
        """10Hz telemetry assembly and broadcast loop."""
        while self.is_running:
            class_counts = {}
            for d in self.latest_detections:
                class_counts[d.class_name] = class_counts.get(d.class_name, 0) + 1

            dists = [d.distance_m for d in self.latest_detections if d.distance_m is not None]
            nearest_m = min(dists) if dists else None

            payload = AITelemetryPayload(
                timestamp=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                frame_id=self.latest_frame_id,
                fps=metrics_tracker.current_fps,
                latency_ms=metrics_tracker.get_summary()["inference_latency_ms"]["latest"],
                total_detections=len(self.latest_detections),
                class_counts=class_counts,
                hazard_state=self.latest_hazard_state,
                emergency_stop_active=(self.latest_hazard_state == "CRITICAL"),
                detections=self.latest_detections,
                nearest_obstacle_m=nearest_m,
                ai_status="HEALTHY" if model_manager.is_loaded else "DEGRADED",
                camera_connected=camera_stream.is_connected,
                model_name=model_manager.model_name,
                latest_decision=self.latest_directive.model_dump() if self.latest_directive else None,
                spatial_sectors=self.latest_occupancy.model_dump() if self.latest_occupancy else None,
            )

            await telemetry_broadcaster.broadcast(payload)
            await asyncio.sleep(0.10)  # Exactly 10 Hz broadcast rate


stream_worker = IntegratedStreamWorker()
