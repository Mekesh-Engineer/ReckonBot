"""
Backend Gateway Client for ReckonBot AI Engine.
Provides HTTP communication with the Node.js Express Gateway.
"""

import httpx
from typing import Dict, Any, Optional
from ..core.config import settings
from ..core.logging import get_logger

logger = get_logger("backend_client")


class BackendClient:
    def __init__(self):
        self.base_url = settings.BACKEND_GATEWAY_URL

    async def log_detection_event(self, event_data: Dict[str, Any]) -> bool:
        """Sends a structured detection event to the backend for Firestore persistence."""
        url = f"{self.base_url}/ai/events"
        try:
            async with httpx.AsyncClient(timeout=1.0) as client:
                res = await client.post(url, json=event_data)
                return res.status_code in (200, 201)
        except Exception as e:
            logger.debug(f"Backend event logging notice (non-fatal): {e}")
            return False

    async def push_telemetry(self, telemetry_data: Dict[str, Any]) -> bool:
        """Pushes AI telemetry payload to the gateway."""
        url = f"{self.base_url}/telemetry"
        try:
            async with httpx.AsyncClient(timeout=1.0) as client:
                res = await client.post(url, json=telemetry_data)
                return res.status_code in (200, 201)
        except Exception:
            return False


backend_client = BackendClient()
