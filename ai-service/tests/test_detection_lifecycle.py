import unittest
from app.pipeline.stream_worker import stream_worker


class TestDetectionLifecycle(unittest.TestCase):
    def test_detection_initial_state(self):
        """Verify stream worker initializes with structured detection status."""
        status = stream_worker.get_detection_status()
        self.assertIn("state", status)
        self.assertIn("isDetecting", status)
        self.assertIn("model", status)
        self.assertIn("fps", status)
        self.assertIn("inferenceLatencyMs", status)

    def test_detection_start_lifecycle(self):
        """Verify start_detection() transitions to RUNNING state."""
        status = stream_worker.start_detection()
        self.assertEqual(status["state"], "RUNNING")
        self.assertTrue(status["isDetecting"])
        self.assertEqual(stream_worker.detection_state, "RUNNING")

    def test_detection_pause_lifecycle(self):
        """Verify pause_detection() transitions to PAUSED state and clears active detections."""
        status = stream_worker.pause_detection()
        self.assertEqual(status["state"], "PAUSED")
        self.assertFalse(status["isDetecting"])
        self.assertEqual(stream_worker.detection_state, "PAUSED")
        self.assertEqual(len(stream_worker.latest_detections), 0)
        self.assertIsNone(stream_worker.latest_directive)

    def test_detection_resume_lifecycle(self):
        """Verify resume_detection() transitions to RUNNING state from PAUSED."""
        status = stream_worker.resume_detection()
        self.assertEqual(status["state"], "RUNNING")
        self.assertTrue(status["isDetecting"])
        self.assertEqual(stream_worker.detection_state, "RUNNING")

    def test_detection_stop_lifecycle(self):
        """Verify stop_detection() transitions to STOPPED state."""
        status = stream_worker.stop_detection()
        self.assertEqual(status["state"], "STOPPED")
        self.assertFalse(status["isDetecting"])
        self.assertEqual(stream_worker.detection_state, "STOPPED")
        self.assertEqual(len(stream_worker.latest_detections), 0)


if __name__ == '__main__':
    unittest.main()
