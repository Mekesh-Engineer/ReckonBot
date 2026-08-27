'use client';

import { useEffect, useRef } from 'react';
import { useSystemStore } from '@/store/systemStore';
import { useAlertStore } from '@/store/alertStore';
import { useAuthStore } from '@/store/authStore';
import { telemetryClient } from '@/services/telemetryClient.service';
import type { TelemetrySnapshot } from '@/shared/types';

/**
 * Real-Time Hardware Bot Telemetry Hook.
 * Connects directly to the live hardware gateway (Socket.IO).
 * Pure live data with zero mock generation.
 */
export function useTelemetry() {
  const { setTelemetry, setConnectionStatus, setDeviceOnline } = useSystemStore();
  const { setAutoBrake, addToast } = useAlertStore();
  const { selectedRobotId } = useAuthStore();
  const lastAlertTimestamp = useRef<number>(0);

  useEffect(() => {
    let fallbackInterval: NodeJS.Timeout | null = null;
    let isMounted = true;

    const processTelemetry = (snapshot: TelemetrySnapshot) => {
      if (!isMounted || !snapshot?.botId) return;
      setTelemetry(snapshot);
      setConnectionStatus('connected');
      setDeviceOnline(true);

      // Evaluate Emergency Braking condition
      const isObstacle =
        snapshot.ultrasonic.distanceCm < 20 ||
        (snapshot.motors.leftPWM === 0 && snapshot.ultrasonic.isObstacleDetected);
      setAutoBrake(isObstacle);

      // Rate-limited safety toast dispatching
      const now = Date.now();
      if (now - lastAlertTimestamp.current > 4000) {
        if (isObstacle) {
          addToast({
            title: 'CRITICAL: Ultrasonic Obstacle (<20cm)',
            message: `Auto-brake triggered at ${snapshot.ultrasonic.distanceCm}cm distance.`,
            severity: 'critical',
          });
          lastAlertTimestamp.current = now;
        } else if (snapshot.geofence.insideRestrictedZone) {
          addToast({
            title: 'GEOFENCE ALERT: Inside Restricted Zone',
            message: `Vehicle entered ${snapshot.geofence.nearestZoneName}. PWM clamped to 100 max.`,
            severity: 'warning',
          });
          lastAlertTimestamp.current = now;
        } else if (snapshot.battery.percentEstimate < 20 && snapshot.battery.percentEstimate > 0) {
          addToast({
            title: 'BATTERY WARNING: Low Charge',
            message: `State of charge is at ${snapshot.battery.percentEstimate}% (${snapshot.battery.voltageV.toFixed(1)}V). Return to North Depot.`,
            severity: 'warning',
          });
          lastAlertTimestamp.current = now;
        }
      }
    };

    // 1. Connect Socket.IO
    telemetryClient.connect();
    const unsubTelemetry = telemetryClient.subscribe(processTelemetry);
    const unsubStatus = telemetryClient.onStatusChange((status) => {
      if (!isMounted) return;
      setConnectionStatus(status);
      setDeviceOnline(status === 'connected');
    });

    // 2. Periodic REST Poll fallback for status verification
    fallbackInterval = setInterval(async () => {
      if (!isMounted) return;
      try {
        const res = await fetch('/api/bot1/latest', { cache: 'no-store' });
        if (res.status === 200) {
          const data = await res.json();
          if (data?.connected && data?.botId) {
            processTelemetry(data as TelemetrySnapshot);
          } else if (telemetryClient.status !== 'connected') {
            setConnectionStatus('disconnected');
            setDeviceOnline(false);
          }
        } else if (telemetryClient.status !== 'connected') {
          setConnectionStatus('disconnected');
          setDeviceOnline(false);
        }
      } catch {
        if (telemetryClient.status !== 'connected') {
          setConnectionStatus('disconnected');
          setDeviceOnline(false);
        }
      }
    }, 3000);

    return () => {
      isMounted = false;
      unsubTelemetry();
      unsubStatus();
      if (fallbackInterval) {
        clearInterval(fallbackInterval);
      }
    };
  }, [selectedRobotId, setTelemetry, setConnectionStatus, setDeviceOnline, setAutoBrake, addToast]);
}
