# 02. Features and Functionality

## 1. Executive Summary

This document provides an exhaustive inventory of the features, operational behaviors, control mappings, and safety state machines of the **ReckonBot V2X** mobile robotics platform. It specifies functional capabilities across all subsystems, detailing active thresholds, trigger conditions, and safety overrides.

---

## 2. Comprehensive Feature Matrix

| Feature Domain | Feature Name | Trigger / Input | System Behavior / Output | Safety Priority |
| :--- | :--- | :--- | :--- | :---: |
| **Locomotion** | 4WD Differential Drive | Web D-Pad / Keys `W`,`A`,`S`,`D` | LEDC PWM speed & direction control on L298N H-Bridge | Level 3 |
| **Locomotion** | Arc Turning | Web D-Pad / Compound Keys | Inner wheels set to `TURN_INNER_PWM = 60`, outer at `activePWM` | Level 3 |
| **Geofencing** | Auto Speed Throttling | Haversine Distance $\le 15\text{m}$ | Motor PWM capped at `SPEED_RESTRICTED = 100` (~39%) | Level 2 |
| **Geofencing** | Hardware Horn Block | Horn button inside zone | Buzzer blocked; triggers `BZ_BLOCKED` (3 rapid 50ms beeps) | Level 2 |
| **Safety** | Ultrasonic Auto-Brake | HC-SR04 distance $< 20\text{ cm}$ | Immediate zero PWM cutoff (`PWM = 0`), audio alert | Level 1 (Critical) |
| **Safety** | Emergency Stop (E-Stop)| Web UI Button / `Space` key | Instant motor cutoff (`cmd=stop`), UI alert | Level 1 (Critical) |
| **Safety** | AI Collision Avoidance | YOLOv8 distance $< 0.5\text{m}$ | Dispatches `POST /control?cmd=stop`, bounding box overlay | Level 1 (Critical) |
| **Perception** | Live Video Stream | ESP32-CAM (OV2640) | VGA (640×480) MJPEG stream on port 81, proxied via backend | Level 4 |
| **Telemetry** | Real-Time Status Push | Microcontroller timer (500ms) | Status JSON via SSE/REST (PWM, GPS, distance, DHT, uptime) | Level 4 |
| **Audio** | Multi-Tone Buzzer Alert | Zone transitions / Horn | Non-blocking state machine generating 4 distinct tone modes | Level 3 |
| **Display** | Local Status LCD | I2C PCF8574 (GPIO21/22) | Real-time IP address, GPS fix state, and ultrasonic distance | Level 4 |

---

## 3. Locomotion & Propulsion Subsystem

### 3.1 Motor Control Modes

The drive controller employs dual-channel LEDC PWM on ESP32 DevKit to drive 4× DC TT gear motors wired in parallel pairs through an L298N dual H-Bridge.

| Motion State | L298N IN1 (`GPIO27`) | IN2 (`GPIO26`) | IN3 (`GPIO25`) | IN4 (`GPIO33`) | Left PWM (`GPIO32`) | Right PWM (`GPIO14`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Forward** | HIGH | LOW | HIGH | LOW | `activePWM()` | `activePWM()` |
| **Reverse** | LOW | HIGH | LOW | HIGH | `activePWM()` | `activePWM()` |
| **Pivot Left** | LOW | HIGH | HIGH | LOW | `activePWM()` | `activePWM()` |
| **Pivot Right** | HIGH | LOW | LOW | HIGH | `activePWM()` | `activePWM()` |
| **Forward-Left (Arc)** | HIGH | LOW | HIGH | LOW | `TURN_INNER_PWM (60)` | `activePWM()` |
| **Forward-Right (Arc)** | HIGH | LOW | HIGH | LOW | `activePWM()` | `TURN_INNER_PWM (60)` |
| **Emergency Stop** | LOW | LOW | LOW | LOW | `0` | `0` |

### 3.2 Speed Control Presets

```cpp
#define SPEED_FULL        255  // 100% duty cycle (unrestricted zones)
#define SPEED_RESTRICTED  100  // ~39% duty cycle (quiet/restricted zones)
#define TURN_INNER_PWM    60   // Low-speed inner wheel group for arc turns
```

---

## 4. GPS Geofencing & Safety Enforcement

### 4.1 Zone Definitions

Geofence zones are configured as geographic coordinates with a circular radius:

```cpp
struct GeoZone {
  const char* name;
  double lat;
  double lon;
  double radiusMeters;
};

const GeoZone zones[] = {
  { "College Campus", 11.270545164086142, 77.60313552867667, 15.0 },
  { "Dispensary Quiet Zone", 11.269312544313157, 77.60397977509481, 15.0 }
};
```

### 4.2 Distance Math & State Transition

Distance between the vehicle coordinate $(\phi_1, \lambda_1)$ and zone center $(\phi_2, \lambda_2)$ is calculated using the **Haversine formula**:

$$a = \sin^2\left(\frac{\Delta \phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta \lambda}{2}\right)$$
$$c = 2 \cdot \text{atan2}\left(\sqrt{a}, \sqrt{1-a}\right),\quad d = R \cdot c \quad (R = 6371000\text{ m})$$

- **Entry Transition** ($d \le 15.0\text{m}$): Caps PWM to `100`, suppresses horn, triggers `BZ_ENTRY` (2 short beeps).
- **Exit Transition** ($d > 15.0\text{m}$): Restores PWM cap to `255`, enables horn, triggers `BZ_EXIT` (1 long 500ms beep).
- **GPS Loss Behavior**: If satellite fix is lost (`fix == false`), the vehicle preserves its last known speed restriction mode and updates telemetry status to `WAITING FOR GPS FIX`.

---

## 5. Audio & Buzzer State Machine

The active 5V buzzer is switched via a BC547 NPN transistor driven by `GPIO5`. A non-blocking `tickBuzzer()` state machine executes inside `loop()`:

| Mode Identifier | Tone Pattern | Physical Meaning |
| :--- | :--- | :--- |
| `BZ_IDLE` | Silent (LOW) | Default rest state |
| `BZ_HONK` | Continuous HIGH | Physical button or web horn held outside restricted zones |
| `BZ_ENTRY` | 2 × 100ms ON / 100ms OFF | Vehicle crossed boundary entering a restricted zone |
| `BZ_EXIT` | 1 × 500ms ON | Vehicle crossed boundary exiting a restricted zone |
| `BZ_BLOCKED` | 3 × 50ms rapid beeps | Horn button pressed inside restricted zone (violation warning) |

---

## 6. Multi-Tiered Obstacle Detection

```
┌────────────────────────────────────────────────────────────────────────┐
│                      Multi-Tiered Safety Envelope                      │
├───────────────────┬───────────────────┬────────────────────────────────┤
│ Sensor Layer      │ Detection Range   │ Action / Safety Response       │
├───────────────────┼───────────────────┼────────────────────────────────┤
│ 4x IR Reflective  │ 0 – 5 cm          │ Close-proximity edge alignment │
│ HC-SR04 Ultrasonic│ 2 cm – 400 cm     │ Auto-Brake at < 20 cm (PWM = 0)│
│ AI Vision Camera  │ 0.5 m – 10.0 m    │ Collision warning & Stop < 0.5m│
└───────────────────┴───────────────────┴────────────────────────────────┘
```

---

## 7. Operator Control Interfaces

### 7.1 Desktop Keyboard Bindings

| Key Binding | Movement Action | Left Motor Channel | Right Motor Channel |
| :---: | :--- | :--- | :--- |
| `W` / `↑` | Move Forward | Forward (`activePWM`) | Forward (`activePWM`) |
| `S` / `↓` | Move Backward | Reverse (`activePWM`) | Reverse (`activePWM`) |
| `A` / `←` | Pivot Left | Reverse (`activePWM`) | Forward (`activePWM`) |
| `D` / `→` | Pivot Right | Forward (`activePWM`) | Reverse (`activePWM`) |
| `Space` | Emergency Stop | Instant Stop (`PWM = 0`) | Instant Stop (`PWM = 0`) |
| `H` (hold) | Sound Horn | Active Buzzer ON | Active Buzzer ON |

### 7.2 Touch Virtual D-Pad
- Forward, Reverse, Left Pivot, Right Pivot, Forward-Left, Forward-Right, Emergency Stop, and Horn toggle buttons with hold-to-drive touch handlers.

---

## 8. Related Documentation

- [01_Project_Overview.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/01_Project_Overview.md) — System executive summary.
- [06_Hardware_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/06_Hardware_Architecture.md) — Physical circuit connections and pin assignments.
- [07_ESP32_Firmware.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/07_ESP32_Firmware.md) — Drive controller state execution logic.
- [16_API_Contract.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/16_API_Contract.md) — REST control and status endpoints.
