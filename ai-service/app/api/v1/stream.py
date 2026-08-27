"""
Streaming API Endpoints for ReckonBot AI Engine.
Provides high-framerate multipart MJPEG annotated video feeds.
"""

import asyncio
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from ...pipeline.stream_worker import stream_worker

router = APIRouter(tags=["Video Streaming"])


async def mjpeg_frame_generator():
    """Asynchronous generator yielding JPEG frames wrapped in multipart MIME boundaries."""
    while True:
        frame_bytes = stream_worker.latest_annotated_bytes
        if frame_bytes is not None:
            yield (
                b"--frame\r\n"
                b"Content-Type: image/jpeg\r\n\r\n" + frame_bytes + b"\r\n"
            )
        await asyncio.sleep(0.030)  # ~33 FPS


@router.get("/api/v1/perception/stream")
@router.get("/api/ai/annotated-stream")
async def get_live_annotated_stream():
    """
    Serves continuous multipart MJPEG stream containing real-time YOLOv8
    bounding boxes, defect anomaly badges, and distance estimations.
    """
    return StreamingResponse(
        mjpeg_frame_generator(),
        media_type="multipart/x-mixed-replace; boundary=frame",
        headers={
            "Cache-Control": "no-cache, no-store, must-revalidate",
            "Pragma": "no-cache",
            "Expires": "0",
            "Access-Control-Allow-Origin": "*",
        },
    )
