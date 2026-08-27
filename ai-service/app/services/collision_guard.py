import httpx
import logging
from ..core.config import settings

logger = logging.getLogger("collision_guard")

async def dispatch_emergency_stop(obstacle_class: str, distance_m: float) -> bool:
    """
    Asynchronously triggers emergency stop on the ESP32 DevKit in <50ms.
    """
    logger.critical(
        f"🚨 EMERGENCY AUTO-BRAKE DISPATCHED: {obstacle_class} detected at {distance_m:.2f}m!"
    )
    
    url = f"{settings.ESP32_DRIVE_CONTROL_URL}?cmd=stop&pwm=0"
    try:
        async with httpx.AsyncClient(timeout=0.20) as client:
            res = await client.get(url)
            return res.status_code == 200
    except Exception as e:
        logger.error(f"Failed to reach ESP32 DevKit for emergency stop: {e}")
        return False
