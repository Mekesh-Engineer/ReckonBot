"""
Real-time Telemetry Broadcaster for ReckonBot AI Engine.
Manages active WebSocket subscribers and emits SSE telemetry events.
"""

import asyncio
from typing import List, Set
from fastapi import WebSocket
from ..schemas.telemetry import AITelemetryPayload
from ..core.logging import get_logger

logger = get_logger("telemetry_broadcaster")


class TelemetryBroadcaster:
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()
        self.latest_payload: Optional[AITelemetryPayload] = None

    async def connect(self, websocket: WebSocket):
        """Accepts and registers a new WebSocket client."""
        await websocket.accept()
        self.active_connections.add(websocket)
        logger.debug(f"Client connected. Active telemetry clients: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        """Removes a disconnected client."""
        self.active_connections.discard(websocket)
        logger.debug(f"Client disconnected. Active telemetry clients: {len(self.active_connections)}")

    async def broadcast(self, payload: AITelemetryPayload):
        """Broadcasts structured telemetry to all connected clients."""
        self.latest_payload = payload
        if not self.active_connections:
            return

        json_str = payload.model_dump_json()
        dead_connections = set()

        for connection in self.active_connections:
            try:
                await connection.send_text(json_str)
            except Exception:
                dead_connections.add(connection)

        for dead in dead_connections:
            self.active_connections.discard(dead)


telemetry_broadcaster = TelemetryBroadcaster()
