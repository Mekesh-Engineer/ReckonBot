"""
Centralized Configuration for ReckonBot AI Engine.
"""

import os
from typing import Dict, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # Service Identity
    SERVICE_NAME: str = "reckonbot-ai-engine"
    SERVICE_VERSION: str = "2.0.0"
    ENVIRONMENT: str = "development"
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    # Security & Access Control
    AI_API_KEY: str = "reckonbot_ai_secret_token_2026"
    ENABLE_AUTH: bool = False  # Set True to enforce header/token validation for control

    # Model Configuration
    # Resolved relative to workspace or absolute
    MODEL_PATH: str = "app/models/reckonbot_edge_deployment/ReckonBot-V2.pt"
    MODEL_BACKEND: str = "ultralytics"  # ultralytics, onnx, tensorrt
    MODEL_DEVICE: str = "auto"  # auto, cuda, cpu
    IMAGE_SIZE: int = 640

    # Inference & Filtering Thresholds
    CONFIDENCE_THRESHOLD: float = 0.30
    IOU_THRESHOLD: float = 0.45

    # Per-Class Confidence Overrides (Defaults to CONFIDENCE_THRESHOLD if None)
    CONF_OVERRIDE_FEMALE: Optional[float] = None
    CONF_OVERRIDE_MALE: Optional[float] = None
    CONF_OVERRIDE_TABLE: Optional[float] = None
    CONF_OVERRIDE_DOOR: Optional[float] = None
    CONF_OVERRIDE_BOX: Optional[float] = None
    CONF_OVERRIDE_DAMAGED_BOX: Optional[float] = None

    # Temporal Tracking Settings
    ENABLE_TRACKING: bool = True
    TRACKER_TYPE: str = "bytetrack"
    TRACKER_MAX_AGE_FRAMES: int = 30
    TRACKER_MIN_HITS: int = 3

    # Distance Estimation & Geometric Optics
    ENABLE_DISTANCE_ESTIMATION: bool = True
    CAMERA_FOCAL_LENGTH_PX: float = 500.0  # Calibrated focal length for OV2640 VGA (640x480)

    # Multi-Tier Safety & Emergency Braking
    EMERGENCY_STOP_DISTANCE_M: float = 0.50  # Hard stop limit
    WARNING_DISTANCE_M: float = 1.50         # Advisory warning limit
    ESTOP_RATE_LIMIT_SECONDS: float = 2.0    # Prevent flood of E-Stop requests

    # Upstream & Downstream Hardware/Service Endpoints
    ESP32_CAM_STREAM_URL: str = "http://192.168.1.51:81/stream"
    ESP32_DRIVE_CONTROL_URL: str = "http://192.168.1.50:80/control"
    BACKEND_GATEWAY_URL: str = "http://localhost:5000/api/bot1"

    # Observability & Logging
    LOG_LEVEL: str = "INFO"

    def get_class_confidence_threshold(self, class_name: str) -> float:
        """Returns the specific threshold for a class or falls back to global default."""
        overrides: Dict[str, Optional[float]] = {
            "female": self.CONF_OVERRIDE_FEMALE,
            "male": self.CONF_OVERRIDE_MALE,
            "table": self.CONF_OVERRIDE_TABLE,
            "door": self.CONF_OVERRIDE_DOOR,
            "box": self.CONF_OVERRIDE_BOX,
            "damaged_box": self.CONF_OVERRIDE_DAMAGED_BOX,
        }
        val = overrides.get(class_name.lower())
        return val if val is not None else self.CONFIDENCE_THRESHOLD


settings = Settings()
