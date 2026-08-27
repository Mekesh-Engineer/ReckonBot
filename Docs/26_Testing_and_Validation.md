# 26. Testing and Validation

## 1. Executive Summary

This document specifies the testing strategy, validation protocols, bench test procedures, automated integration suites, and field acceptance criteria for the **ReckonBot V2X** mobile robotics platform.

---

## 2. Multi-Tier Testing Strategy

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        Testing Pyramid Strategy                        │
├─────────────────────┬──────────────────┬───────────────────────────────┤
│ Testing Tier        │ Target Component │ Methodology & Scope           │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ Tier 1: Unit & Bench│ Hardware & Sensors│ Multimeter voltage, pin logic │
│ Tier 2: Firmware    │ ESP32 DevKit/CAM │ Serial loop timing, PWM scopes│
│ Tier 3: API & Server│ Backend Gateway  │ Pytest REST endpoints & SSE   │
│ Tier 4: Vision & AI │ YOLOv8 Service   │ mAP@50 benchmarks, frame tests│
│ Tier 5: E2E Field   │ Full Robot       │ Physical geofence driving     │
└─────────────────────┴──────────────────┴───────────────────────────────┘
```

---

## 3. Hardware & Bench Test Protocols

### 3.1 Pre-Power Electrical Checklist
- [ ] Verify battery pack terminal voltage $\ge 11.1\text{V}$ (12.6V max).
- [ ] Confirm common GND plane continuity across ESP32, L298N, NEO-6M, and sensors.
- [ ] Ensure NEO-6M GPS VCC is connected to **3.3V** (never 5.0V).
- [ ] Verify voltage divider on HC-SR04 Echo pin outputs $\le 3.33\text{V}$ to `GPIO34`.

### 3.2 Sensor & Actuator Bench Verification
- **Buzzer Tone Test**: Trigger `BZ_ENTRY`, `BZ_EXIT`, and `BZ_BLOCKED` routines; verify BC547 base switching via oscilloscope/multimeter on `GPIO5`.
- **Ultrasonic Distance Calibration**: Place a flat board at 10 cm, 20 cm, 50 cm, and 100 cm; verify serial telemetry matches physical distance $\pm 1.0\text{ cm}$.
- **Motor Channel Test**: Command `forward`, `reverse`, `left`, `right`; verify correct wheel rotation directions and PWM voltage modulation across L298N outputs.

---

## 4. Automated Software Test Suite (Pytest)

```python
import pytest
import requests

BASE_URL = "http://localhost:5000"

def test_telemetry_status_endpoint():
    resp = requests.get(f"{BASE_URL}/status")
    assert resp.status_code == 200
    data = resp.json()
    assert "lat" in data
    assert "lon" in data
    assert "pwmL" in data

def test_control_stop_endpoint():
    resp = requests.get(f"{BASE_URL}/control?cmd=stop")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"
```

---

## 5. Field Acceptance Criteria

| Test Scenario | Procedure | Expected Pass Result |
| :--- | :--- | :--- |
| **Geofence Entry** | Drive vehicle across 15m radius | Motor PWM drops from 255 to 100; 2 short beeps play; UI turns RED. |
| **Horn Suppression** | Press horn button inside zone | Buzzer suppressed; 3 rapid beeps play; UI logs blocked event. |
| **Obstacle Braking** | Place barrier $< 20\text{ cm}$ in path | Motors stop instantly (`PWM = 0`); auto-brake tone triggers. |
| **AI Collision Stop** | Step in front of camera ($< 0.5\text{m}$) | AI dispatches E-Stop; robot halts within 100 ms. |

---

## 6. Related Documentation

- [06_Hardware_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/06_Hardware_Architecture.md) — Circuit pinouts.
- [07_ESP32_Firmware.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/07_ESP32_Firmware.md) — Firmware logic.
- [16_API_Contract.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/16_API_Contract.md) — API schemas.
- [27_Model_Drift_and_AI_Monitoring.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/27_Model_Drift_and_AI_Monitoring.md) — AI model validation.
