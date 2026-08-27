# 18. Database Architecture

## 1. Executive Summary

This document specifies the database schemas, entity-relationship models, time-series telemetry storage, audit event persistence, and data retention policies for the **ReckonBot V2X** mobile robotics platform.

While real-time vehicle teleoperation is supported via in-memory caching (`TelemetryStore`), persistent database storage is utilized for user credentials, geofence zone definitions, telemetry history, and safety incident audit trails.

---

## 2. Entity-Relationship Data Model

```text
┌────────────────────────┐           1:N           ┌────────────────────────┐
│         users          │ ───────────────────────► │    teleoperation_logs  │
│ - id (PK, UUID)        │                          │ - id (PK, UUID)        │
│ - username (VARCHAR)   │                          │ - operator_id (FK)     │
│ - password_hash (TEXT) │                          │ - command (VARCHAR)    │
│ - role (VARCHAR)       │                          │ - timestamp (TIMESTAMP)│
└────────────────────────┘                          └────────────────────────┘

┌────────────────────────┐           1:N           ┌────────────────────────┐
│     geofence_zones     │ ───────────────────────► │    incident_events     │
│ - id (PK, INT)         │                          │ - id (PK, UUID)        │
│ - name (VARCHAR)       │                          │ - zone_id (FK, NULL)   │
│ - latitude (FLOAT8)    │                          │ - event_type (VARCHAR) │
│ - longitude (FLOAT8)   │                          │ - details_json (JSONB) │
│ - radius_meters (FLOAT)│                          │ - timestamp (TIMESTAMP)│
│ - max_speed_pwm (INT)  │                          └────────────────────────┘
└────────────────────────┘

┌───────────────────────────────────────────────────┐
│               telemetry_time_series               │
│ - timestamp (TIMESTAMPTZ, Composite PK)           │
│ - bot_id (VARCHAR, Composite PK)                  │
│ - latitude (FLOAT8), longitude (FLOAT8)           │
│ - left_pwm (INT), right_pwm (INT)                 │
│ - ultrasonic_cm (FLOAT), inside_zone (BOOLEAN)    │
│ - temp_c (FLOAT), humidity_pct (FLOAT)            │
└───────────────────────────────────────────────────┘
```

---

## 3. Detailed Schema Specifications (PostgreSQL / SQLite)

### 3.1 Geofence Zones Table (`geofence_zones`)
```sql
CREATE TABLE geofence_zones (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    radius_meters REAL NOT NULL DEFAULT 15.0,
    max_speed_pwm INTEGER NOT NULL DEFAULT 100,
    horn_allowed BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

### 3.2 Safety Incident Events Table (`incident_events`)
```sql
CREATE TABLE incident_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    bot_id VARCHAR(50) NOT NULL DEFAULT 'bot1',
    zone_id INTEGER REFERENCES geofence_zones(id),
    event_type VARCHAR(50) NOT NULL, -- 'AUTO_BRAKE_ULTRASONIC', 'AI_COLLISION_STOP', 'ZONE_ENTRY', 'ZONE_EXIT', 'HORN_BLOCKED'
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    details_json JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_incidents_timestamp ON incident_events(created_at DESC);
CREATE INDEX idx_incidents_type ON incident_events(event_type);
```

### 3.3 Telemetry Time-Series Table (`telemetry_time_series`)
```sql
CREATE TABLE telemetry_time_series (
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    bot_id VARCHAR(50) NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    left_pwm SMALLINT NOT NULL,
    right_pwm SMALLINT NOT NULL,
    ultrasonic_cm REAL,
    inside_zone BOOLEAN NOT NULL,
    temperature_c REAL,
    humidity_pct REAL,
    PRIMARY KEY (timestamp, bot_id)
);
```

---

## 4. Data Retention & Archival Policies

1. **High-Frequency Telemetry (500ms intervals)**: Retained in full resolution for **7 days**, then aggregated to 1-minute averages or purged to conserve storage.
2. **Safety Incident Records**: Retained indefinitely (minimum **12 months**) for compliance, post-mortem analysis, and safety auditing.
3. **Automated Daily Backups**: Database snapshots are executed daily at `02:00 UTC` and stored in redundant cold storage.

---

## 5. Related Documentation

- [15_Backend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/15_Backend_Architecture.md) — Telemetry persistence.
- [16_API_Contract.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/16_API_Contract.md) — Telemetry ingestion endpoints.
- [19_Authentication_and_Authorization.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/19_Authentication_and_Authorization.md) — User table auth.
- [29_Monitoring_and_Logging.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/29_Monitoring_and_Logging.md) — Incident logging and monitoring.
