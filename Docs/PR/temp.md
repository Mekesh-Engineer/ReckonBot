# 🤖 RECKONBOT — POSTER 1: COMPLETE SYSTEM OVERVIEW
## **ReckonBot: An Edge-Cloud Teleoperated Ground Robot with AI-Powered Visual Perception and Low-Latency IoT Telemetry**

---

### 📌 Poster Header & Metadata
* **Conference / Expo:** Engineering Design & Research Expo 2026
* **Track:** Robotics, Embedded IoT & Applied Computer Vision
* **Authors:** [Author Names / e.g., Harish G, Mekeshkumar M, Padmesh S]
* **Institution:** [Institution Name / e.g., Kongu Engineering College, Perundurai - 638052]
* **Faculty Advisor / Mentor:** [Mentor Name / e.g., Dr. M. Sivachitra, Professor, Dept. of EEE]

---

## 1. Introduction & Background
* **Autonomous Mobile Robots (AMRs)** and unmanned ground vehicles (UGVs) are revolutionizing internal logistics, automated package handling, and perimeter security.
* Conventional inspection systems rely on manual monitoring or static cameras with limited coverage and no physical interactivity.
* **ReckonBot** is an integrated cyber-physical vehicle platform combining embedded microcontrollers (**ESP32**), edge deep learning (**YOLOv8**), and an interactive **Web Mission Control Cockpit** over a bidirectional **Socket.IO** telemetry pipeline.

```
┌─────────────────────────────────────────────────────────────────────────┐
│                           CORE VALUE PROPOSITION                        │
│   Real-Time AI Vision  +  Modular ESP32 Hardware  +  Cloud Telemetry   │
│   (Damage Detection)       (Low-Cost & Agile)        (Sub-50ms Control) │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Problem Statement
* **Manual Inspection Bottlenecks:** Visual parcel sorting and damage identification in high-volume warehouses are labor-intensive, slow, and error-prone.
* **Class Imbalance in Cargo Defect Detection:** Damaged goods occur infrequently in real-world environments, creating extreme class imbalance for computer vision models.
* **Latency & Communication Reliability:** Remote teleoperation over standard HTTP polling introduces unacceptable latency ($>300\text{ ms}$), causing delayed collision response.
* **System Fragmentation:** Lack of cohesive architectures linking low-power microcontrollers, high-speed neural inference, and cloud-accessible dashboards.

---

## 3. Project Objectives
1. **Develop an Agile Mobile Robot:** Design a multi-wheel differential drive robotic chassis powered by an ESP32 microcontroller.
2. **Train AI Defect Classifier:** Build and validate a YOLO model targeting `box` and `damaged_box` classes with synthetic data expansion.
3. **Establish Low-Latency Pipeline:** Deploy a bi-directional WebSocket / Socket.IO link for sub-50ms telemetry and command dispatch.
4. **Implement Interactive Web Cockpit:** Build a responsive Next.js/React mission control interface with live video and telemetry HUD.
5. **Dual-Tier Safety Architecture:** Integrate physical ultrasonic proximity failsafes with vision-based AI emergency stopping.

---

## 4. End-to-End System Architecture

```
                                  RECKONBOT MASTER ARCHITECTURE
 ┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
 │                                                                                                  │
 │   ┌───────────────────────────┐                       ┌──────────────────────────────────────┐   │
 │   │     ROBOTIC HARDWARE      │                       │        WEB MISSION CONTROL           │   │
 │   │  ┌─────────────────────┐  │   MJPEG Video Feed    │  ┌────────────────────────────────┐  │   │
 │   │  │   ESP32-CAM Node    │──┼───────────────────────┼─►│  Live Stream + HUD Overlays    │  │   │
 │   │  └─────────────────────┘  │                       │  └────────────────────────────────┘  │   │
 │   │                           │                       │  ┌────────────────────────────────┐  │   │
 │   │  ┌─────────────────────┐  │  10Hz Telemetry Stream│  │  Virtual Joystick & Controls   │  │   │
 │   │  │  ESP32 Drive MCU    │◄─┼───────────────────────┼──│  (Keyboard W/A/S/D + D-Pad)    │  │   │
 │   │  │  (FreeRTOS Tasks)   │  │  Bi-Directional Socket│  └────────────────────────────────┘  │   │
 │   │  └──────────┬──────────┘  │                       │  ┌────────────────────────────────┐  │   │
 │   │             │             │                       │  │  Digital Twin & Status Gauges  │  │   │
 │   │    ┌────────┴────────┐    │                       │  └────────────────────────────────┘  │   │
 │   │    │ Motor Driver    │    │                       └──────────────────┬───────────────────┘   │
 │   │    │ DC Motors       │    │                                          │                       │
 │   │    │ Sonar / Sensors │    │                                          │ WebRTC / REST         │
 │   │    └─────────────────┘    │                                          ▼                       │
 │   └───────────────────────────┘                       ┌──────────────────────────────────────┐   │
 │                                                       │       AI PERCEPTION MICROSERVICE     │   │
 │                                                       │  ┌────────────────────────────────┐  │   │
 │                                                       │  │  FastAPI + PyTorch / YOLOv8    │  │   │
 │                                                       │  │  - `box` vs `damaged_box`      │  │   │
 │                                                       │  │  - Monocular Depth Calculation │  │   │
 │                                                       │  │  - Visual Bounding Boxes & HUD │  │   │
 │                                                       │  └────────────────────────────────┘  │   │
 │                                                       └──────────────────────────────────────┘   │
 └──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

> **🖼️ Diagram Suggestion (Figure 1):** Place a 3D isometric full-system block diagram in the center of the poster showing the physical robot, cloud/gateway server, AI inference engine, and client laptop/tablet.

---

## 5. Major Subsystems & Components

### A. Embedded Hardware & Robotics Subsystem
* **Processor:** ESP32 Dual-Core Xtensa LX6 @ 240MHz running concurrent FreeRTOS tasks.
* **Camera Vision:** ESP32-CAM OV2640 optical node streaming $640\times480$ MJPEG video.
* **Drive Actuation:** 4-Channel DC Geared Motors driven by an H-Bridge motor driver with PWM speed regulation.
* **Safety Sensors:** HC-SR04 Ultrasonic Sonar (hardware auto-brake trigger at $<20\text{ cm}$) + multi-zone IR proximity sensors.

### B. AI Perception & Computer Vision Subsystem
* **Model:** Deep convolutional object detector (YOLO architecture) optimized for edge deployment.
* **Classes:** `box` (intact packaging) and `damaged_box` (torn/crushed/ruptured containers).
* **Synthetic Augmentation:** Multi-scale geometric and photometric perturbations to balance dataset defects.
* **Inference Pipeline:** Sub-50ms inference server streaming real-time bounding boxes and classification tags.

### C. Communication & WebSocket Subsystem
* **Protocol:** Full-duplex Socket.IO / WebSocket running over IEEE 802.11 b/g/n Wi-Fi.
* **Heartbeat & Failsafe:** 1000ms watchdog dead-man timer; motors automatically shut down if connection drops.
* **Telemetry Data:** 10Hz transmission of battery voltage, motor PWM, ultrasonic distance, and Wi-Fi RSSI.

### D. Web Application Mission Control Subsystem
* **Stack:** Next.js / React 19, TypeScript, TailwindCSS, HTML5 Canvas, Zustand state store.
* **Features:** Dual-source video switcher, interactive touch joystick, telemetry meters, and live alerts.

---

## 6. Applications & Operational Use Cases

| Application Domain | Operational Workflow | Key Benefit |
| :--- | :--- | :--- |
| **Warehouse Parcel Audit** | Robot navigates aisles, scanning cartons on conveyor belts or pallet racks. | Automated defect identification without manual handling. |
| **Hazardous Area Inspection** | Teleoperated exploration of chemical, industrial, or structurally damaged zones. | Operator safety via remote real-time telepresence. |
| **Last-Mile Delivery Sorting** | Automated triage of intake packages before loading onto dispatch vehicles. | Immediate logging of damaged supplier shipments. |
| **Smart Campus Reconnaissance** | Perimeter patrolling with obstacle avoidance and geofenced speed control. | Continuous security surveillance with remote intervention. |

---

## 7. Performance Benchmarks & Results Summary

| Evaluation Category | Target Benchmark | Measured / Experimental Status |
| :--- | :---: | :---: |
| **Object Detection Accuracy** | $> 90.0\%$ | **[Accuracy % / DATA]** |
| **Damage Classification Recall** | $> 88.0\%$ | **[Recall % / DATA]** |
| **Mean Average Precision (mAP@50)** | $> 0.90$ | **[mAP@50 / DATA]** |
| **AI Inference Throughput** | $\ge 25\text{ FPS}$ | **[Inference FPS / DATA]** |
| **WebSocket Command Latency** | $< 50\text{ ms}$ | **[Telemetry Latency ms / DATA]** |
| **Emergency Braking Distance** | $< 20\text{ cm}$ | **[Stopping Dist cm / DATA]** |
| **Telemetry Refresh Rate** | $10\text{ Hz}$ | **10 Hz Real-Time** |

> *Note: Metrics denoted with `[DATA]` represent empirical parameters undergoing experimental bench testing.*

---

## 8. Advantages & Limitations

### 🌟 Key Advantages
* **Unified Cyber-Physical Architecture:** Seamless end-to-end integration from low-level GPIO to high-level cloud dashboard.
* **Cost-Effective Design:** Built using accessible COTS hardware (ESP32) paired with scalable server-side AI.
* **Robust Defect Sensitivity:** Dedicated synthetic augmentation prevents damaged package misclassification.
* **Zero-Lag Teleoperation:** Sub-second bidirectional WebSocket feedback eliminates operator disorientation.

### ⚠️ Research Limitations
* **Network Connectivity Dependency:** Requires an active Wi-Fi / local intranet link for full-duplex video and teleoperation.
* **Ambient Illumination Sensitivity:** Severe low-light or backlight conditions degrade monocular camera detection confidence.
* **Microcontroller Processing Cap:** Deep learning models must run on an auxiliary edge server/GPU rather than directly on-chip.

---

## 9. Future Scope & Scalability
* **LiDAR SLAM & Autonomous Navigation:** Incorporating 2D/3D LiDAR for automated obstacle mapping and waypoint routing.
* **On-Chip NPU Edge Inference:** Transitioning to neural compute modules (e.g., ESP32-S3 / K210 / Jetson Orin Nano).
* **Multi-Robot Swarm Coordination:** Centralized mission control managing multiple inspection rovers simultaneously.
* **Automated Cloud Defect Logging:** Syncing defect snapshots directly to cloud databases (Firebase / AWS S3) with timestamped GPS logs.

---

## 10. Conclusion
* **ReckonBot** establishes a scalable, modular framework for intelligent autonomous and teleoperated ground robotics.
* Combining **YOLO object detection** with an **ESP32 IoT telemetry stack** delivers real-time damage inspection at a fraction of industrial system costs.
* The system validates the feasibility of cloud-assisted edge robotics for next-generation smart warehousing, logistics quality control, and remote inspection.

---

## 11. References
1. G. Jocher, A. Chaurasia, and J. Qiu, *"Ultralytics YOLOv8 Architecture and Real-Time Object Detection,"* 2023.
2. Espressif Systems, *"ESP32 Technical Reference Manual (v4.5),"* Espressif Documentation, 2023.
3. C. Shorten and T. M. Khoshgoftaar, *"A survey on Image Data Augmentation for Deep Learning,"* *Journal of Big Data*, vol. 6, no. 1, pp. 1–48, 2019.
4. M. Quigley et al., *"ROS: an open-source Robot Operating System,"* in *ICRA Workshop on Open Source Software*, 2009.
