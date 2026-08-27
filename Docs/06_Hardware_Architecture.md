# 06. Hardware Architecture

## 1. Executive Summary

This document provides the exhaustive hardware specification, electrical interconnection topologies, power distribution networks, and GPIO mapping tables for the **ReckonBot V2X** mobile robotics platform. It details the physical separation between the drive controller and vision node, dual H-bridge motor wiring, sensor integration circuits, and power safety rules.

---

## 2. Complete Component Specifications

| Category          | Component Name               | Qty |   Operating Voltage    |   Current Draw    | Technical Role                                            |
| :---------------- | :--------------------------- | :-: | :--------------------: | :---------------: | :-------------------------------------------------------- |
| **Master MCU**    | ESP32 DevKit V1 (30-pin)     |  1  | 5.0V (Vin) / 3.3V Core |    160–240 mA     | Master controller: drive PWM, GPS, ultrasonic, web server |
| **Vision Node**   | ESP32-CAM (AI Thinker)       |  1  |     5.0V (5V Pin)      |    180–310 mA     | Dedicated video node with OV2640 camera & 4MB PSRAM       |
| **GPS Module**    | u-blox NEO-6M                |  1  |        3.3V DC         |     35–50 mA      | NMEA positioning over UART2 (`GPIO16` RX)                 |
| **Motor Driver**  | L298N Dual H-Bridge          |  1  | 11.1V Motor / 5V Logic |  Up to 2.0A peak  | Bi-directional speed & steering control for 4 motors      |
| **Motors**        | 3–6V DC TT Gear Motors       |  4  |   3.0V – 6.0V (PWM)    |  150–800 mA each  | 4WD propulsion (left/right parallel pairs)                |
| **Battery Array** | 18650 Li-ion Cells (3S)      |  3  | 11.1V Nom (12.6V Max)  | 2600 mAh capacity | Primary vehicle power source                              |
| **Master Switch** | SPDT Toggle Switch           |  1  |    250V / 3A rating    |         —         | Interrupts +11.1V battery rail for power ON/OFF           |
| **Ultrasonic**    | HC-SR04 Sensor               |  1  |        5.0V DC         |   15 mA active    | 2 cm – 400 cm obstacle distance measurement               |
| **IR Proximity**  | 4× IR Reflective Modules     |  2  |     3.3V / 5.0V DC     |   10–20 mA each   | Short-range perimeter collision alignment                 |
| **Environment**   | DHT11 / DHT22 Sensor         |  1  |     3.3V / 5.0V DC     |    1.0–2.5 mA     | Temperature & humidity measurement                        |
| **Horn Button**   | Tactile Push Button          |  1  |       3.3V Logic       |      < 1 mA       | Physical horn input (`INPUT_PULLUP` on `GPIO4`)           |
| **Chassis**       | 4WD Robotic Acrylic Frame    |  1  |       Mechanical       |         —         | Dual-tier chassis with motor mounts & battery bay         |
| **Camera Mount**  | 3D Printed / Acrylic Bracket |  1  |       Mechanical       |         —         | Elevated forward-facing ESP32-CAM holder                  |

---

## 3. Power Distribution Network (PDN)

Power is supplied by three 3.7V 18650 Li-ion cells in series generating **11.1V nominal (12.6V fully charged)**.

```text
                               ┌─────────────────────────────────────────┐
                               │     3x 3.7V Li-ion Batteries (3S)       │
                               │    11.1V Nominal (12.6V Max Charge)     │
                               └────────────────────┬────────────────────┘
                                                    │
                                            ┌───────▼───────┐
                                            │  SPDT Switch  │
                                            └───────┬───────┘
                                                    │ +11.1V Rail
                                  ┌─────────────────┴─────────────────┐
                                  │                                   │
                         ┌────────▼────────┐                 ┌────────▼────────┐
                         │   L298N VCC     │                 │ 100µF 16V Cap   │
                         │ (12V Input Pin) │                 │  Rail Smoothing │
                         └────────┬────────┘                 └─────────────────┘
                                  │
                       ┌──────────┴──────────┐ 5V Regulated Output
                       │ L298N 5V Out Terminal│
                       └──────────┬──────────┘
                                  │
         ┌────────────────────────┼────────────────────────┬────────────────────────┐
         │ 5V Power               │ 5V Power               │ 5V Power               │ 5V Power
┌────────▼────────┐      ┌────────▼────────┐      ┌────────▼────────┐      ┌────────▼────────┐
│ ESP32 DevKit Vin│      │ Active Buzzer (+)│      │  ESP32-CAM 5V   │      │ HC-SR04 VCC Pin │
└────────┬────────┘      └─────────────────┘      └─────────────────┘      └─────────────────┘
         │ 3.3V Regulated Output
┌────────▼────────┐
│ NEO-6M GPS VCC  │
└─────────────────┘
```

### Power Safety Rules:

1. **Common Ground Plane**: All component GND terminals (ESP32 DevKit, ESP32-CAM, L298N, NEO-6M, sensors, buzzer) must be tied to a single common system ground bus.
2. **5V Linear Regulator**: The L298N onboard 78M05 linear regulator provides 5V output when the 5V enable jumper is installed (valid for $V_{IN} \le 12.6\text{V}$).
3. **NEO-6M Voltage Protection**: NEO-6M VCC must be connected exclusively to the ESP32 **3.3V pin** (5V direct power will permanently damage the module).

---

## 4. Master GPIO Pin Configuration Table

| Pin Identifier | Connected Peripheral | Terminal / Pin       | Direction     | Signal Type         | Functional Description                |
| :------------- | :------------------- | :------------------- | :------------ | :------------------ | :------------------------------------ |
| `Vin`          | L298N Driver         | 5V Output Terminal   | Input         | Power               | Main 5.0V Logic Power Input           |
| `GND`          | Common Ground Bus    | System GND           | Power         | Power               | Common Reference Ground               |
| `3V3`          | NEO-6M GPS           | VCC Pin              | Output        | Power               | Regulated 3.3V Power Output           |
| `GPIO16`       | NEO-6M GPS           | TX Pin               | Input         | Digital (UART2 RX)  | NMEA 0183 Sentence Ingestion @ 9600bd |
| `GPIO17`       | Unused / Spare       | RX Pin (Optional)    | Output        | Digital (UART2 TX)  | Unused (One-way GPS read)             |
| `GPIO27`       | L298N Motor Driver   | IN1 Terminal         | Output        | Digital GPIO        | Left Motors Forward Direction         |
| `GPIO26`       | L298N Motor Driver   | IN2 Terminal         | Output        | Digital GPIO        | Left Motors Reverse Direction         |
| `GPIO25`       | L298N Motor Driver   | IN3 Terminal         | Output        | Digital GPIO        | Right Motors Forward Direction        |
| `GPIO33`       | L298N Motor Driver   | IN4 Terminal         | Output        | Digital GPIO        | Right Motors Reverse Direction        |
| `GPIO32`       | L298N Motor Driver   | ENA Terminal         | Output        | LEDC PWM (Ch 0)     | Left Motors Speed (0–255 duty cycle)  |
| `GPIO14`       | L298N Motor Driver   | ENB Terminal         | Output        | LEDC PWM (Ch 1)     | Right Motors Speed (0–255 duty cycle) |
| `GPIO4`        | Tactile Push Button  | Pin 1 (Pin 2 to GND) | Input         | Digital (`PULLUP`)  | Physical Horn Input (Active LOW)      |
| `GPIO5`        | BC547 NPN Base       | 1kΩ Base Resistor    | Output        | Digital GPIO        | Active Buzzer Transistor Driver       |
| `GPIO15`       | HC-SR04 Ultrasonic   | Trig Pin             | Output        | Digital Pulse       | 10 µs Ultrasonic Pulse Trigger        |
| `GPIO34`       | HC-SR04 Ultrasonic   | Echo (via divider)   | Input         | Digital Pulse (GPI) | Microsecond Echo Duration Timing      |
| `GPIO21`       | LCD I2C Backpack     | SDA Pin              | Bidirectional | I2C Data            | 16×2 Local LCD Data Line              |
| `GPIO22`       | LCD I2C Backpack     | SCL Pin              | Output        | I2C Clock           | 16×2 Local LCD Clock Line             |
| `GPIO19`       | DHT Sensor           | Data Pin (4.7kΩ pull)| Input         | Single-Bus          | Ambient Temp & Humidity Data (Safe IO)|
| `GPIO13`       | IR Sensor 1 (Front-Left) | DOUT Pin             | Input         | Digital GPIO        | Front-Left Perimeter Proximity        |
| `GPIO18`       | IR Sensor 2 (Front-Right)| DOUT Pin             | Input         | Digital GPIO        | Front-Right Perimeter Proximity (Safe)|
| `GPIO12`       | Spare / Unassigned   | (Do not pull HIGH)   | —             | MTDI Strapping Pin  | Reserved to prevent flash boot errors |
| `GPIO2`        | Spare / Onboard LED  | —                    | —             | Boot Strapping Pin  | Reserved to prevent boot/flash errors |


---

## 5. Subsystem Circuit Details

### 5.1 Motor H-Bridge Wiring

- **Left Motors**: Front-Left (+) & Rear-Left (+) in parallel to L298N `OUT1`; (−) terminals to `OUT2`.
- **Right Motors**: Front-Right (+) & Rear-Right (+) in parallel to L298N `OUT3`; (−) terminals to `OUT4`.

### 5.2 Ultrasonic Voltage Divider

The HC-SR04 Echo pin outputs a 5V logic signal. Because ESP32 GPIOs are 3.3V-tolerant, a resistor voltage divider is required on `GPIO34`:
$$V_{\text{out}} = V_{\text{in}} \cdot \frac{R_2}{R_1 + R_2} = 5.0\text{V} \cdot \frac{2\text{k}\Omega}{1\text{k}\Omega + 2\text{k}\Omega} = 3.33\text{V}$$

```text
[HC-SR04 Echo (5V)] ───► [1 kΩ Resistor] ───┬───► [ESP32 GPIO34]
                                            │
                                    [2 kΩ Resistor]
                                            │
                                        [System GND]
```

### 5.3 Buzzer Driver Circuit

An active 5V buzzer draws up to 50 mA, exceeding the 12 mA safe limit of an ESP32 GPIO pin. A BC547 NPN transistor acts as a current switch:

```text
[+5V Rail] ───► [Active Buzzer (+)]
[Active Buzzer (−)] ───► [BC547 Collector]
[ESP32 GPIO5] ───► [1 kΩ Resistor] ───► [BC547 Base]
[BC547 Emitter] ───► [System GND]
```

---

## 6. Related Documentation

- [05_System_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/05_System_Architecture.md) — Multi-tier architecture overview.
- [07_ESP32_Firmware.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/07_ESP32_Firmware.md) — Embedded loop implementation.
- [08_ESP32_CAM.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/08_ESP32_CAM.md) — Dedicated vision node specs.
- [09_Sensors_and_Motor_Control.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/09_Sensors_and_Motor_Control.md) — Sensor calculations and motor control logic.
