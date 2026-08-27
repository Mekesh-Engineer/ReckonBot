"""
Layered Multi-Sensor Safety Evaluator for ReckonBot.
Evaluates detection proximities against critical safety thresholds.
"""

from typing import List, Tuple, Optional
from ..core.config import settings
from ..schemas.detection import DetectionObject


class SafetyEvaluator:
    def __init__(self):
        self.emergency_distance_m = settings.EMERGENCY_STOP_DISTANCE_M
        self.warning_distance_m = settings.WARNING_DISTANCE_M

    def evaluate(self, detections: List[DetectionObject]) -> Tuple[str, bool, Optional[DetectionObject]]:
        """
        Evaluates detection hazard profile.
        Returns: (hazard_state: str, should_estop: bool, trigger_detection: Optional[DetectionObject])
        """
        if not detections:
            return "NOMINAL", False, None

        # 1. Immediate Critical Defect Hazard: Damaged box package anomalies
        damaged_boxes = [d for d in detections if d.class_name == "damaged_box"]
        if damaged_boxes:
            first_def = damaged_boxes[0]
            return "CRITICAL", True, first_def

        # 2. Critical Proximity Breach (< 0.50m)
        valid_dist_dets = [d for d in detections if d.distance_m is not None]
        if valid_dist_dets:
            closest_det = min(valid_dist_dets, key=lambda d: d.distance_m or 999.0)
            if closest_det.distance_m is not None and closest_det.distance_m <= self.emergency_distance_m:
                return "CRITICAL", True, closest_det
            if closest_det.distance_m is not None and closest_det.distance_m <= self.warning_distance_m:
                return "WARNING", False, closest_det

        # 3. Person Class Proximity
        people = [d for d in detections if d.class_name in ("female", "male")]
        if people:
            first_p = people[0]
            if first_p.distance_m is not None and first_p.distance_m <= self.emergency_distance_m:
                return "CRITICAL", True, first_p
            return "WARNING", False, first_p

        return "NOMINAL", False, None


safety_evaluator = SafetyEvaluator()
