"""
Monocular Geometric Depth & Distance Estimator for ReckonBot.
Calculates distance in meters from camera optical center to detected objects:
    distance = (focal_length_px * real_height_m) / bbox_height_px
"""

from typing import Optional
from ..core.config import settings
from ..model.registry import get_class_metadata


class DistanceEstimator:
    def __init__(self, focal_length_px: float = 500.0):
        self.focal_length_px = focal_length_px

    def estimate_distance(
        self,
        class_identifier: str,
        bbox_height_px: float,
        focal_length_override: Optional[float] = None,
    ) -> Optional[float]:
        """
        Estimates metric distance (meters) to target.
        Returns None if distance estimation is disabled or bounding box height is zero.
        """
        if not settings.ENABLE_DISTANCE_ESTIMATION:
            return None

        if bbox_height_px <= 1.0:
            return None

        focal_px = focal_length_override or self.focal_length_px or settings.CAMERA_FOCAL_LENGTH_PX
        meta = get_class_metadata(class_identifier)
        real_height_m = meta.real_height_m

        # Pinhole geometric formula
        distance_m = (focal_px * real_height_m) / bbox_height_px
        # Cap to realistic sensor range (0.1m - 30.0m)
        clamped_m = max(0.10, min(30.0, float(distance_m)))
        return round(clamped_m, 2)


distance_estimator = DistanceEstimator()
