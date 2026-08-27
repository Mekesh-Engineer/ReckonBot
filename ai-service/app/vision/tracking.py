"""
Temporal Multi-Object Tracker for ReckonBot AI Engine.
Associates detections across consecutive frames to maintain persistent Track IDs,
compute motion velocity vectors, and eliminate single-frame transient false positives.
"""

import time
import math
from typing import List, Dict, Optional, Tuple
from ..core.config import settings
from ..model.inference import RawDetection


class TrackedEntity:
    def __init__(self, track_id: int, detection: RawDetection, timestamp: float):
        self.track_id = track_id
        self.cls_id = detection.cls_id
        self.class_name = detection.class_name
        self.conf = detection.conf
        self.x1 = detection.x1
        self.y1 = detection.y1
        self.x2 = detection.x2
        self.y2 = detection.y2
        self.first_seen = timestamp
        self.last_seen = timestamp
        self.hits = 1
        self.misses = 0

        # Center coordinates
        self.cx = (self.x1 + self.x2) / 2.0
        self.cy = (self.y1 + self.y2) / 2.0

        # Velocity in pixels/sec
        self.vx = 0.0
        self.vy = 0.0

    def update(self, detection: RawDetection, timestamp: float):
        dt = max(0.001, timestamp - self.last_seen)
        new_cx = (detection.x1 + detection.x2) / 2.0
        new_cy = (detection.y1 + detection.y2) / 2.0

        self.vx = (new_cx - self.cx) / dt
        self.vy = (new_cy - self.cy) / dt

        self.x1 = detection.x1
        self.y1 = detection.y1
        self.x2 = detection.x2
        self.y2 = detection.y2
        self.cx = new_cx
        self.cy = new_cy
        self.conf = detection.conf
        self.cls_id = detection.cls_id
        self.class_name = detection.class_name
        self.last_seen = timestamp
        self.hits += 1
        self.misses = 0


class ObjectTracker:
    def __init__(self, max_age_frames: int = 30, distance_threshold_px: float = 80.0):
        self.max_age_frames = max_age_frames
        self.distance_threshold_px = distance_threshold_px
        self.next_track_id: int = 1
        self.active_tracks: Dict[int, TrackedEntity] = {}

    def update(self, detections: List[RawDetection]) -> List[Tuple[RawDetection, Optional[int]]]:
        """
        Associates current detections with existing tracks.
        Returns a list of (RawDetection, track_id) tuples.
        """
        if not settings.ENABLE_TRACKING:
            return [(d, None) for d in detections]

        now = time.time()
        results: List[Tuple[RawDetection, Optional[int]]] = []
        unmatched_dets = list(range(len(detections)))
        unmatched_tracks = set(self.active_tracks.keys())

        # Match by spatial Euclidean distance and matching class
        for det_idx in list(unmatched_dets):
            det = detections[det_idx]
            det_cx = (det.x1 + det.x2) / 2.0
            det_cy = (det.y1 + det.y2) / 2.0

            best_track_id: Optional[int] = None
            min_dist = self.distance_threshold_px

            for track_id in unmatched_tracks:
                track = self.active_tracks[track_id]
                if track.class_name != det.class_name:
                    continue

                dist = math.hypot(det_cx - track.cx, det_cy - track.cy)
                if dist < min_dist:
                    min_dist = dist
                    best_track_id = track_id

            if best_track_id is not None:
                self.active_tracks[best_track_id].update(det, now)
                results.append((det, best_track_id))
                unmatched_dets.remove(det_idx)
                unmatched_tracks.remove(best_track_id)

        # Create new tracks for remaining detections
        for det_idx in unmatched_dets:
            det = detections[det_idx]
            new_id = self.next_track_id
            self.next_track_id += 1
            self.active_tracks[new_id] = TrackedEntity(new_id, det, now)
            results.append((det, new_id))

        # Prune stale tracks
        for track_id in list(unmatched_tracks):
            track = self.active_tracks[track_id]
            track.misses += 1
            if track.misses > self.max_age_frames:
                del self.active_tracks[track_id]

        return results


object_tracker = ObjectTracker()
