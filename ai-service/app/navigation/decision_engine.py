"""
Autonomous Navigation Decision Engine for ReckonBot AI.
Translates real-time object detections and 3-sector spatial clearances into
deterministic vehicle steering commands, velocity throttling, and safety overrides.
"""

import time
from typing import List, Optional
from pydantic import BaseModel, Field
from ..schemas.detection import DetectionObject
from .spatial_analyzer import SpatialOccupancyReport, spatial_analyzer
from ..core.config import settings
from ..core.logging import get_logger

logger = get_logger("decision_engine")


class AutonomousDirective(BaseModel):
    action: str = Field(..., description="Action verb: CLEAR_CRUISE, EVADE_LEFT, EVADE_RIGHT, PEDESTRIAN_SLOWDOWN, EMERGENCY_STOP, STANDBY")
    cmd: str = Field(..., description="Target directional motor verb: FORWARD, FORWARD_LEFT, FORWARD_RIGHT, LEFT, RIGHT, STOP")
    target_pwm: int = Field(180, ge=0, le=255, description="Target motor PWM throttle")
    steering_bias: float = Field(0.0, ge=-1.0, le=1.0, description="Steering curvature: -1.0 (Full Left) to +1.0 (Full Right)")
    confidence: float = Field(0.95, ge=0.0, le=1.0, description="Decision confidence score")
    reason: str = Field(..., description="Human-readable decision rationale for telemetry logs")
    hazard_level: str = Field("SAFE", description="Operational risk level: SAFE, CAUTION, CRITICAL")
    timestamp: str = Field(default_factory=lambda: time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()))


class DecisionEngine:
    def __init__(self):
        self.default_cruise_pwm = 180
        self.evasion_pwm = 130
        self.pedestrian_pwm = 95
        self.emergency_distance_m = settings.EMERGENCY_STOP_DISTANCE_M
        self.warning_distance_m = settings.WARNING_DISTANCE_M

    def decide(
        self,
        detections: List[DetectionObject],
        occupancy: Optional[SpatialOccupancyReport] = None,
        is_autonomous_active: bool = True,
    ) -> AutonomousDirective:
        """
        Executes deterministic multi-tier trajectory decision logic.
        """
        now_str = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())

        if not is_autonomous_active:
            return AutonomousDirective(
                action="STANDBY",
                cmd="STOP",
                target_pwm=0,
                steering_bias=0.0,
                confidence=1.0,
                reason="Autopilot in standby: Manual control active",
                hazard_level="SAFE",
                timestamp=now_str,
            )

        if occupancy is None:
            occupancy = spatial_analyzer.analyze(detections)

        # ─── Priority 1: Critical Package Defect Anomaly ───
        defects = [d for d in detections if d.class_name == "damaged_box"]
        if defects:
            first_def = defects[0]
            dist_str = f" at {first_def.distance_m:.2f}m" if first_def.distance_m else ""
            return AutonomousDirective(
                action="EMERGENCY_STOP",
                cmd="STOP",
                target_pwm=0,
                steering_bias=0.0,
                confidence=first_def.confidence,
                reason=f"CRITICAL DEFECT: Damaged package anomaly detected{dist_str}. Immediate safety stop.",
                hazard_level="CRITICAL",
                timestamp=now_str,
            )

        # ─── Priority 2: Critical Proximity Breach (< 0.50m) ───
        if occupancy.center_sector.has_critical_hazard or (
            occupancy.nearest_overall_distance_m is not None
            and occupancy.nearest_overall_distance_m <= self.emergency_distance_m
        ):
            near_m = occupancy.nearest_overall_distance_m or self.emergency_distance_m
            return AutonomousDirective(
                action="EMERGENCY_STOP",
                cmd="STOP",
                target_pwm=0,
                steering_bias=0.0,
                confidence=0.98,
                reason=f"CRITICAL PROXIMITY: Obstacle at {near_m:.2f}m (< {self.emergency_distance_m}m). Auto-brake engaged.",
                hazard_level="CRITICAL",
                timestamp=now_str,
            )

        # ─── Priority 3: Center Corridor Impeded -> Evasion Maneuver ───
        if occupancy.center_sector.has_warning_hazard or (
            occupancy.center_sector.min_distance_m is not None
            and occupancy.center_sector.min_distance_m <= self.warning_distance_m
        ):
            center_dist = occupancy.center_sector.min_distance_m or 1.0

            if occupancy.best_evasion_sector == "LEFT":
                return AutonomousDirective(
                    action="EVADE_LEFT",
                    cmd="FORWARD_LEFT",
                    target_pwm=self.evasion_pwm,
                    steering_bias=-0.65,
                    confidence=0.92,
                    reason=f"OBSTACLE AVOIDANCE: Center blocked at {center_dist:.2f}m -> Evasive turn LEFT into open corridor.",
                    hazard_level="CAUTION",
                    timestamp=now_str,
                )
            else:
                return AutonomousDirective(
                    action="EVADE_RIGHT",
                    cmd="FORWARD_RIGHT",
                    target_pwm=self.evasion_pwm,
                    steering_bias=0.65,
                    confidence=0.92,
                    reason=f"OBSTACLE AVOIDANCE: Center blocked at {center_dist:.2f}m -> Evasive turn RIGHT into open corridor.",
                    hazard_level="CAUTION",
                    timestamp=now_str,
                )

        # ─── Priority 4: Pedestrian Safety Zone Throttling ───
        has_pedestrian = (
            occupancy.left_sector.has_pedestrian
            or occupancy.center_sector.has_pedestrian
            or occupancy.right_sector.has_pedestrian
        )
        if has_pedestrian:
            return AutonomousDirective(
                action="PEDESTRIAN_SLOWDOWN",
                cmd="FORWARD",
                target_pwm=self.pedestrian_pwm,
                steering_bias=0.0,
                confidence=0.94,
                reason="PEDESTRIAN CAUTION: Human presence in perimeter -> Velocity throttled to 95 PWM.",
                hazard_level="CAUTION",
                timestamp=now_str,
            )

        # ─── Priority 5: Clear Path Cruise Navigation ───
        return AutonomousDirective(
            action="CLEAR_CRUISE",
            cmd="FORWARD",
            target_pwm=self.default_cruise_pwm,
            steering_bias=0.0,
            confidence=0.96,
            reason=f"PATH NOMINAL: Forward corridor clear ({occupancy.center_sector.free_space_score * 100:.0f}% clearance). Cruising at 180 PWM.",
            hazard_level="SAFE",
            timestamp=now_str,
        )


decision_engine = DecisionEngine()
