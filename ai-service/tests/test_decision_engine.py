import unittest
from app.navigation.decision_engine import decision_engine
from app.navigation.spatial_analyzer import SpatialOccupancyReport, SectorStatus
from app.schemas.detection import DetectionObject, BoundingBox


class TestDecisionEngine(unittest.TestCase):
    def test_nominal_clear_cruise(self):
        """When no obstacles exist, vehicle cruises forward."""
        directive = decision_engine.decide(detections=[])
        self.assertEqual(directive.action, "CLEAR_CRUISE")
        self.assertEqual(directive.cmd, "FORWARD")
        self.assertGreaterEqual(directive.target_pwm, 140)
        self.assertEqual(directive.hazard_level, "SAFE")

    def test_emergency_stop_critical_obstacle(self):
        """When an obstacle is closer than 0.6m in center sector, emergency stop engages."""
        critical_det = DetectionObject(
            id="det-1",
            track_id=1,
            class_id=0,
            class_name="person",
            confidence=0.92,
            bbox=BoundingBox(x1=200, y1=200, x2=440, y2=440),
            distance_m=0.45,
            severity="critical",
        )
        directive = decision_engine.decide(detections=[critical_det])
        self.assertEqual(directive.action, "EMERGENCY_STOP")
        self.assertEqual(directive.cmd, "STOP")
        self.assertEqual(directive.target_pwm, 0)
        self.assertEqual(directive.hazard_level, "CRITICAL")

    def test_evade_right_when_left_blocked(self):
        """When left sector is blocked, steer right."""
        occupancy = SpatialOccupancyReport(
            left_sector=SectorStatus(name="LEFT", min_x=0, max_x=213, obstacle_count=2, free_space_score=0.1, has_warning_hazard=True),
            center_sector=SectorStatus(name="CENTER", min_x=213, max_x=426, obstacle_count=1, free_space_score=0.4, has_warning_hazard=True),
            right_sector=SectorStatus(name="RIGHT", min_x=426, max_x=640, obstacle_count=0, free_space_score=1.0),
            best_evasion_sector="RIGHT",
            is_path_clear=False,
        )
        directive = decision_engine.decide(detections=[], occupancy=occupancy)
        self.assertEqual(directive.action, "EVADE_RIGHT")
        self.assertIn(directive.cmd, ["FORWARD_RIGHT", "RIGHT"])
        self.assertGreater(directive.steering_bias, 0.0)


if __name__ == '__main__':
    unittest.main()
