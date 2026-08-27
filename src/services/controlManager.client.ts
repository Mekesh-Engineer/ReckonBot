'use client';

import { useControlStore } from '@/store/controlStore';
import { useVideoStore } from '@/store/videoStore';
import type { ControlManagerStatus, ControlCommand } from '@/shared/types';
import { aiService, type AIDetectionEvent } from './aiService';

class ControlManagerClient {
  private isInitialized = false;
  private autopilotInterval: NodeJS.Timeout | null = null;
  private statusPollInterval: NodeJS.Timeout | null = null;
  private lastDispatchedCmd: string | null = null;

  /**
   * Initializes client-side control subscriptions and autopilot watchdog.
   */
  public init(): void {
    if (this.isInitialized || typeof window === 'undefined') return;
    this.isInitialized = true;

    // 1. Initial Status Sync from REST Endpoint
    this.syncStatus();

    // 2. Periodic status synchronization (Every 3 seconds)
    this.statusPollInterval = setInterval(() => {
      this.syncStatus();
    }, 3000);

    // 3. Start autonomous perception loop for Automatic Mode
    this.startAutopilotLoop();
  }

  public destroy(): void {
    if (this.statusPollInterval) clearInterval(this.statusPollInterval);
    if (this.autopilotInterval) clearInterval(this.autopilotInterval);
    this.isInitialized = false;
  }

  /**
   * Fetches latest authoritative control status from the backend.
   */
  public async syncStatus(): Promise<ControlManagerStatus | null> {
    try {
      const res = await fetch('/api/bot1/control/status', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
      });

      if (!res.ok) return null;
      const status: ControlManagerStatus = await res.json();
      useControlStore.getState().updateFromRemoteStatus(status);
      return status;
    } catch {
      return null;
    }
  }

  /**
   * Autonomous AI Perception & Autopilot loop.
   * When in AUTOMATIC mode AND AI Detection is RUNNING, monitors recent vision events and issues navigation commands.
   */
  private startAutopilotLoop(): void {
    if (this.autopilotInterval) clearInterval(this.autopilotInterval);

    this.autopilotInterval = setInterval(async () => {
      const state = useControlStore.getState();
      const videoState = useVideoStore.getState();

      // Physical Autonomous Drive Interlock: Requires Mode == AUTOMATIC AND Detection == RUNNING
      if (state.mode !== 'AUTOMATIC' || state.isSwitchingMode || videoState.detectionState !== 'RUNNING') {
        this.lastDispatchedCmd = null;
        return;
      }

      try {
        const events = await aiService.getEvents(5);
        if (events && events.length > 0) {
          this.processAutopilotEvents(events);
        } else {
          // Normal cruising when path is clear
          useControlStore.getState().setAIAutopilotState({
            isEngaged: true,
            currentAction: 'CLEAR_PATH_CRUISING',
            hazardLevel: 'SAFE',
            latestDecision: 'Forward Path Clear — Maintaining Cruising Speed (PWM 180)',
            lastDecisionTimestamp: new Date().toLocaleTimeString(),
          });
        }
      } catch (err) {
        console.warn('[Autopilot Loop Notice]', err);
      }
    }, 600); // Autonomous evaluation loop
  }

  /**
   * Evaluates vision hazards and generates autonomous AI commands.
   */
  private processAutopilotEvents(events: AIDetectionEvent[]): void {
    const criticalEvent = events.find((e) => e.severity === 'critical' || e.estimatedDistanceM < 0.5);
    const warningEvent = events.find((e) => e.severity === 'warning' || (e.estimatedDistanceM >= 0.5 && e.estimatedDistanceM < 1.2));

    if (criticalEvent) {
      // Immediate emergency stop in automatic mode
      useControlStore.getState().setAIAutopilotState({
        isEngaged: true,
        currentAction: 'EMERGENCY_OBSTACLE_BRAKE',
        hazardLevel: 'CRITICAL',
        obstacleDistanceM: criticalEvent.estimatedDistanceM,
        latestDecision: `CRITICAL HAZARD: ${criticalEvent.label} at ${criticalEvent.estimatedDistanceM.toFixed(2)}m — Auto-Brake Engaged`,
        lastDecisionTimestamp: new Date().toLocaleTimeString(),
      });

      if (this.lastDispatchedCmd !== 'STOP') {
        this.lastDispatchedCmd = 'STOP';
        useControlStore.getState().dispatchCommand('STOP', 0, 'AI').catch(() => {});
      }
    } else if (warningEvent) {
      // Steer away or slow down
      const isLeft = warningEvent.bbox.x1 < 320;
      const steerCmd: ControlCommand = isLeft ? 'RIGHT' : 'LEFT';
      const actionText = `OBSTACLE: ${warningEvent.label} (${warningEvent.estimatedDistanceM.toFixed(1)}m ${isLeft ? 'Left' : 'Right'}) -> Steering ${steerCmd}`;

      useControlStore.getState().setAIAutopilotState({
        isEngaged: true,
        currentAction: 'AVOIDANCE_MANEUVER',
        hazardLevel: 'CAUTION',
        obstacleDistanceM: warningEvent.estimatedDistanceM,
        latestDecision: actionText,
        lastDecisionTimestamp: new Date().toLocaleTimeString(),
      });

      const cmdKey = `${steerCmd}-130`;
      if (this.lastDispatchedCmd !== cmdKey) {
        this.lastDispatchedCmd = cmdKey;
        useControlStore.getState().dispatchCommand(steerCmd, 130, 'AI').catch(() => {});
      }
    } else {
      useControlStore.getState().setAIAutopilotState({
        isEngaged: true,
        currentAction: 'AUTONOMOUS_CRUISE',
        hazardLevel: 'SAFE',
        obstacleDistanceM: null,
        latestDecision: 'Path Nominal — Forward Cruise (PWM 180)',
        lastDecisionTimestamp: new Date().toLocaleTimeString(),
      });
      this.lastDispatchedCmd = null;
    }
  }
}

export const controlManagerClient = new ControlManagerClient();
