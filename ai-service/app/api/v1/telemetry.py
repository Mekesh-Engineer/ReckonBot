"""
Telemetry & Observability API Endpoints for ReckonBot AI Engine.
Provides WebSockets, SSE streams, and performance metrics JSON.
"""

import asyncio
import json
import time
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse, JSONResponse
from ...core.metrics import metrics_tracker
from ...communication.telemetry import telemetry_broadcaster
from ...pipeline.stream_worker import stream_worker
from ...schemas.telemetry import AITelemetryPayload

router = APIRouter(tags=["Telemetry & Metrics"])


def _to_frontend_det(d) -> dict:
    """Maps DetectionObject fields to the frontend Detection interface."""
    ts = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    if hasattr(d, "model_dump"):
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


@router.get("/api/ai/metrics")
@router.get("/metrics")
async def get_metrics_snapshot():
    """Returns detailed performance, FPS, latency distributions, and detection counts."""
    summary = metrics_tracker.get_summary()
    return JSONResponse(
        content={
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "fps": summary["fps"],
            "inferenceLatencyMs": summary["inference_latency_ms"]["latest"],
            "meanInferenceLatencyMs": summary["inference_latency_ms"]["mean"],
            "p50LatencyMs": summary["inference_latency_ms"]["p50"],
            "p95LatencyMs": summary["inference_latency_ms"]["p95"],
            "p99LatencyMs": summary["inference_latency_ms"]["p99"],
            "activeDetectionsCount": len(stream_worker.latest_detections),
            "detections": [_to_frontend_det(d) for d in stream_worker.latest_detections],
            "stats": summary,
        }
    )


async def sse_telemetry_generator():
    """Asynchronous generator emitting Server-Sent Events (SSE) telemetry data."""
    while True:
        dists = [d.distance_m for d in stream_worker.latest_detections if d.distance_m is not None]
        nearest_m = min(dists) if dists else None

        payload = {
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "frameId": stream_worker.latest_frame_id,
            "fps": metrics_tracker.current_fps,
            "latencyMs": metrics_tracker.get_summary()["inference_latency_ms"]["latest"],
            "detectionsCount": len(stream_worker.latest_detections),
            "detections": [_to_frontend_det(d) for d in stream_worker.latest_detections],
            "hazardState": stream_worker.latest_hazard_state,
            "nearestObstacleM": nearest_m,
        }
        yield f"data: {json.dumps(payload)}\n\n"
        await asyncio.sleep(0.10)  # 10Hz SSE rate


@router.get("/api/v1/perception/telemetry")
async def sse_telemetry_stream():
    """Streams live perception telemetry as Server-Sent Events."""
    return StreamingResponse(
        sse_telemetry_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "Access-Control-Allow-Origin": "*",
        },
    )


@router.websocket("/ws/detections")
async def websocket_detections(websocket: WebSocket):
    """
    Subscribes to 10Hz structured detection broadcast packets over WebSockets.
    """
    await telemetry_broadcaster.connect(websocket)
    try:
        while True:
            # Keep-alive loop
            _ = await websocket.receive_text()
    except (WebSocketDisconnect, Exception):
        telemetry_broadcaster.disconnect(websocket)
