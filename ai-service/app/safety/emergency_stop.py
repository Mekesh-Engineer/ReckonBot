"""
Emergency Stop Dispatcher for ReckonBot AI Engine.
Dispatches sub-50ms emergency braking requests to the ESP32 DevKit and Backend Gateway.
"""

import time
import httpx
from typing import Optional
from ..core.config import settings
from ..core.logging import get_logger
from ..core.metrics import metrics_tracker
from .state_machine import safety_fsm, SafetyState
from ..schemas.detection import DetectionObject

logger = get_logger("emergency_stop")


class EmergencyStopDispatcher:
    def __init__(self):
        self.last_dispatch_time: float = 0.0
        self.cooldown_seconds: float = settings.ESTOP_RATE_LIMIT_SECONDS

    async def dispatch(self, trigger_detection: Optional[DetectionObject] = None) -> bool:
        """
        Dispatches emergency stop command to ESP32 DevKit.
        Enforces cooldown rate-limiting.
        """
        now = time.time()
        if now - self.last_dispatch_time < self.cooldown_seconds:
            # Cooldown active
            return False

        self.last_dispatch_time = now
        metrics_tracker.record_estop_dispatch()
        safety_fsm.transition_to(SafetyState.EMERGENCY_OVERRIDE, "E-Stop command dispatched")

        label = trigger_detection.class_name if trigger_detection else "UNKNOWN"
        dist = trigger_detection.distance_m if trigger_detection else 0.0

        logger.critical(f"🚨 DISPATCHING E-STOP: {label} detected at {dist}m proximity!")

        success_mcu = await self._send_to_mcu()
        await self._notify_backend(label, dist)
        return success_mcu

    async def _send_to_mcu(self) -> bool:
        """Sends immediate HTTP STOP command to ESP32 DevKit REST endpoint."""
        url = f"{settings.ESP32_DRIVE_CONTROL_URL}?cmd=stop&pwm=0"
        try:
            async with httpx.AsyncClient(timeout=0.20) as client:
                res = await client.get(url)
                if res.status_code == 200:
                    logger.info("✅ ESP32 DevKit acknowledged E-STOP command.")
                    return True
        except Exception as e:
            logger.error(f"⚠️ Could not reach ESP32 DevKit directly: {e}")
        return False

    async def _notify_backend(self, label: str, distance_m: Optional[float]):
        """Logs hazard event to the Express Gateway backend."""
        backend_url = f"{settings.BACKEND_GATEWAY_URL}/ai/events"
        payload = {
            "label": label,
            "category": "safety",
            "confidence": 0.95,
            "estimatedDistanceM": distance_m or 0.5,
            "severity": "critical",
            "cameraId": "ESP32-CAM-01",
            "autoBrakeTriggered": True,
        }
        try:
            async with httpx.AsyncClient(timeout=0.50) as client:
                await client.post(backend_url, json=payload)
        except Exception:
            pass


emergency_stop_dispatcher = EmergencyStopDispatcher()
