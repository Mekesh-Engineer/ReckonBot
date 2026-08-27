import { logger } from '../utils/logger.js';

/**
 * Telemetry data snapshot received from the ESP32 DevKit (500ms intervals).
 */
export interface TelemetrySnapshot {
  /** Unique robot identifier */
  botId: string;
  /** ISO 8601 timestamp of when this snapshot was received */
  timestamp: string;

  // GPS
  gps: {
    latitude: number;
    longitude: number;
    altitude: number;
    speedKmh: number;
    satellites: number;
    hdop: number;
    hasFix: boolean;
  };

  // Motors
  motors: {
    leftPWM: number;   // 0–255
    rightPWM: number;  // 0–255
    direction: string; // FORWARD, BACKWARD, LEFT, RIGHT, STOP, PIVOT_LEFT, PIVOT_RIGHT
  };

  // Ultrasonic
  ultrasonic: {
    distanceCm: number;
    isObstacleDetected: boolean;
  };

  // Infrared Proximity (4 channels)
  ir: {
    frontLeft: boolean;
    frontRight: boolean;
    rearLeft: boolean;
    rearRight: boolean;
  };

  // Environmental
  environment: {
    temperatureC: number;
    humidityPercent: number;
  };

  // Battery
  battery: {
    voltageV: number;
    percentEstimate: number;
  };

  // Geofence
  geofence: {
    insideRestrictedZone: boolean;
    nearestZoneName: string;
    distanceToZoneM: number;
    isHornBlocked: boolean;
  };

  // System
  system: {
    uptimeMs: number;
    freeHeapBytes: number;
    wifiRssiDbm: number;
  };
}

/**
 * Thread-safe in-memory TelemetryStore.
 *
 * Stores the latest vehicle telemetry snapshot and maintains
 * a rolling circular buffer of the last 50 samples for historical queries.
 */
class TelemetryStoreService {
  private latest: TelemetrySnapshot | null = null;
  private buffer: TelemetrySnapshot[] = [];
  private readonly maxBufferSize = 50;

  /**
   * Ingest a new telemetry snapshot from the ESP32 DevKit.
   * Updates the latest snapshot and appends to the rolling buffer.
   */
  ingest(snapshot: TelemetrySnapshot): void {
    this.latest = snapshot;
    this.buffer.push(snapshot);

    if (this.buffer.length > this.maxBufferSize) {
      this.buffer.shift();
    }

    logger.debug(
      {
        botId: snapshot.botId,
        lat: snapshot.gps.latitude.toFixed(6),
        lon: snapshot.gps.longitude.toFixed(6),
        ultrasonicCm: snapshot.ultrasonic.distanceCm,
        leftPWM: snapshot.motors.leftPWM,
        rightPWM: snapshot.motors.rightPWM,
      },
      'Telemetry ingested',
    );
  }

  /**
   * Get the most recent telemetry snapshot, or null if none received yet.
   */
  getLatest(): TelemetrySnapshot | null {
    return this.latest;
  }

  /**
   * Get the entire rolling buffer (up to 50 most recent snapshots).
   */
  getBuffer(): TelemetrySnapshot[] {
    return [...this.buffer];
  }

  /**
   * Get the count of snapshots currently in the buffer.
   */
  getBufferSize(): number {
    return this.buffer.length;
  }

  /**
   * Flush the entire buffer and reset latest snapshot.
   * Used during testing or system resets.
   */
  flush(): void {
    this.latest = null;
    this.buffer = [];
    logger.info('TelemetryStore flushed');
  }
}

/** Singleton instance */
export const telemetryStore = new TelemetryStoreService();
