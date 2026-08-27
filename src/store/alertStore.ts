'use client';

import { create } from 'zustand';

export type AlertSeverity = 'info' | 'warning' | 'critical' | 'success';

export interface Alert {
  id: string;
  severity: AlertSeverity;
  title: string;
  message: string;
  timestamp: string;
  autoDismissMs?: number;
}

interface AlertState {
  /** Active safety alarms and notifications */
  alerts: Alert[];

  /** Whether auto-brake has been triggered */
  isAutoBrakeActive: boolean;

  /** Rolling toast queue for transient notifications */
  toasts: Alert[];

  // Actions
  addAlert: (alert: Omit<Alert, 'id' | 'timestamp'>) => void;
  dismissAlert: (id: string) => void;
  setAutoBrake: (active: boolean) => void;
  addToast: (toast: Omit<Alert, 'id' | 'timestamp'>) => void;
  dismissToast: (id: string) => void;
  clearAll: () => void;
}

let alertCounter = 0;

export const useAlertStore = create<AlertState>((set) => ({
  alerts: [],
  isAutoBrakeActive: false,
  toasts: [],

  addAlert: (alert) => {
    const id = `alert-${++alertCounter}`;
    const newAlert: Alert = {
      ...alert,
      id,
      timestamp: new Date().toISOString(),
    };
    set((state) => ({ alerts: [newAlert, ...state.alerts].slice(0, 100) }));
  },

  dismissAlert: (id) =>
    set((state) => ({ alerts: state.alerts.filter((a) => a.id !== id) })),

  setAutoBrake: (active) => set({ isAutoBrakeActive: active }),

  addToast: (toast) => {
    const id = `toast-${++alertCounter}`;
    const newToast: Alert = {
      ...toast,
      id,
      timestamp: new Date().toISOString(),
      autoDismissMs: toast.autoDismissMs ?? 5000,
    };
    set((state) => ({ toasts: [...state.toasts, newToast].slice(-5) }));
  },

  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  clearAll: () => set({ alerts: [], toasts: [], isAutoBrakeActive: false }),
}));
