"""
Versioned Detection Schema (v1.0) for ReckonBot AI Engine.
"""

from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class BoundingBox(BaseModel):
    x1: float = Field(..., description="Top-left X coordinate in pixels")
    y1: float = Field(..., description="Top-left Y coordinate in pixels")
    x2: float = Field(..., description="Bottom-right X coordinate in pixels")
    y2: float = Field(..., description="Bottom-right Y coordinate in pixels")

    @property
    def width(self) -> float:
        return max(0.0, self.x2 - self.x1)

    @property
    def height(self) -> float:
        return max(0.0, self.y2 - self.y1)

    @property
    def center(self) -> tuple[float, float]:
        return (self.x1 + self.width / 2.0, self.y1 + self.height / 2.0)


class DetectionObject(BaseModel):
    id: str = Field(..., description="Unique detection identifier")
    class_id: int = Field(..., description="Numeric class ID from trained model")
    class_name: str = Field(..., description="Semantic class name (e.g. box, damaged_box, female, male)")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Detection confidence score")
    bbox: BoundingBox = Field(..., description="Pixel-space bounding box")
    track_id: Optional[int] = Field(None, description="Persistent temporal track ID if tracking is enabled")
    distance_m: Optional[float] = Field(None, description="Estimated distance in meters from camera")
    severity: str = Field("nominal", description="Safety severity: nominal, warning, critical")
    semantic_type: Optional[str] = Field(None, description="Semantic classification (pedestrian, obstacle, cargo, defect)")


class DetectionResponse(BaseModel):
    schema_version: str = Field("1.0", description="Schema version identifier")
    timestamp: str = Field(..., description="ISO 8601 UTC timestamp")
    frame_id: int = Field(0, description="Monotonically increasing frame sequence number")
    source: str = Field("esp32-cam", description="Frame ingestion source (esp32-cam, simulation, upload)")
    image_width: int = Field(640, description="Frame width in pixels")
    image_height: int = Field(480, description="Frame height in pixels")
    inference_latency_ms: float = Field(..., description="Inference execution duration in milliseconds")
    detections: List[DetectionObject] = Field(default_factory=list, description="Array of detected objects")
    detections_count: int = Field(0, description="Total number of valid detections after filtering")
    hazard_detected: bool = Field(False, description="Whether any object breached warning or critical distance")
    emergency_stop_requested: bool = Field(False, description="Whether an emergency stop was dispatched")
