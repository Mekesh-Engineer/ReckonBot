"""
Spatial Occupancy & Free-Space Grid Analyzer for ReckonBot AI Navigation.
Partitions the camera field of view into 3 horizontal sectors (Left, Center, Right)
and computes real-time clearance metrics and navigation density vectors.
"""

from typing import List, Dict, Optional
from pydantic import BaseModel, Field
from ..schemas.detection import DetectionObject
from ..core.config import settings


class SectorStatus(BaseModel):
    name: str  # "LEFT", "CENTER", "RIGHT"
    min_x: float
    max_x: float
    obstacle_count: int = 0
    min_distance_m: Optional[float] = None
    has_critical_hazard: bool = False
    has_warning_hazard: bool = False
    has_pedestrian: bool = False
    has_defect: bool = False
    free_space_score: float = 1.0  # 1.0 = completely clear, 0.0 = completely blocked


class SpatialOccupancyReport(BaseModel):
    frame_width: int = 640
    frame_height: int = 480
    left_sector: SectorStatus
    center_sector: SectorStatus
    right_sector: SectorStatus
    best_evasion_sector: str = "CENTER"  # "LEFT", "CENTER", "RIGHT"
    nearest_overall_distance_m: Optional[float] = None
    total_obstacles: int = 0
    is_path_clear: bool = True


class SpatialAnalyzer:
    def __init__(self, frame_width: int = 640, frame_height: int = 480):
        self.frame_width = frame_width
        self.frame_height = frame_height

    def analyze(self, detections: List[DetectionObject], frame_width: int = 640, frame_height: int = 480) -> SpatialOccupancyReport:
        """
        Analyzes a list of 2D/3D detections and calculates horizontal sector occupancies.
        """
        w = float(frame_width or self.frame_width)
        h = float(frame_height or self.frame_height)
        sector_w = w / 3.0

        left_sec = SectorStatus(name="LEFT", min_x=0.0, max_x=sector_w)
        center_sec = SectorStatus(name="CENTER", min_x=sector_w, max_x=sector_w * 2.0)
        right_sec = SectorStatus(name="RIGHT", min_x=sector_w * 2.0, max_x=w)

        left_dists: List[float] = []
        center_dists: List[float] = []
        right_dists: List[float] = []

        emergency_threshold = settings.EMERGENCY_STOP_DISTANCE_M
        warning_threshold = settings.WARNING_DISTANCE_M

        for d in detections:
            bbox = d.bbox
            center_x = (bbox.x1 + bbox.x2) / 2.0
            dist = d.distance_m if d.distance_m is not None else 1.5
            is_pedestrian = d.class_name in ("female", "male")
            is_defect = d.class_name == "damaged_box"

            # Assign to sector based on center point (or overlapping width)
            if center_x < sector_w:
                left_sec.obstacle_count += 1
                left_dists.append(dist)
                if dist <= emergency_threshold:
                    left_sec.has_critical_hazard = True
                elif dist <= warning_threshold:
                    left_sec.has_warning_hazard = True
                if is_pedestrian:
                    left_sec.has_pedestrian = True
                if is_defect:
                    left_sec.has_defect = True

            elif center_x < sector_w * 2.0:
                center_sec.obstacle_count += 1
                center_dists.append(dist)
                if dist <= emergency_threshold:
                    center_sec.has_critical_hazard = True
                elif dist <= warning_threshold:
                    center_sec.has_warning_hazard = True
                if is_pedestrian:
                    center_sec.has_pedestrian = True
                if is_defect:
                    center_sec.has_defect = True

            else:
                right_sec.obstacle_count += 1
                right_dists.append(dist)
                if dist <= emergency_threshold:
                    right_sec.has_critical_hazard = True
                elif dist <= warning_threshold:
                    right_sec.has_warning_hazard = True
                if is_pedestrian:
                    right_sec.has_pedestrian = True
                if is_defect:
                    right_sec.has_defect = True

        # Compute minimum distances
        left_sec.min_distance_m = min(left_dists) if left_dists else None
        center_sec.min_distance_m = min(center_dists) if center_dists else None
        right_sec.min_distance_m = min(right_dists) if right_dists else None

        # Compute continuous free space scores (0.0 = blocked, 1.0 = clear)
        left_sec.free_space_score = self._compute_free_space(left_sec.min_distance_m, left_sec.obstacle_count)
        center_sec.free_space_score = self._compute_free_space(center_sec.min_distance_m, center_sec.obstacle_count)
        right_sec.free_space_score = self._compute_free_space(right_sec.min_distance_m, right_sec.obstacle_count)

        # Determine best evasion sector if center is impeded
        all_dists = left_dists + center_dists + right_dists
        nearest_overall = min(all_dists) if all_dists else None

        best_sector = "CENTER"
        if center_sec.has_critical_hazard or center_sec.has_warning_hazard:
            # Pick whichever side has higher free space score
            if left_sec.free_space_score > right_sec.free_space_score:
                best_sector = "LEFT"
            elif right_sec.free_space_score > left_sec.free_space_score:
                best_sector = "RIGHT"
            else:
                best_sector = "RIGHT" if (left_sec.obstacle_count >= right_sec.obstacle_count) else "LEFT"

        is_path_clear = not center_sec.has_critical_hazard and not center_sec.has_warning_hazard

        return SpatialOccupancyReport(
            frame_width=int(w),
            frame_height=int(h),
            left_sector=left_sec,
            center_sector=center_sec,
            right_sector=right_sec,
            best_evasion_sector=best_sector,
            nearest_overall_distance_m=nearest_overall,
            total_obstacles=len(detections),
            is_path_clear=is_path_clear,
        )

    def _compute_free_space(self, min_dist: Optional[float], count: int) -> float:
        """Helper to score clearance from 0.0 (blocked) to 1.0 (clear)."""
        if count == 0 or min_dist is None:
            return 1.0
        if min_dist <= settings.EMERGENCY_STOP_DISTANCE_M:
            return 0.0
        if min_dist >= 4.0:
            return 0.95
        # Linear scale from 0.50m (0.0) to 4.0m (1.0)
        score = (min_dist - settings.EMERGENCY_STOP_DISTANCE_M) / (4.0 - settings.EMERGENCY_STOP_DISTANCE_M)
        return max(0.0, min(1.0, float(score)))


spatial_analyzer = SpatialAnalyzer()
