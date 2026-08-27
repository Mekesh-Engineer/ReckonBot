# 20. Security

## 1. Executive Summary

This document specifies the security architecture, threat model, attack surface analysis, network isolation policies, input validation controls, and fail-safe recovery procedures for the **ReckonBot V2X** mobile robotics platform.

---

## 2. Threat Modeling & Attack Surface Analysis

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        Threat Model & Defenses                         │
├─────────────────────┬──────────────────┬───────────────────────────────┤
│ Threat Vector       │ Target Layer     │ Implemented Countermeasure    │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ Telemetry Spoofing  │ Backend Ingestion│ Pre-shared `X-API-Key` check  │
│ Rogue Driving Hijack│ Control API      │ JWT validation & E-Stop優先   │
│ Camera Snooping     │ Video Port 81    │ Backend proxy; port 81 firewalled│
│ Motor Overrun       │ Microcontroller  │ Hardware ultrasonic auto-brake│
│ Denial of Service   │ Wi-Fi AP         │ Failsafe speed restriction cap│
└─────────────────────┴──────────────────┴───────────────────────────────┘
```

---

## 3. Network & Transport Security

### 3.1 Subnet Isolation
- The ESP32 DevKit, ESP32-CAM, and Backend Gateway communicate over a dedicated **WPA2/WPA3-PSK protected 2.4 GHz Wi-Fi subnet**.
- Direct external public exposure of raw microcontroller IP addresses is forbidden; all traffic must pass through the Backend Orchestrator Gateway.

### 3.2 CORS & Mixed-Content Elimination
- Browser dashboards interact exclusively with the backend origin (`http://localhost:5000` or production domain).
- The backend stream proxy (`/api/bot1/stream`) encapsulates the unauthenticated ESP32-CAM HTTP port 81, preventing cross-origin security errors in web browsers.

---

## 4. Application & Firmware Security Controls

### 4.1 Input Sanitization & Range Validation
- All movement commands (`/control?cmd=...`) are strictly matched against a whitelist of valid directional verbs (`forward`, `reverse`, `left`, `right`, `forward-left`, `forward-right`, `stop`).
- Coordinate inputs for geofences are bound-checked ($-90 \le \text{lat} \le 90$, $-180 \le \text{lon} \le 180$).

### 4.2 Hardware-Level Fail-Safe Dominance
- Software safety commands never override firmware-level emergency braking.
- If the HC-SR04 sensor detects an obstacle $< 20\text{ cm}$, the microcontroller immediately clamps motor PWM to 0, regardless of any incoming `forward` HTTP commands from the network.

---

## 5. Security Incident Response Protocol

```text
[Security Anomaly / Signal Loss]
       │
       ▼
[Is Telemetry Stale (> 15 seconds)?]
       ├── YES ──► UI disables controls; Bot retains safe speed limit
       └── NO  ──► Continue verification
       │
       ▼
[Is Geofence Violated or Spoofed?]
       └── YES ──► Enforce default SPEED_RESTRICTED (100 PWM)
       │
       ▼
[Manual Emergency Stop Dispatched]
       └── Instant motor zero-cutoff on both channels
```

---

## 6. Related Documentation

- [16_API_Contract.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/16_API_Contract.md) — Endpoint security parameters.
- [19_Authentication_and_Authorization.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/19_Authentication_and_Authorization.md) — RBAC and API key models.
- [29_Monitoring_and_Logging.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/29_Monitoring_and_Logging.md) — Security event audits.
