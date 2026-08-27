"""
Camera Stream Ingestion Subsystem for ReckonBot.
Ingests real-time MJPEG video from the ESP32-CAM node or backend stream proxy,
decodes JPEG bytes, and manages low-latency non-blocking frame buffers with auto-reconnection.
"""

import asyncio
import time
import httpx
import cv2
import numpy as np
from typing import Optional
from ..core.config import settings
from ..core.logging import get_logger
from ..core.metrics import metrics_tracker

logger = get_logger("camera_stream")


class CameraStreamManager:
    def __init__(self):
        self.is_running: bool = False
        self.is_connected: bool = False
        self.is_simulated: bool = False
        self.latest_frame: Optional[np.ndarray] = None
        self.latest_frame_id: int = 0
        self.last_frame_time: float = 0.0
        self._task: Optional[asyncio.Task] = None
        self._manual_override_frame: Optional[np.ndarray] = None

    async def start(self):
        """Starts asynchronous frame ingestion worker."""
        if self.is_running:
            return
        self.is_running = True
        self._task = asyncio.create_task(self._ingestion_loop())
        logger.info("🚀 Camera Stream Manager worker started.")

    async def stop(self):
        """Stops frame ingestion cleanly."""
        self.is_running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        self.is_connected = False
        logger.info("🛑 Camera Stream Manager worker stopped.")

    def set_simulation_frame(self, frame: np.ndarray):
        """Allows test suites and simulation mode to inject custom frames."""
        self._manual_override_frame = frame
        self.latest_frame = frame
        self.latest_frame_id += 1
        self.last_frame_time = time.time()

    async def _ingestion_loop(self):
        """Continuous stream ingestion loop with exponential backoff reconnection."""
        backoff_seconds = 1.0

        while self.is_running:
            # If a manual simulation frame was provided, use it
            if self._manual_override_frame is not None:
                self.is_connected = True
                self.is_simulated = True
                await asyncio.sleep(0.033)
                continue

            stream_url = settings.ESP32_CAM_STREAM_URL
            try:
                logger.info(f"Connecting to ESP32-CAM stream at: {stream_url}")
                async with httpx.AsyncClient(timeout=httpx.Timeout(connect=5.0, read=None, write=5.0, pool=5.0)) as client:
                    async with client.stream("GET", stream_url) as response:
                        if response.status_code == 200:
                            self.is_connected = True
                            self.is_simulated = False
                            backoff_seconds = 1.0
                            logger.info("✅ Live MJPEG stream connected successfully.")

                            buffer = bytearray()
                            async for chunk in response.aiter_bytes():
                                if not self.is_running or self._manual_override_frame is not None:
                                    break

                                buffer.extend(chunk)
                                # Find JPEG boundaries (SOI = \xff\xd8, EOI = \xff\xd9)
                                a = buffer.find(b"\xff\xd8")
                                b = buffer.find(b"\xff\xd9")

                                if a != -1 and b != -1 and b > a:
                                    jpg_bytes = buffer[a : b + 2]
                                    buffer = buffer[b + 2 :]

                                    # Decode JPEG
                                    nparr = np.frombuffer(jpg_bytes, dtype=np.uint8)
                                    frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

                                    if frame is not None and frame.size > 0:
                                        self.latest_frame = frame
                                        self.latest_frame_id += 1
                                        self.last_frame_time = time.time()
                        else:
                            raise ConnectionError(f"HTTP stream status: {response.status_code}")

            except Exception as e:
                self.is_connected = False
                self.is_simulated = True
                metrics_tracker.record_camera_reconnect()
                logger.warning(
                    f"⚠️ ESP32-CAM stream unreachable ({e}). Operating in fallback synthetic mode. "
                    f"Retrying in {backoff_seconds:.1f}s..."
                )

                # Generate simulated tactical frames while waiting
                start_wait = time.time()
                while time.time() - start_wait < backoff_seconds and self.is_running:
                    if self._manual_override_frame is None:
                        self.latest_frame = self._generate_synthetic_frame()
                        self.latest_frame_id += 1
                        self.last_frame_time = time.time()
                    await asyncio.sleep(0.033)

                backoff_seconds = min(30.0, backoff_seconds * 1.5)

    def _generate_synthetic_frame(self) -> np.ndarray:
        """Generates dynamic synthetic video frame simulating warehouse environment."""
        frame = np.zeros((480, 640, 3), dtype=np.uint8)
        frame[:] = (18, 24, 38)  # Slate dark background

        t = time.time()

        # Draw grid floor perspective
        cv2.line(frame, (0, 480), (280, 240), (45, 55, 75), 1)
        cv2.line(frame, (640, 480), (360, 240), (45, 55, 75), 1)
        cv2.line(frame, (320, 480), (320, 240), (56, 189, 248), 1)
        cv2.line(frame, (0, 240), (640, 240), (45, 55, 75), 1)

        # Draw scanning pulse
        scan_y = int(240 + (np.sin(t * 2.0) + 1.0) * 100)
        cv2.line(frame, (40, scan_y), (600, scan_y), (30, 90, 140), 1)

        # Draw animated package / box on floor
        box_x = int(270 + np.sin(t * 1.2) * 50)
        cv2.rectangle(frame, (box_x, 260), (box_x + 90, 350), (11, 158, 245), -1)
        cv2.rectangle(frame, (box_x, 260), (box_x + 90, 350), (255, 255, 255), 2)
        cv2.putText(frame, "CARGO", (box_x + 12, 310), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1)

        return frame

    def get_latest_frame(self) -> Optional[np.ndarray]:
        """Returns the most recent frame, or None if no frames exist."""
        return self.latest_frame


camera_stream = CameraStreamManager()
