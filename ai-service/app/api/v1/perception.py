"""
Perception API Router for ReckonBot AI Microservice.

Provides REST endpoints, lifecycle controls (Detect, Pause, Resume, Stop),
MJPEG annotated streams, and real-time WebSockets.
"""

import asyncio
import time
import base64
from typing import Optional
from fastapi import APIRouter, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel
import cv2
import numpy as np

from ...core.config import settings
from ...core.metrics import metrics_tracker
from ...pipeline.stream_worker import stream_worker
from ...models.detector import detector
from ...model.manager import model_manager

router = APIRouter(prefix="/api/ai", tags=["Perception"])


class DetectPayload(BaseModel):
    image: Optional[str] = None


def _to_frontend_det(d) -> dict:
    """
    Converts DetectionObject (Pydantic) or plain dict from detector.detect()
    to the frontend Detection interface:
      { id, label, confidence, bbox, estimatedDistanceM, severity, timestamp }
    """
    ts = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    if hasattr(d, "model_dump"):
        # Pydantic DetectionObject: fields are class_name and distance_m
        raw = d.model_dump()
        return {
            "id": raw.get("id", f"det-{int(time.time()*1000)}"),
            "label": raw.get("class_name") or raw.get("label", "unknown"),
            "confidence": float(raw.get("confidence", 0.0)),
            "bbox": raw.get("bbox", {"x1": 0, "y1": 0, "x2": 0, "y2": 0}),
            "estimatedDistanceM": float(raw["distance_m"]) if raw.get("distance_m") is not None else 1.0,
            "severity": raw.get("severity", "nominal"),
            "timestamp": ts,
        }
    if isinstance(d, dict):
        # Plain dict from detector.detect() — already has label + estimatedDistanceM
        return {
            "id": d.get("id", f"det-{int(time.time()*1000)}"),
            "label": d.get("label") or d.get("class_name", "unknown"),
            "confidence": float(d.get("confidence", 0.0)),
            "bbox": d.get("bbox", {"x1": 0, "y1": 0, "x2": 0, "y2": 0}),
            "estimatedDistanceM": float(d["estimatedDistanceM"]) if d.get("estimatedDistanceM") is not None else float(d.get("distance_m", 1.0)),
            "severity": d.get("severity", "nominal"),
            "timestamp": ts,
        }
    return d


@router.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": settings.SERVICE_NAME,
        "model": model_manager.model_name,
        "isModelLoaded": detector.is_loaded,
        "detectionState": stream_worker.detection_state,
        "isDetecting": stream_worker.is_detecting,
        "fps": metrics_tracker.current_fps,
        "inferenceLatencyMs": metrics_tracker.average_latency_ms,
        "emergencyBrakeDistanceM": settings.EMERGENCY_STOP_DISTANCE_M,
    }


@router.get("/metrics")
async def get_metrics():
    return {
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "detectionState": stream_worker.detection_state,
        "isDetecting": stream_worker.is_detecting,
        "fps": metrics_tracker.current_fps,
        "inferenceLatencyMs": metrics_tracker.average_latency_ms,
        "latencyMs": metrics_tracker.average_latency_ms,
        "activeDetectionsCount": len(stream_worker.latest_detections),
        "framesProcessed": stream_worker.frames_processed,
        "detections": [_to_frontend_det(d) for d in stream_worker.latest_detections],
    }


# ── Authoritative AI Detection Lifecycle Endpoints ──

@router.post("/detection/start")
async def start_detection():
    """Starts AI inference from IDLE or STOPPED state."""
    status = stream_worker.start_detection()
    return {"status": "ok", "detection": status}


@router.post("/detection/pause")
async def pause_detection():
    """Pauses AI inference, invalidates autonomous lease, and halts vehicle."""
    status = stream_worker.pause_detection()
    return {"status": "ok", "detection": status}


@router.post("/detection/resume")
async def resume_detection():
    """Resumes AI inference from PAUSED state with fresh frames."""
    status = stream_worker.resume_detection()
    return {"status": "ok", "detection": status}


@router.post("/detection/stop")
async def stop_detection():
    """Stops AI inference and halts vehicle."""
    status = stream_worker.stop_detection()
    return {"status": "ok", "detection": status}


@router.get("/detection/status")
async def get_detection_status():
    """Returns authoritative detection lifecycle state and metrics."""
    return stream_worker.get_detection_status()


@router.post("/detect")
async def detect_image(req: Request):
    """Runs YOLOv8 object detection on an uploaded image file or base64 image."""
    content_type = req.headers.get("content-type", "")
    img = None

    try:
        if "application/json" in content_type:
            body = await req.json()
            b64_str = body.get("image", "")
            if b64_str:
                if "," in b64_str:
                    b64_str = b64_str.split(",", 1)[1]
                raw_bytes = base64.b64decode(b64_str)
                nparr = np.frombuffer(raw_bytes, np.uint8)
                img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        elif "multipart/form-data" in content_type:
            form = await req.form()
            file = form.get("file")
            if file and hasattr(file, "read"):
                contents = await file.read()
                nparr = np.frombuffer(contents, np.uint8)
                img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        else:
            body = await req.json()
            b64_str = body.get("image", "") if isinstance(body, dict) else ""
            if b64_str:
                if "," in b64_str:
                    b64_str = b64_str.split(",", 1)[1]
                raw_bytes = base64.b64decode(b64_str)
                nparr = np.frombuffer(raw_bytes, np.uint8)
                img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    except Exception as e:
        return JSONResponse(status_code=400, content={"error": f"Failed to parse image: {e}"})

    if img is None or img.size == 0:
        return JSONResponse(status_code=400, content={"error": "Invalid or missing image"})

    detections = detector.detect(img)
    frontend_dets = [_to_frontend_det(d) for d in detections]
    return {
        "detectionsCount": len(frontend_dets),
        "detections": frontend_dets,
    }


async def generate_mjpeg_stream():
    """Generates a continuous multipart MJPEG stream from the annotated frame buffer."""
    while True:
        frame_bytes = stream_worker.latest_annotated_bytes
        if frame_bytes is not None:
            yield (
                b"--frame\r\n"
                b"Content-Type: image/jpeg\r\n\r\n" + frame_bytes + b"\r\n"
            )
        await asyncio.sleep(0.033)  # ~30 FPS


@router.get("/annotated-stream")
async def get_annotated_stream():
    """Returns the live MJPEG camera feed with real-time YOLO bounding boxes and distance tags."""
    return StreamingResponse(
        generate_mjpeg_stream(),
        media_type="multipart/x-mixed-replace; boundary=frame",
    )


@router.websocket("/ws/detections")
async def websocket_detections(websocket: WebSocket):
    """Broadcasts structured detection JSON packets at 20Hz to Next.js clients."""
    await websocket.accept()
    try:
        while True:
            payload = {
                "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                "detectionState": stream_worker.detection_state,
                "isDetecting": stream_worker.is_detecting,
                "fps": metrics_tracker.current_fps,
                "latencyMs": metrics_tracker.average_latency_ms,
                "detections": [_to_frontend_det(d) for d in stream_worker.latest_detections],
            }
            await websocket.send_json(payload)
            await asyncio.sleep(0.05)  # 20Hz update rate
    except (WebSocketDisconnect, Exception):
        pass
