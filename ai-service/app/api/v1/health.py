"""
Health and Status API Endpoints for ReckonBot AI Engine.
"""

import time
from fastapi import APIRouter
from ...core.config import settings
from ...core.metrics import metrics_tracker
from ...model.manager import model_manager
from ...vision.camera import camera_stream
from ...safety.state_machine import safety_fsm
from ...schemas.health import ServiceHealthResponse

router = APIRouter(tags=["Health & Status"])


@router.get("/healthz", response_model=ServiceHealthResponse)
@router.get("/api/v1/ai/status", response_model=ServiceHealthResponse)
@router.get("/api/ai/health", response_model=ServiceHealthResponse)
async def get_health_status():
    """Returns the comprehensive real-time operational status of the AI Engine."""
    metrics = metrics_tracker.get_summary()

    camera_stat = "DISCONNECTED"
    if camera_stream.is_connected:
        camera_stat = "SIMULATED" if camera_stream.is_simulated else "CONNECTED"

    return ServiceHealthResponse(
        status="healthy" if model_manager.is_loaded else "degraded",
        service=settings.SERVICE_NAME,
        version=settings.SERVICE_VERSION,
        uptime_seconds=metrics["uptime_seconds"],
        model_loaded=model_manager.is_loaded,
        model_metadata=model_manager.get_metadata() if model_manager.is_loaded else None,
        camera_status=camera_stat,
        camera_fps=metrics["fps"],
        inference_fps=metrics["fps"],
        inference_latency_ms=metrics["inference_latency_ms"]["latest"],
        safety_state=safety_fsm.current_state.value,
        emergency_brake_threshold_m=settings.EMERGENCY_STOP_DISTANCE_M,
        error_count=metrics["error_count"],
    )
