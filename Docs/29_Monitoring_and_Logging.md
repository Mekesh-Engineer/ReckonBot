# 29. Monitoring and Logging

## 1. Executive Summary

This document specifies the observability strategy, telemetry logging schemas, rolling event buffers, system health diagnostics, and troubleshooting decision trees for the **ReckonBot V2X** mobile robotics platform.

---

## 2. Observability & Telemetry Architecture

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        Observability Data Streams                      │
├─────────────────────┬──────────────────┬───────────────────────────────┤
│ Stream Tier         │ Storage Medium   │ Retention & Scope             │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ Frontend Event Log  │ In-Memory Array  │ Last 50 timestamped UI events │
│ Telemetry Buffer    │ `TelemetryStore` │ Rolling 250 data frames       │
│ Gateway Server Logs │ stdout / journald│ Structured JSON access logs   │
│ Safety Audit Trail  │ Database / File  │ Permanent incident audit log  │
└─────────────────────┴──────────────────┴───────────────────────────────┘
```

---

## 3. Rolling Event Log Schema

The dashboard displays a rolling 50-event table capturing safety transitions:

```json
{
  "timestamp": "2026-08-19T21:15:30.124Z",
  "event_type": "ZONE_ENTRY",
  "severity": "WARNING",
  "message": "Vehicle entered Dispensary Quiet Zone. Speed capped to 100 PWM (~39%).",
  "metadata": {
    "zone_name": "Dispensary Quiet Zone",
    "distance_meters": 14.2,
    "current_pwm": 100,
    "gps_coords": [11.269312, 77.603979]
  }
}
```

### Event Classification Matrix:
- `INFO` — Satellite fix acquired, teleoperation connection established.
- `WARNING` — Zone entry, zone exit, stale telemetry detected.
- `SECURITY` — Horn button pressed inside restricted zone (`HORN_BLOCKED`).
- `CRITICAL` — Ultrasonic auto-brake ($< 20\text{ cm}$), AI vision collision stop ($< 0.5\text{m}$), manual Emergency Stop.

---

## 4. Diagnostics & Troubleshooting Decision Trees

### 4.1 GPS Satellite Fix Issues
```text
[NEO-6M Blue LED Not Blinking / No Fix]
  ├── Verify clear outdoor line of sight to open sky (buildings/roofs block GPS)
  ├── Check voltage at GPS VCC pin (Must be 3.3V, NOT 5.0V)
  ├── Inspect TX connection to ESP32 GPIO16 (UART2 RX)
  └── Check Serial Monitor at 115200 baud for raw NMEA $GPRMC sentences
```

### 4.2 Motor Propulsion Issues
```text
[Motors Do Not Rotate Upon Command]
  ├── Check L298N 12V VCC terminal voltage with multimeter (Must be >= 11.0V)
  ├── Confirm common ground bus between battery, L298N, and ESP32 GND
  ├── Verify L298N 5V regulator jumper is installed
  └── Check if ultrasonic obstacle safety auto-brake is active (< 20 cm)
```

### 4.3 Video Stream Proxy Disconnection
```text
[Video Feed Fails on Web Dashboard]
  ├── Direct test camera in browser at http://<esp32-cam-ip>:81/stream
  ├── Verify ESP32-CAM 5.0V rail voltage (Brownouts occur below 4.75V)
  ├── Check CAMERA_HOST environment variable in backend .env file
  └── Verify backend logs for stream proxy socket timeouts
```

---

## 5. Related Documentation

- [05_System_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/05_System_Architecture.md) — System architecture.
- [15_Backend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/15_Backend_Architecture.md) — Backend gateway logging.
- [26_Testing_and_Validation.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/26_Testing_and_Validation.md) — Testing protocols.
- [28_Deployment.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/28_Deployment.md) — Deployment setup.
