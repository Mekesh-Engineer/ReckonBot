"""
End-to-End Pipeline Integration Test for ReckonBot AI Engine.
"""

import pytest
import asyncio
import numpy as np
from app.model.manager import model_manager
from app.vision.camera import camera_stream
from app.pipeline.stream_worker import stream_worker
from app.safety.state_machine import safety_fsm, SafetyState


@pytest.mark.asyncio
async def test_full_pipeline_execution_cycle():
    """Verifies that the entire background worker executes without unhandled exceptions."""
    # Ensure model is initialized
    model_manager.initialize()

    # Feed synthetic test frame
    test_frame = np.zeros((480, 640, 3), dtype=np.uint8)
    test_frame[150:350, 200:400] = (210, 140, 40)
    camera_stream.set_simulation_frame(test_frame)

    # Start worker briefly
    await stream_worker.start()
    await asyncio.sleep(0.15)  # Allow multiple perception cycles to run

    # Verify outputs
    assert stream_worker.latest_annotated_bytes is not None
    assert len(stream_worker.latest_annotated_bytes) > 0
    assert safety_fsm.current_state != SafetyState.MODEL_ERROR

    # Clean shutdown
    await stream_worker.stop()
