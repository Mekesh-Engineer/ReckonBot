"""
Structured AI Event Schemas for ReckonBot.
"""

from typing import Dict, Any, Optional
from pydantic import BaseModel, Field


class AIEvent(BaseModel):
    event_id: str = Field(..., description="Unique event ID (e.g. ai-evt-1771489200)")
    timestamp: str = Field(..., description="ISO 8601 UTC timestamp")
    event_type: str = Field(
        ...,
        description="Event classification: AI_ENGINE_STARTED, MODEL_LOADED, CAMERA_CONNECTED, HAZARD_DETECTED, EMERGENCY_STOP_REQUESTED, etc."
    )
    severity: str = Field("info", description="Severity level: info, warning, critical")
    source: str = Field("ai-engine", description="Event source component")
    frame_id: Optional[int] = Field(None, description="Frame sequence ID where event was generated")
    message: str = Field(..., description="Human-readable event message")
    metadata: Dict[str, Any] = Field(default_factory=dict, description="Arbitrary event metadata (bbox, class, distance, etc.)")
