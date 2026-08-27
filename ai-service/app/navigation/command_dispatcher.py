"""
Vehicle Command Dispatcher for ReckonBot AI Engine.
Asynchronously formats and transmits authoritative AI movement commands
to the Backend Gateway (/api/bot1/control) for arbitration and MCU actuation.
"""

import time
import httpx
from typing import Optional, Dict, Any
from .decision_engine import AutonomousDirective
from ..core.config import settings
from ..core.logging import get_logger

logger = get_logger("command_dispatcher")


class CommandDispatcher:
    def __init__(self):
        self.last_dispatch_time: float = 0.0
        self.last_cmd: Optional[str] = None
        self.last_pwm: Optional[int] = None
        self.min_dispatch_interval_s: float = 0.09  # ~10Hz maximum command stream rate
        self.is_active: bool = True
        self._manual_mode_backoff_until: float = 0.0  # Timestamp: skip dispatching until this time

    async def dispatch(self, directive: AutonomousDirective) -> bool:
        """
        Dispatches autonomous directive to the Express Gateway backend.
        Enforces 10Hz rate-limiting for nominal commands while allowing instant emergency stops.
        """
        if not self.is_active or directive.action == "STANDBY":
            return False

        now = time.time()
        is_emergency = directive.cmd == "STOP" or directive.hazard_level == "CRITICAL"

        # If backend is in MANUAL mode (last 409), respect a 2-second backoff
        # Exception: always allow emergency STOP commands through immediately
        if not is_emergency and now < self._manual_mode_backoff_until:
            return False

        # Rate-limiting check (bypass for emergency stops)
        if not is_emergency:
            if now - self.last_dispatch_time < self.min_dispatch_interval_s:
                # Same command repeated too quickly -> skip
                if directive.cmd == self.last_cmd and directive.target_pwm == self.last_pwm:
                    return True
                return False

        self.last_dispatch_time = now
        self.last_cmd = directive.cmd
        self.last_pwm = directive.target_pwm

        payload: Dict[str, Any] = {
          "source": "AI",
          "cmd": directive.cmd,
          "pwm": directive.target_pwm,
          "timestamp": directive.timestamp,
          "metadata": {
              "action": directive.action,
              "steeringBias": directive.steering_bias,
              "confidence": directive.confidence,
              "reason": directive.reason,
              "hazardLevel": directive.hazard_level,
          },
        }

        gateway_url = f"{settings.BACKEND_GATEWAY_URL}/control"

        try:
            async with httpx.AsyncClient(timeout=0.20) as client:
                res = await client.post(gateway_url, json=payload)
                if res.status_code == 200:
                    logger.debug(f"✅ AI Autonomous Command dispatched: {directive.cmd} (PWM {directive.target_pwm})")
                    self._manual_mode_backoff_until = 0.0  # Clear backoff on success
                    return True
                elif res.status_code == 409:
                    # Arbitration lockout: backend is in Manual mode — back off for 2 seconds
                    self._manual_mode_backoff_until = time.time() + 2.0
                    logger.debug("🔒 Control Gateway: Manual mode active. AI motion commands paused for 2s.")
                    return False
                else:
                    logger.warning(f"⚠️ Gateway returned status {res.status_code} for AI control command")
                    return False
        except Exception as e:
            logger.debug(f"AI command dispatch notice (non-fatal gateway link): {e}")
            return False

    async def dispatch_stop(self, reason: str = "AI_PAUSED") -> bool:
        """Sends an immediate zero-PWM STOP command to halt vehicle motors."""
        directive = AutonomousDirective(
            action="EMERGENCY_STOP",
            cmd="STOP",
            target_pwm=0,
            steering_bias=0.0,
            confidence=1.0,
            reason=f"Detection state transition: {reason}",
            hazard_level="CRITICAL",
        )
        return await self.dispatch(directive)


command_dispatcher = CommandDispatcher()
