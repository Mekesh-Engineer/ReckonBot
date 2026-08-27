"""
Inference API Endpoints for ReckonBot AI Engine.
Provides single-image inference, detection queries, and simulation testing.
"""

import time
import cv2
import numpy as np
from typing import Optional
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from fastapi.responses import JSONResponse
from ...core.config import settings
from ...model.inference import inference_engine
from ...vision.tracking import object_tracker
from ...vision.postprocessing import postprocess_detections
from ...vision.distance import distance_estimator
from ...safety.evaluator import safety_evaluator
from ...safety.emergency_stop import emergency_stop_dispatcher
from ...schemas.detection import DetectionResponse, DetectionObject, BoundingBox

router = APIRouter(tags=["Inference & Detection"])


@router.post("/api/v1/ai/infer", response_model=DetectionResponse)
async def infer_image(
    file: UploadFile = File(...),
    run_tracking: bool = Form(False),
):
    """
    Executes deep learning inference on an uploaded image file (JPEG/PNG).
    Returns structured bounding boxes, class labels, and metric distance estimations.
    """
    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    if img is None:
        raise HTTPException(status_code=400, detail="Invalid image file format")

    h, w = img.shape[:2]

    # Run inference
    raw_dets, latency_ms = inference_engine.predict(img)

    # Tracking
    if run_tracking:
        tracked_dets = object_tracker.update(raw_dets)
    else:
        tracked_dets = [(d, None) for d in raw_dets]

    # Postprocessing
    detections = postprocess_detections(tracked_dets, frame_width=w, frame_height=h)

    # Safety evaluation
    hazard_state, should_estop, trigger_det = safety_evaluator.evaluate(detections)

    if should_estop and trigger_det:
        await emergency_stop_dispatcher.dispatch(trigger_det)

    return DetectionResponse(
        schema_version="1.0",
        timestamp=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        frame_id=0,
        source="upload",
        image_width=w,
        image_height=h,
        inference_latency_ms=round(latency_ms, 2),
        detections=detections,
        detections_count=len(detections),
        hazard_detected=(hazard_state in ("WARNING", "CRITICAL")),
        emergency_stop_requested=should_estop,
    )


@router.post("/api/ai/simulate-frame")
async def simulate_frame(
    label: str = "damaged_box",
    bbox_height: float = 240.0,
    confidence: float = 0.94,
    x1: float = 120.0,
    y1: float = 80.0,
    x2: float = 320.0,
    y2: float = 320.0,
):
    """
    Simulation endpoint for CI/CD, unit testing, and UI validation without physical hardware.
    """
    start_t = time.perf_counter()

    # Calculate distance using geometric optics
    distance_m = distance_estimator.estimate_distance(label, bbox_height)

    is_critical = False
    is_warning = False

    if distance_m is not None:
        if distance_m <= settings.EMERGENCY_STOP_DISTANCE_M:
            is_critical = True
        elif distance_m <= settings.WARNING_DISTANCE_M:
            is_warning = True
    elif label == "damaged_box":
        is_critical = True

    sim_det = DetectionObject(
        id=f"det-sim-{int(time.time() * 1000)}",
        class_id=5 if label == "damaged_box" else (4 if label == "box" else 1),
        class_name=label,
        confidence=confidence,
        bbox=BoundingBox(x1=x1, y1=y1, x2=x2, y2=y2),
        track_id=1,
        distance_m=distance_m,
        severity="critical" if is_critical else ("warning" if is_warning else "nominal"),
        semantic_type="defect_anomaly" if label == "damaged_box" else "cargo",
    )

    if is_critical:
        await emergency_stop_dispatcher.dispatch(sim_det)

    latency_ms = (time.perf_counter() - start_t) * 1000.0

    return {
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "fps": 28.5,
        "inferenceLatencyMs": round(latency_ms, 2),
        "emergencyBrakeTriggered": is_critical,
        "hazardState": "CRITICAL" if is_critical else ("WARNING" if is_warning else "NOMINAL"),
        "detections": [sim_det.model_dump()],
    }
