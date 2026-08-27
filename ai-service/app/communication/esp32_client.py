"""
ESP32 DevKit Direct HTTP Client for ReckonBot AI Engine.
"""

import httpx
from typing import Optional, Dict, Any
from ..core.config import settings
from ..core.logging import get_logger

logger = get_logger("esp32_client")


class ESP32Client:
    def __init__(self):
        self.control_url = settings.ESP32_DRIVE_CONTROL_URL

    async def send_stop(self) -> bool:
        """Dispatches an immediate motor halt command."""
        url = f"{self.control_url}?cmd=stop&pwm=0"
        try:
            async with httpx.AsyncClient(timeout=0.25) as client:
                res = await client.get(url)
                return res.status_code == 200
        except Exception as e:
            logger.debug(f"ESP32 direct stop failed: {e}")
            return False

    async def get_status(self) -> Optional[Dict[str, Any]]:
        """Queries status snapshot from the MCU."""
        url = self.control_url.replace("/control", "/status")
        try:
            async with httpx.AsyncClient(timeout=1.0) as client:
                res = await client.get(url)
                if res.status_code == 200:
                    return res.json()
        except Exception:
            pass
        return None


esp32_client = ESP32Client()
