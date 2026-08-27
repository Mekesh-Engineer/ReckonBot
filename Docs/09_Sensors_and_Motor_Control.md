# 09. Sensors and Motor Control

## 1. Executive Summary

This document specifies the sensing physics, mathematical timing models, actuator drive electronics, differential steering logic, and multi-tier obstacle detection algorithms implemented in the **ReckonBot V2X** mobile robotics platform.

---

## 2. Sensors Architecture & Operating Principles

### 2.1 HC-SR04 Ultrasonic Distance Sensor

- **Operating Principle**: The sensor emits an 8-cycle ultrasonic acoustic burst at 40 kHz upon receiving a 10 µs HIGH trigger pulse on `GPIO15`. The module holds its Echo pin HIGH for the time taken by the wave to travel to the obstacle and bounce back.
- **Physical Timing Formula**:
  $$\text{Distance (cm)} = \frac{\text{Echo Pulse Duration (}\mu\text{s)}}{58.0}$$
  $$\text{Distance (m)} = \frac{\text{Echo Pulse Duration (}\mu\text{s)}}{5800.0}$$
- **Auto-Braking Hazard Threshold**: If measured distance drops below **20.0 cm**, the firmware triggers an immediate emergency brake (`PWM = 0`) and sounds a rapid warning tone.

```text
Trig (GPIO15)  ───┐ 10 µs HIGH ┌───────────────────────────────────────
                  └────────────┘
Echo (GPIO34)  ─────────────────┐   Echo Duration (µs)   ┌──────────────
                                └────────────────────────┘
```

---

### 2.2 4× IR Reflective Proximity Array

- **Role**: Detects high-reflectance close obstacles (0–5 cm) for close-quarters perimeter alignment.
- **Pin Assignment**: Front-Left (`GPIO13`), Front-Right (`GPIO12`), Rear-Left (`GPIO18`), Rear-Right (`GPIO19`).
- **Logic**: Active LOW digital input (onboard potentiometer calibrates sensitivity threshold).

---

### 2.3 u-blox NEO-6M GPS Navigation Module

- **Interface**: Hardware UART2 RX on `GPIO16` (9600 baud, 8N1).
- **Telemetry Extraction**: Latitude, Longitude, Altitude, Satellite Count, Speed, and HDOP (Horizontal Dilution of Precision).
- **Haversine Distance Formula**:
  $$a = \sin^2\left(\frac{\Delta \phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta \lambda}{2}\right)$$
  $$c = 2 \cdot \text{atan2}\left(\sqrt{a}, \sqrt{1-a}\right),\quad d = R \cdot c \quad (R = 6371000\text{ m})$$

---

### 2.4 DHT Ambient Environmental Sensor

- **Interface**: Single-bus digital protocol on `GPIO2` (with external 10 kΩ pull-up resistor to 3.3V).
- **Parameters**: Temperature (0°C to 50°C $\pm 2^\circ\text{C}$) and Relative Humidity (20% to 90% RH $\pm 5\%$).

---

## 3. Motor Control & Differential Drive Subsystem

### 3.1 L298N H-Bridge Actuation

The vehicle uses an L298N dual H-Bridge driver. Motors are wired in parallel pairs:
- **Left Group (Front-Left + Rear-Left)**: Driven by Channel A (`IN1`/`IN2`, `ENA`).
- **Right Group (Front-Right + Rear-Right)**: Driven by Channel B (`IN3`/`IN4`, `ENB`).

### 3.2 Differential Steering Kinematics

```text
[Pivot Left]   Left Motors: REVERSE (PWM)  |  Right Motors: FORWARD (PWM)
[Pivot Right]  Left Motors: FORWARD (PWM)  |  Right Motors: REVERSE (PWM)
[Arc Left]     Left Motors: PWM = 60       |  Right Motors: PWM = activePWM
[Arc Right]    Left Motors: PWM = activePWM|  Right Motors: PWM = 60
```

### 3.3 Motor Truth Table

| Command | IN1 (`GPIO27`) | IN2 (`GPIO26`) | IN3 (`GPIO25`) | IN4 (`GPIO33`) | ENA (`GPIO32`) | ENB (`GPIO14`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `forward` | 1 | 0 | 1 | 0 | `activePWM` | `activePWM` |
| `reverse` | 0 | 1 | 0 | 1 | `activePWM` | `activePWM` |
| `left` (Pivot) | 0 | 1 | 1 | 0 | `activePWM` | `activePWM` |
| `right` (Pivot)| 1 | 0 | 0 | 1 | `activePWM` | `activePWM` |
| `forward-left` | 1 | 0 | 1 | 0 | `60` | `activePWM` |
| `forward-right`| 1 | 0 | 1 | 0 | `activePWM` | `60` |
| `stop` | 0 | 0 | 0 | 0 | `0` | `0` |

---

## 4. Multi-Tiered Safety Matrix

```
┌────────────────────────────────────────────────────────────────────────┐
│                        Safety Trigger Response                         │
├─────────────────────┬──────────────────┬───────────────────────────────┤
│ Hazard Level        │ Sensor / Cause   │ System Action                 │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ Level 1 (Critical)  │ Ultrasonic <20cm │ Zero PWM hard stop + tone     │
│ Level 1 (Critical)  │ AI Obstacle <0.5m│ REST E-Stop dispatched        │
│ Level 1 (Critical)  │ Manual UI Stop   │ Zero PWM hard stop            │
│ Level 2 (Warning)   │ Geofence Inside  │ PWM capped to 100 (~39%)      │
│ Level 2 (Warning)   │ Horn in Zone     │ Buzzer blocked (3 rapid beeps)│
│ Level 3 (Advisory)  │ GPS Loss         │ Maintain safe speed cap       │
└─────────────────────┴──────────────────┴───────────────────────────────┘
```

---

## 5. Related Documentation

- [06_Hardware_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/06_Hardware_Architecture.md) — Circuit schematics.
- [07_ESP32_Firmware.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/07_ESP32_Firmware.md) — Firmware control loop.
- [10_AI_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/10_AI_Architecture.md) — Computer vision safety triggers.
- [26_Testing_and_Validation.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/26_Testing_and_Validation.md) — Sensor bench calibration.
