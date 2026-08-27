# 17. WebSocket and Device Communication

## 1. Executive Summary

This document specifies the real-time event streaming protocols, Server-Sent Events (SSE) telemetry broadcast channels, full-duplex WebSocket schemas, heartbeat handshakes, and network reconnection backoff strategies for the **ReckonBot V2X** mobile robotics platform.

---

## 2. Real-Time Communication Topologies

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        Device Communication Flows                      │
│                                                                        │
│   ESP32 DevKit ─────── HTTP POST (500ms) ────────► Backend Gateway    │
│   ESP32-CAM    ─────── HTTP MJPEG (Port 81) ─────► Backend Proxy      │
│                                                                        │
│   Backend Gateway ──── SSE (/api/bot1/events) ───► React Dashboard     │
│   Backend Gateway ◄─── REST Commands (/control) ── React Dashboard     │
│   Backend Gateway ◄──► WebSockets (/ws) ─────────► React Dashboard     │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Server-Sent Events (SSE) Telemetry Stream

The primary production telemetry broadcast mechanism is **Server-Sent Events (SSE)** via `/api/bot1/events`.

### 3.1 Event Format
Each message is delivered with standard MIME type `text/event-stream`:

```text
event: telemetry
data: {"lat":11.270545,"lon":77.603136,"fix":true,"sats":7,"zone":"College Campus","inside":true,"dist":8.2,"pwmL":100,"pwmR":100,"ultrasonic_cm":142.5,"temp_c":28.4,"humidity_pct":62.0,"uptime":45231,"stale":false}

event: event_log
data: {"timestamp":"2026-08-19T21:15:30Z","type":"ZONE_ENTRY","message":"Vehicle entered Dispensary Quiet Zone. Speed capped to 100 PWM."}
```

---

## 4. Full-Duplex WebSocket Protocol (`/ws/telemetry`)

For ultra-low latency teleoperation and bi-directional streaming, the backend exposes a WebSocket server on `ws://<host>:5000/ws/telemetry`.

### 4.1 Client-to-Server Command Frame
```json
{
  "action": "COMMAND",
  "bot_id": "bot1",
  "payload": {
    "cmd": "forward",
    "speed_override": null
  },
  "timestamp": 1771489200500
}
```

### 4.2 Server-to-Client Telemetry Frame
```json
{
  "type": "TELEMETRY_UPDATE",
  "bot_id": "bot1",
  "data": {
    "lat": 11.270545,
    "lon": 77.603136,
    "inside_zone": true,
    "pwmL": 100,
    "pwmR": 100,
    "ultrasonic_cm": 142.5
  },
  "timestamp": 1771489200550
}
```

---

## 5. Heartbeat & Reconnection Protocol

```text
[Client Dashboard]                                     [Backend Gateway]
        │                                                      │
        ├──────────── PING (Every 5 seconds) ─────────────────►│
        │◄─────────── PONG (Instant Reply) ────────────────────┤
        │                                                      │
    [Network Dropout]                                          │
        │                                                      │
        ├─► Timer expires (> 15 seconds without packet)        │
        ├─► Mark vehicle state as OFFLINE                      │
        ├─► Trigger Exponential Backoff Reconnect:             │
        │     - Attempt 1: Wait 1s                             │
        │     - Attempt 2: Wait 2s                             │
        │     - Attempt 3: Wait 4s                             │
        │     - Max Delay: 30s                                 │
        ▼                                                      ▼
```

---

## 6. Related Documentation

- [15_Backend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/15_Backend_Architecture.md) — Backend gateway and SSE broker.
- [16_API_Contract.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/16_API_Contract.md) — REST API endpoints.
- [21_Frontend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/21_Frontend_Architecture.md) — Frontend stream consumers.
- [23_State_Management.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/23_State_Management.md) — Zustand stream integration.
