"""
Health & Diagnostic Schemas for ReckonBot AI Engine.
"""

from typing import Dict, List, Optional, Any
from pydantic import BaseModel, Field


class ModelMetadata(BaseModel):
    model_name: str = Field(..., description="Model filename or identifier")
    model_path: str = Field(..., description="Path to model file")
    framework: str = Field("ultralytics", description="Inference framework (ultralytics, onnx, tensorrt)")
    architecture: str = Field("YOLOv8s", description="Neural network architecture family")
    classes_count: int = Field(6, description="Total number of supported classes")
    classes: List[str] = Field(default_factory=list, description="List of class names in order of class ID")
    class_mapping: Dict[int, str] = Field(default_factory=dict, description="Class ID to name mapping")
    input_resolution: List[int] = Field(default_factory=lambda: [640, 640], description="Expected input dimensions [W, H]")
    device: str = Field("cpu", description="Active computation device (cpu, cuda, cuda:0)")
    parameters_count: Optional[int] = Field(None, description="Total trainable parameter count")
    is_warmed_up: bool = Field(False, description="Whether the model has completed warmup passes")


class ServiceHealthResponse(BaseModel):
    status: str = Field("healthy", description="Overall health status: healthy, degraded, unhealthy")
    service: str = Field("reckonbot-ai-engine", description="Service identifier")
    version: str = Field("2.0.0", description="Service version")
    uptime_seconds: float = Field(0.0, description="Uptime duration in seconds")
    model_loaded: bool = Field(False, description="Whether the vision model is successfully loaded in memory")
    model_metadata: Optional[ModelMetadata] = Field(None, description="Detailed model metadata")
    camera_status: str = Field("DISCONNECTED", description="Camera stream status: CONNECTED, DISCONNECTED, SIMULATED")
    camera_fps: float = Field(0.0, description="Frame acquisition rate")
    inference_fps: float = Field(0.0, description="Inference processing rate")
    inference_latency_ms: float = Field(0.0, description="Latest inference latency in ms")
    safety_state: str = Field("MONITORING", description="Active AI safety state machine state")
    emergency_brake_threshold_m: float = Field(0.5, description="Critical auto-brake distance threshold")
    error_count: int = Field(0, description="Total runtime error count since startup")
