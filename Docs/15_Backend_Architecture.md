# 15. Backend Architecture

## 1. Executive Summary

This document specifies the software architecture, component layers, data caching pipelines, stream proxying mechanisms, and event brokers within the **Backend Gateway & Orchestrator** of the **ReckonBot V2X** platform.

Implemented using **Python 3.10 / Flask 3.0** (or **Node.js / Express 5.0**), the backend serves as the central communication bridge connecting edge microcontrollers (ESP32 DevKit & ESP32-CAM), browser client dashboards (React 19), and external AI inference microservices.

---

## 2. Gateway Architecture & Subsystem Diagram

```text
┌────────────────────────────────────────────────────────────────────────┐
│                   Backend Orchestrator Gateway (Flask)                 │
│                                                                        │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │                      REST API Router Layer                     │   │
│   │  /status  |  /control  |  /horn  |  /api/bot1/telemetry /state  │   │
│   └──────┬──────────────────────┬──────────────────────┬───────────┘   │
│          │                      │                      │               │
│          ▼                      ▼                      ▼               │
│   ┌──────────────┐      ┌──────────────┐      ┌──────────────┐         │
│   │ Device Client│      │TelemetryStore│      │ Stream Proxy │         │
│   │ (HTTP Relay) │      │(Thread-Safe) │      │(MJPEG Stream)│         │
│   └──────┬───────┘      └──────┬───────┘      └──────┬───────┘         │
│          │                     │                     │                 │
│          ▼                     ▼                     ▼                 │
│   ┌──────────────┐      ┌──────────────┐      ┌──────────────┐         │
│   │ ESP32 DevKit │      │  SSE Broker  │      │ ESP32-CAM    │         │
│   │ REST Server  │      │ /bot1/events │      │ Port 81 Feed │         │
│   └──────────────┘      └──────────────┘      └──────────────┘         │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Core Backend Components

### 3.1 Thread-Safe Telemetry Store (`TelemetryStore`)
To buffer high-frequency telemetry without lock contention or memory leakage, the backend implements an in-memory store utilizing `threading.RLock` and circular buffers (`collections.deque`):

```python
import threading
from collections import deque
import time

class TelemetryStore:
    def __init__(self, max_history=250):
        self._lock = threading.RLock()
        self._latest_telemetry = {}
        self._last_received_timestamp = 0
        self._history = deque(maxlen=max_history)

    def update(self, telemetry_data: dict):
        with self._lock:
            self._latest_telemetry = telemetry_data
            self._last_received_timestamp = time.time()
            self._history.append({
                "timestamp": self._last_received_timestamp,
                "data": telemetry_data
            })

    def get_latest(self) -> tuple[dict, bool]:
        with self._lock:
            is_stale = (time.time() - self._last_received_timestamp) > 15.0
            return self._latest_telemetry.copy(), is_stale
```

---

### 3.2 MJPEG Stream Proxy Engine
Browser clients cannot directly ingest the ESP32-CAM stream due to Cross-Origin Resource Sharing (CORS) and Mixed Content (HTTP/HTTPS) restrictions. The backend streams multipart JPEG chunks directly to connected clients:

```python
from flask import Response
import requests

def generate_stream_frames(camera_url: str):
    with requests.get(camera_url, stream=True, timeout=10) as r:
        for chunk in r.iter_content(chunk_size=4096):
            yield chunk

@app.route('/api/bot1/stream')
def video_stream_proxy():
    camera_url = os.getenv('CAMERA_HOST', 'http://192.168.1.51:81/stream')
    return Response(
        generate_stream_frames(camera_url),
        mimetype='multipart/x-mixed-replace; boundary=frame',
        headers={
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-cache, private'
        }
    )
```

---

### 3.3 Server-Sent Events (SSE) Broadcast Broker
The backend pushes telemetry updates to React clients over persistent HTTP connections (`/api/bot1/events`):

```python
import json
from flask import Response

@app.route('/api/bot1/events')
def sse_events():
    def event_generator():
        while True:
            data, stale = telemetry_store.get_latest()
            if data:
                payload = json.dumps({"telemetry": data, "stale": stale})
                yield f"data: {payload}\n\n"
            time.sleep(0.5) # 500ms broadcast interval

    return Response(event_generator(), mimetype='text/event-stream')
```

---

## 4. Configuration & Environment Variables

| Variable Name | Default Value | Description |
| :--- | :--- | :--- |
| `FLASK_APP` | `app.py` | Python application entrypoint |
| `FLASK_RUN_PORT` | `5000` | Gateway HTTP listener port |
| `CAMERA_HOST` | `http://192.168.1.51:81/stream` | ESP32-CAM direct MJPEG endpoint |
| `CAMERA_PROXY_ENABLE` | `true` | Enables proxying of video chunks |
| `DRIVE_MCU_HOST` | `http://192.168.1.50:80` | ESP32 DevKit REST server IP |
| `INGEST_API_KEY` | `secret-key-123` | Pre-shared key for `X-API-Key` validation |

---

## 5. Related Documentation

- [05_System_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/05_System_Architecture.md) — System layers.
- [16_API_Contract.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/16_API_Contract.md) — Exhaustive REST endpoint specifications.
- [17_WebSocket_and_Device_Communication.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/17_WebSocket_and_Device_Communication.md) — SSE and WebSocket protocols.
- [20_Security.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/20_Security.md) — Gateway network security.
