# PROJECT ABSTRACT REPORT

**Institution:** Kongu Engineering College (Autonomous), Perundurai, Erode – 638060  
**Department:** Electrical and Electronics Engineering
**Project Category:** Hardware & Full-Stack Embedded Software
**Project Title:** **ReckonBot: Intelligent Dual-Core Teleoperated Reconnaissance & Safety UGV with GPS Geofencing, Multi-Sensor Fusion, and Real-Time Web Telemetry**  
**Project Cost:** **Rs. 4,850 /-**

---

## 1. Project Team & Mentorship Details

| Role               | Name                | Roll Number / Designation  | Department        |
| :----------------- | :------------------ | :------------------------- | :---------------- |
| **Team Leader**    | Mekesh R            | 22ISR026                   | EEE               |
| **Team Member 1**  | Team Member 1       | 22ISR000                   | EEE               |
| **Team Member 2**  | Team Member 2       | 22ISR000                   | EEE               |
| **Team Member 3**  | Team Member 3       | 22ISR000                   | EEE               |
| **Team Member 4**  | Team Member 4       | 22ISR000                   | EEE               |
| **Faculty Mentor** | Faculty Mentor Name | Assistant Professor (Sr.G) | Department of EIE |
| **Co-Mentor**      | Co-Mentor Name      | Assistant Professor        | Department of EIE |

---

## 2. English Abstract _(Max 200 Words)_

ReckonBot is an intelligent, GPS-aware teleoperated Unmanned Ground Vehicle (UGV) engineered to eliminate physical collisions and speed violations in sensitive campus and industrial environments. The system features an asymmetric dual-processing architecture: a 240 MHz ESP32 dual-core microcontroller handles hard real-time 4WD locomotion, 1 kHz L298N PWM speed control, and multi-sensor fusion, while an ESP32-CAM streams low-latency VGA MJPEG video. On-device Haversine algorithms compute real-time spatial distances against defined geofence boundaries (e.g., Kongu Engineering College academic zones), automatically enforcing speed throttling (255 to 100 PWM) and suppressing the acoustic horn in quiet zones without cloud dependency. A multi-tier safety array integrates HC-SR04 ultrasonic echo timing (<20 cm emergency auto-braking), dual front infrared proximity sensors, and environmental monitoring (DHT11, 3S battery telemetry). Operators control the UGV via Bluetooth Classic SPP or a responsive Next.js/React web cockpit with interactive Leaflet/Google Maps, live sensor gauges, and sub-100ms bidirectional telemetry. By decoupling compute-heavy video streaming from deterministic motor safety interrupts, ReckonBot guarantees failsafe edge navigation, high operational reliability, and sub-second human teleoperation.

---

## 3. Tamil Abstract _(Max 200 Words)_

ரெக்கன்பாட் (ReckonBot) என்பது கல்லூரி வளாகங்கள் மற்றும் தொழில்துறை பகுதிகளில் விபத்துகளைத் தவிர்க்கவும், வேக வரம்புகளைக் கட்டுப்படுத்தவும் வடிவமைக்கப்பட்ட ஒரு அதிநவீன ஜி.பி.எஸ் (GPS) அடிப்படையிலான தானியங்கி ரோபோ வாகனம் ஆகும். இதில் இரு நுண்செயலிகள் பயன்படுத்தப்பட்டுள்ளன: ஒரு ESP32 மைக்ரோகண்ட்ரோலர் 4-சக்கர இயக்கம், 1 kHz PWM மோட்டார் வேகம் மற்றும் சென்சார் தரவுகளைக் கையாள்கிறது; மற்றொன்று (ESP32-CAM) நிகழ்நேர வீடியோவை ஸ்ட்ரீம் செய்கிறது. ஹாவர்சைன் (Haversine) கணித முறையின் மூலம், வரையறுக்கப்பட்ட எல்லைகளுக்குள் (Geofence) வாகனம் நுழையும் போது அதன் வேகம் தானாகவே குறைக்கப்பட்டு (255 இலிருந்து 100 PWM), ஒலிப்பானின் சத்தம் (Horn) தடுக்கப்படுகிறது. மேலும், அல்ட்ராசோனிக் (HC-SR04) மற்றும் அகச்சிவப்பு (IR) சென்சார்கள் மூலம் 20 செ.மீ-க்குள் தடைகள் கண்டறியப்பட்டால் தானாகவே பிரேக் போடப்படுகிறது. பயனர்கள் புளூடூத் செயலி அல்லது நவீன வலைத்தள டாஷ்போர்டு (Next.js/React) மூலமாக இந்த ரோபோவை தொலைவிலிருந்து இயக்கவும், நேரலை வரைபடம் மற்றும் சென்சார் விவரங்களைக் கண்காணிக்கவும் முடியும். குறைந்த செலவில் உயர் பாதுகாப்பு மற்றும் நம்பகமான கண்காணிப்பை வழங்கும் முழுமையான ரோபோட்டிக் தீர்வு இதுவாகும்.

---

## 4. System Logic & Control Flowchart

```mermaid
flowchart TD
    Start([System Power ON 3S Li-ion 11.1V]) --> Init[Init ESP32 GPIO, 1kHz LEDC PWM, Flash NVS & Bluetooth SPP]
    Init --> Sensors[Parallel Sensor Ingestion: GPS UART2, HC-SR04, IR Left/Right, DHT11, Battery ADC]
    Sensors --> DualCoreSplit{Core Partitioning}

    %% Core 1 Branch
    DualCoreSplit -->|Core 1: Real-Time Drive Loop| BTCheck{Bluetooth / Web Command Received?}
    BTCheck -->|Yes| ParseCmd[Parse Motion Primitive: Forward/Back/Left/Right/Diagonal/Speed]
    BTCheck -->|No| CheckSafety
    ParseCmd --> CheckSafety{Safety Override Checks}

    CheckSafety -->|Obstacle < 20cm| AutoBrake[Trigger Emergency Stop & Collision Alert]
    CheckSafety -->|Zone Clamped| ClampSpeed[Apply PWM Clamp 100 & Mute Horn]
    CheckSafety -->|Clear| Drive[Execute 4WD L298N PWM Propulsion]

    %% Core 0 Branch
    DualCoreSplit -->|Core 0: Network & GIS| GeoEval[Calculate Haversine Distance to KEC Geofences]
    GeoEval --> GeoDecision{Inside Quiet / Restricted Zone?}
    GeoDecision -->|Inside Zone| AlertIn[Set insideGeofence=true, Mute Horn, Trigger Entry Chime]
    GeoDecision -->|Outside Zone| AlertOut[Set insideGeofence=false, Restore Normal Speed Profile]

    AlertIn --> WebStream[HTTP REST API Server + WebSocket Telemetry Dispatch]
    AlertOut --> WebStream
    WebStream --> Dashboard[(Web Admin Cockpit / Leaflet Map / Sensor Gauges)]
    AutoBrake --> LoopEnd([Continuous Dual-Core Execution])
    Drive --> LoopEnd
```

---

## 5. Output & Hardware Prototype Layout

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                       RECKONBOT V2X HARDWARE TOPOLOGY                        │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│       [Elevated Forward Bracket]                [Central Processing Deck]    │
│       ┌───────────────────────┐                 ┌───────────────────────┐    │
│       │  ESP32-CAM AI Thinker │                 │   ESP32 DevKit V1     │    │
│       │  - OV2640 VGA Lens    │                 │   - 240MHz Dual-Core  │    │
│       │  - 4MB External PSRAM │                 │   - Bluetooth Classic │    │
│       │  - Port 81 MJPEG Web  │                 │   - Wi-Fi Station     │    │
│       └───────────┬───────────┘                 └───────────┬───────────┘    │
│                   │                                         │                │
│       ┌───────────▼───────────┐                 ┌───────────▼───────────┐    │
│       │  HC-SR04 Ultrasonic   │                 │  NEO-6M GPS Receiver  │    │
│       │  Dual IR Proximity    │                 │  Active Ceramic Ant.  │    │
│       └───────────┬───────────┘                 └───────────┬───────────┘    │
│                   │                                         │                │
│                   └───────────────────┬─────────────────────┘                │
│                                       │                                      │
│                           ┌───────────▼───────────┐                          │
│                           │  L298N Dual H-Bridge  │                          │
│                           │  1kHz LEDC PWM Motors │                          │
│                           └───────────┬───────────┘                          │
│                                       │                                      │
│                   ┌───────────────────┴───────────────────┐                  │
│                   ▼                                       ▼                  │
│       ┌───────────────────────┐               ┌───────────────────────┐      │
│       │ 2x Left TT DC Motors  │               │ 2x Right TT DC Motors │      │
│       │ High-Grip Rubber Tyres│               │ High-Grip Rubber Tyres│      │
│       └───────────────────────┘               └───────────────────────┘      │
│                                                                              │
│       [Power Rail]: 3S 18650 Li-ion Battery Pack (11.1V Nom / 12.6V Max)    │
│       [Geo-Tagged Origin]: 11.274331° N, 77.607765° E (KEC Campus, Erode)   │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Bill of Materials & Project Cost Breakdown

|   S.No    | Component Description               | Specifications / Model                             | Quantity | Unit Cost (₹) | Total Cost (₹) |
| :-------: | :---------------------------------- | :------------------------------------------------- | :------: | :-----------: | :------------: |
|     1     | Master Dual-Core MCU                | ESP32 DevKit V1 (30-Pin, WROOM-32)                 |    1     |      420      |      420       |
|     2     | Wireless Camera & Vision Module     | ESP32-CAM (AI-Thinker) + OV2640 2MP                |    1     |      580      |      580       |
|     3     | Dual H-Bridge Motor Driver          | L298N High-Power Driver Module                     |    1     |      180      |      180       |
|     4     | Geolocation & Positioning Receiver  | u-blox NEO-6M GPS with Ceramic Antenna             |    1     |      650      |      650       |
|     5     | DC Propulsion Motors & Wheels       | 3–6V TT Gear Motors with Rubber Wheels             |    4     |      85       |      340       |
|     6     | Distance Obstacle Sensor            | HC-SR04 Ultrasonic Transceiver                     |    1     |      95       |       95       |
|     7     | Infrared Proximity Sensors          | Active-Low IR Obstacle Avoidance Modules           |    2     |      45       |       90       |
|     8     | Environmental Sensor                | DHT11 Temperature & Humidity Sensor                |    1     |      110      |      110       |
|     9     | Rechargeable Power Array            | 3x 18650 Li-ion 3.7V 2600mAh Cells (3S)            |    3     |      160      |      480       |
|    10     | Li-ion Battery Enclosure & Wiring   | 3S 18650 Battery Holder with DC Jack               |    1     |      75       |       75       |
|    11     | Robotic Platform Frame              | 4WD Acrylic Dual-Deck Robotic Chassis              |    1     |      450      |      450       |
|    12     | Visual & Acoustic Alerts            | 5V Active Buzzer + High-Output LED Headlight Relay |    1     |      80       |       80       |
|    13     | Connecting Wires & Fasteners        | High-Grade Breadboard Jumpers, Spacers, Screws     |  1 Set   |      150      |      150       |
|    14     | Web Server & Dashboard Deployment   | Next.js 15, Tailwind CSS, Leaflet, Google Cloud    |    1     |  Open-Source  |      ₹ 0       |
| **TOTAL** | **Comprehensive Hardware BOM Cost** |                                                    |          |               | **₹ 4,850 /-** |

---

## 7. Signatures & Approvals

<br><br>

**Student Team Leader** &emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp; **Faculty Guide / Mentor** &emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp; **Head of Department**  
_(Mekesh R - 22ISR026)_ &emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp; _(Signature with Date)_ &emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp;&emsp; _(Signature with Seal)_
