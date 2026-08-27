# 01. Public Pages Specification

## 1. Executive Summary

This document specifies the technical design, UI/UX layout, components, and data requirements for the public-facing pages of the **ReckonBot V2X** web application:
- **Public Landing & Product Showcase (`/`)**
- **Operator / Admin Login (`/auth/login`)**
- **Password Recovery & Reset (`/auth/reset`)**

---

## 2. Public Landing & Product Showcase (`/`)

### 2.1 Purpose & Target Audience
Introduces visitors, prospective operators, and engineers to the ReckonBot V2X platform, demonstrating its core capabilities (GPS geofencing, dual-node architecture, multi-tiered obstacle avoidance, and AI vision) through interactive widgets and animated telemetry simulations.

### 2.2 UI Component Hierarchy
```text
LandingPage (app/page.tsx)
├── HeroSection
│   ├── Headline & Mission Statement ("Autonomous GPS-Aware Robotics & Edge AI Perception")
│   ├── CallToActions (Primary: "Open Operator Cockpit", Secondary: "Explore Architecture")
│   └── LivePreviewCard (Mocked HUD showing motor gauges & simulated camera stream)
├── CoreFeaturesGrid
│   ├── GeofencingFeatureCard (Haversine math, auto speed throttling 255 -> 100 PWM)
│   ├── VisionPerceptionCard (YOLOv8 obstacle & living-person detection, monocular depth)
│   ├── MultiTierSafetyCard (Ultrasonic 20cm auto-braking + 4x IR proximity)
│   └── DualNodeArchitectureCard (ESP32 DevKit + ESP32-CAM decoupled processing)
├── InteractiveSimulatorWidget
│   ├── SimulatedGeofenceMap (Drag vehicle into campus quiet zone to trigger speed drop)
│   └── AudioSuppressionDemo (Demonstrates quiet-zone horn blocking & 3-beep warning)
├── TechSpecsTable (Master hardware, firmware, backend, AI & web specifications)
└── FooterCTA (Login button & GitHub repository link)
```

---

## 3. Operator Authentication (`/auth/login`)

### 3.1 Purpose & Security
Provides secure access for authenticated operators, supervisors, admins, and superadmins using Firebase Authentication. Enforces rate-limiting and redirects to the appropriate role-based landing view upon successful verification.

### 3.2 UI Component Hierarchy
```text
LoginPage (app/auth/login/page.tsx)
└── AuthCardContainer (Glassmorphism card)
    ├── BrandHeader (ReckonBot V2X Logo & Title)
    ├── LoginForm (components/auth/LoginForm.tsx)
    │   ├── EmailInputField (Validated with Zod)
    │   ├── PasswordInputField (Toggleable visibility)
    │   ├── RememberMeCheckbox
    │   ├── SubmitButton (With loading spinner state)
    │   └── ForgotPasswordLink (Routes to /auth/reset)
    └── SecurityNotice ("Authorized Personnel Only — 256-Bit Encrypted Session")
```

---

## 4. Password Recovery (`/auth/reset`)

### 4.1 Purpose
Enables operators and admins to trigger password reset emails via the Firebase Auth recovery pipeline.

### 4.2 UI Component Hierarchy
```text
ResetPasswordPage (app/auth/reset/page.tsx)
└── ResetCardContainer
    ├── BackToLoginLink (Arrow icon + "Return to sign in")
    ├── Title & Instructions
    ├── PasswordResetForm (components/auth/PasswordResetForm.tsx)
    │   ├── EmailInputField
    │   └── DispatchResetEmailButton
    └── SuccessBanner (Rendered upon successful Firebase dispatch)
```
