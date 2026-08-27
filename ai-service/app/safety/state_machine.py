"""
AI Safety State Machine for ReckonBot.
Tracks the lifecycle and real-time hazard state of the perception engine:
  STARTING -> LOADING_MODEL -> WARMING_MODEL -> INITIALIZING_CAMERA ->
  MONITORING -> OBJECT_DETECTED -> WARNING -> CRITICAL_HAZARD -> EMERGENCY_OVERRIDE
"""

import time
from enum import Enum
from typing import Optional
from ..core.logging import get_logger

logger = get_logger("safety_fsm")


class SafetyState(str, Enum):
    STARTING = "STARTING"
    LOADING_MODEL = "LOADING_MODEL"
    WARMING_MODEL = "WARMING_MODEL"
    INITIALIZING_CAMERA = "INITIALIZING_CAMERA"
    MONITORING = "MONITORING"
    OBJECT_DETECTED = "OBJECT_DETECTED"
    WARNING = "WARNING"
    CRITICAL_HAZARD = "CRITICAL_HAZARD"
    EMERGENCY_OVERRIDE = "EMERGENCY_OVERRIDE"
    CAMERA_DISCONNECTED = "CAMERA_DISCONNECTED"
    MODEL_ERROR = "MODEL_ERROR"
    RECOVERING = "RECOVERING"
    STOPPED = "STOPPED"


class AISafetyStateMachine:
    def __init__(self):
        self.current_state: SafetyState = SafetyState.STARTING
        self.last_transition_time: float = time.time()
        self.state_history: list[tuple[str, float]] = []

    def transition_to(self, new_state: SafetyState, reason: str = ""):
        """Executes state transition and logs state change."""
        if self.current_state == new_state:
            return

        now = time.time()
        prev_state = self.current_state
        self.current_state = new_state
        self.last_transition_time = now

        self.state_history.append((new_state.value, now))
        if len(self.state_history) > 100:
            self.state_history.pop(0)

        log_fn = logger.info
        if new_state in (SafetyState.CRITICAL_HAZARD, SafetyState.EMERGENCY_OVERRIDE, SafetyState.MODEL_ERROR):
            log_fn = logger.critical
        elif new_state in (SafetyState.WARNING, SafetyState.CAMERA_DISCONNECTED):
            log_fn = logger.warning

        log_fn(f"🔄 FSM State: [{prev_state.value}] ➔ [{new_state.value}] {f'({reason})' if reason else ''}")

    def evaluate_detections(self, detections: list) -> SafetyState:
        """Evaluates detection severities and determines target FSM state."""
        if not detections:
            self.transition_to(SafetyState.MONITORING, "No obstacles detected")
            return self.current_state

        has_critical = any(d.severity == "critical" or d.class_name == "damaged_box" for d in detections)
        has_warning = any(d.severity == "warning" for d in detections)

        if has_critical:
            self.transition_to(SafetyState.CRITICAL_HAZARD, "Critical proximity or defect obstacle breach")
        elif has_warning:
            self.transition_to(SafetyState.WARNING, "Advisory proximity obstacle detected")
        else:
            self.transition_to(SafetyState.OBJECT_DETECTED, "Nominal objects tracked")

        return self.current_state


safety_fsm = AISafetyStateMachine()
