# 22. UI/UX Guidelines

## 1. Executive Summary

This document specifies the user experience principles, visual design standards, color-coded status indicators, telemetry gauges, and touch interaction guidelines for the **ReckonBot V2X Web Command Dashboard**.

---

## 2. Status Banner State Design

The header of the command dashboard renders a high-visibility status banner communicating instantaneous safety modes:

```
┌────────────────────────────────────────────────────────────────────────┐
│ 🟢 NORMAL OPERATION                                                    │
│ Full Speed (255 PWM) Allowed  •  Horn Allowed  •  GPS Locked (7 Sats)  │
└────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────────┐
│ 🔴 RESTRICTED GEOFENCE ZONE: Dispensary Quiet Zone                     │
│ Speed Capped to 100 PWM (~39%)  •  Horn Physically Blocked             │
└────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────────┐
│ ⚪ WAITING FOR GPS SATELLITE FIX                                        │
│ Safe Mode Active  •  Acquiring Satellite Constellation...             │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Telemetry Visualizations & Gauges

### 3.1 Motor PWM Gauges
- **Visual Style**: Dual semi-circular animated SVG arc gauges displaying Left Channel (0–255) and Right Channel (0–255).
- **Color Transitions**:
  - `0 – 100 PWM`: Emerald Green (`#10B981`)
  - `101 – 180 PWM`: Amber Yellow (`#F59E0B`)
  - `181 – 255 PWM`: Sky Blue (`#0284C7`)
  - `Emergency Stop`: Pulsing Rose Red (`#F43F5E`)

### 3.2 Geofence Proximity Meter
- Linear progress bar rendering distance in meters to the nearest restricted zone center:
  - Inside Zone ($\le 15\text{m}$): Solid Red bar with flashing `RESTRICTED` badge.
  - Near Boundary ($15\text{m} - 30\text{m}$): Amber warning progress bar.
  - Safe ($> 30\text{m}$): Subdued Gray/Blue meter.

---

## 4. Teleoperation Touch D-Pad Ergonomics

```text
               ┌──────────────┐
               │  FORWARD (W) │
┌──────────────┼──────────────┼──────────────┐
│ PIVOT L (A)  │  STOP (Space)│ PIVOT R (D)  │
└──────────────┼──────────────┼──────────────┘
               │  REVERSE (S) │
               └──────────────┘
```

- **Touch Interaction**: Hold-to-drive behavior (`onTouchStart` dispatches movement command; `onTouchEnd` dispatches immediate `stop`).
- **Tactile Target Sizing**: Minimum $64\times 64\text{ px}$ clickable area per button with active touch depression animations.

---

## 5. Live Video Canvas & Bounding Box Overlays

- **Player Aspect Ratio**: 4:3 (native VGA $640\times 480$ resolution).
- **AI Overlay Rendering**:
  - Class `person`: Emerald Green bounding box with confidence label (`Person: 94%`).
  - Critical Hazard ($< 0.5\text{m}$): Pulsing Red bounding box with warning label (`COLLISION HAZARD: 0.42m`).

---

## 6. Related Documentation

- [21_Frontend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/21_Frontend_Architecture.md) — React components.
- [23_State_Management.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/23_State_Management.md) — State integration.
- [24_Styling.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/24_Styling.md) — CSS color tokens.
