# 16. API Contract

## 1. Executive Summary

This document specifies the complete REST API interface contract for the **ReckonBot V2X** mobile robotics platform. It documents all telemetry retrieval, vehicle teleoperation, horn actuation, sensor ingestion, and stream proxy endpoints, including HTTP methods, URI parameters, request bodies, response schemas, and error codes.

---

## 2. API Overview & Base URLs

- **Backend Gateway Base URL**: `http://<host>:5000`
- **Drive MCU Direct Base URL**: `http://<esp32-drive-ip>:80`
- **Camera Direct Base URL**: `http://<esp32-cam-ip>:81`

---

## 3. Comprehensive Endpoint Specifications

### 3.1 Get Telemetry Status Snapshot
- **Endpoint**: `GET /status`
- **Description**: Returns the instantaneous telemetry snapshot from the vehicle drive controller.
- **Headers**: `Accept: application/json`
- **Response `200 OK`**:
```json
{
  "lat": 11.270545,
  "lon": 77.603136,
  "fix": true,
  "sats": 7,
  "zone": "College Campus",
  "inside": true,
  "dist": 8.2,
  "pwmL": 100,
  "pwmR": 100,
  "horn": "NOT PRESSED",
  "ultrasonic_cm": 142.5,
  "temp_c": 28.4,
  "humidity_pct": 62.0,
  "uptime": 45231,
  "manual": false,
  "dir": "FORWARD"
}
```

---

### 3.2 Dispatch Movement Direction Command
- **Endpoint**: `GET /control` (or `POST /control`)
- **Query Parameters**:
  - `cmd` (required, string): `forward` | `reverse` | `left` | `right` | `forward-left` | `forward-right` | `stop`
- **Example Request**: `GET /control?cmd=forward`
- **Response `200 OK`**:
```json
{
  "status": "ok",
  "command": "forward",
  "active_pwm": 100,
  "inside_zone": true
}
```
- **Error Response `400 Bad Request`**:
```json
{
  "status": "error",
  "message": "Invalid command parameter. Valid commands: forward, reverse, left, right, forward-left, forward-right, stop"
}
```

---

### 3.3 Horn Actuation Command
- **Endpoint**: `GET /horn`
- **Query Parameters**:
  - `state` (required, string): `on` | `off`
- **Example Request**: `GET /horn?state=on`
- **Response `200 OK` (Outside Zone - Allowed)**:
```json
{
  "status": "ok",
  "horn": "on",
  "allowed": true
}
```
- **Response `200 OK` (Inside Restricted Zone - Suppressed)**:
```json
{
  "status": "ok",
  "horn": "blocked",
  "allowed": false,
  "reason": "Vehicle located inside restricted quiet zone"
}
```

---

### 3.4 Ingest Microcontroller Telemetry
- **Endpoint**: `POST /api/bot1/telemetry`
- **Headers**:
  - `Content-Type: application/json`
  - `X-API-Key: <INGEST_API_KEY>` (Optional / Recommended)
- **Request Body**:
```json
{
  "bot_id": "bot1",
  "lat": 11.270545,
  "lon": 77.603136,
  "has_fix": true,
  "satellites": 7,
  "inside_zone": true,
  "zone_name": "College Campus",
  "min_distance_m": 8.2,
  "left_pwm": 100,
  "right_pwm": 100,
  "ultrasonic_cm": 142.5,
  "temperature_c": 28.4,
  "humidity_pct": 62.0,
  "uptime_ms": 45231
}
```
- **Response `200 OK`**:
```json
{
  "status": "success",
  "received": true,
  "timestamp": 1771489200.123
}
```

---

### 3.5 Retrieve Cached Telemetry State
- **Endpoint**: `GET /api/bot1/state`
- **Response `200 OK`**:
```json
{
  "bot_id": "bot1",
  "state": {
    "lat": 11.270545,
    "lon": 77.603136,
    "pwmL": 100,
    "pwmR": 100,
    "inside": true
  },
  "is_stale": false,
  "last_updated_seconds_ago": 0.24
}
```

---

### 3.6 Live Video Stream Proxy
- **Endpoint**: `GET /api/bot1/stream`
- **Response `200 OK`**: `multipart/x-mixed-replace; boundary=frame` MJPEG stream.

---

## 4. Status Codes & Error Conventions

| HTTP Status | Meaning | Typical Trigger |
| :---: | :--- | :--- |
| `200 OK` | Success | Valid request executed successfully |
| `400 Bad Request` | Invalid Parameter | Unknown `cmd` or missing query parameters |
| `401 Unauthorized` | Missing / Invalid Key | Failed `X-API-Key` validation |
| `502 Bad Gateway` | Target Node Offline | Drive MCU or ESP32-CAM unreachable |
| `504 Gateway Timeout`| Network Latency | Microcontroller took $> 3\text{s}$ to respond |

---

## 5. Related Documentation

- [15_Backend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/15_Backend_Architecture.md) — Backend orchestrator design.
- [17_WebSocket_and_Device_Communication.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/17_WebSocket_and_Device_Communication.md) — Real-time event streams.
- [19_Authentication_and_Authorization.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/19_Authentication_and_Authorization.md) — Security keys and authorization.
