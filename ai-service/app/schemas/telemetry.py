"""
Real-time AI Telemetry Schema for ReckonBot.
"""

from typing import Dict, List, Optional, Any
from pydantic import BaseModel, Field
from .detection import DetectionObject


class PerformanceMetrics(BaseModel):
    fps: float = Field(0.0, description="Current sliding frame rate (FPS)")
    inference_latency_ms: float = Field(0.0, description="Model forward pass latency in ms")
    preprocessing_latency_ms: float = Field(0.0, description="Image preprocessing latency in ms")
    postprocessing_latency_ms: float = Field(0.0, description="NMS and bbox extraction latency in ms")
    total_pipeline_latency_ms: float = Field(0.0, description="End-to-end frame processing duration in ms")
    p50_latency_ms: float = Field(0.0, description="Median latency over rolling window")
    p95_latency_ms: float = Field(0.0, description="95th percentile latency")
    p99_latency_ms: float = Field(0.0, description="99th percentile latency")


class AITelemetryPayload(BaseModel):
    timestamp: str = Field(..., description="ISO 8601 UTC timestamp")
    frame_id: int = Field(0, description="Sequence frame index")
    fps: float = Field(0.0, description="Current frame rate")
    latency_ms: float = Field(0.0, description="Current inference latency")
    total_detections: int = Field(0, description="Number of detected objects in frame")
    class_counts: Dict[str, int] = Field(default_factory=dict, description="Histogram of detected classes")
    hazard_state: str = Field("NOMINAL", description="Safety state: NOMINAL, WARNING, CRITICAL_HAZARD")
    emergency_stop_active: bool = Field(False, description="Whether emergency stop is currently asserted")
    detections: List[DetectionObject] = Field(default_factory=list, description="List of active detections")
    nearest_obstacle_m: Optional[float] = Field(None, description="Distance to closest detected object")
    ai_status: str = Field("HEALTHY", description="AI service operational health")
    camera_connected: bool = Field(False, description="ESP32-CAM stream connection status")
    model_name: str = Field("ReckonBot-V2.pt", description="Active model file name")
    latest_decision: Optional[Dict[str, Any]] = Field(None, description="Latest autonomous navigation directive")
    spatial_sectors: Optional[Dict[str, Any]] = Field(None, description="3-sector spatial clearance summary")
