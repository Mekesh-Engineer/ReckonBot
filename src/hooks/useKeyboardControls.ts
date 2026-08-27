'use client';

import { useEffect, useCallback, useRef } from 'react';
import type { ControlCommand } from '@/shared/types';

interface UseKeyboardControlsOptions {
  onCommand: (command: ControlCommand, pwm?: number) => void;
  disabled?: boolean;
  activePwm?: number;
}

/**
 * Custom React hook attaching global keyboard bindings for teleoperation.
 * Supports:
 * - 'W' / 'ArrowUp' -> FORWARD
 * - 'S' / 'ArrowDown' -> BACKWARD
 * - 'A' / 'ArrowLeft' -> LEFT
 * - 'D' / 'ArrowRight' -> RIGHT
 * - 'Q' -> PIVOT_LEFT
 * - 'E' -> PIVOT_RIGHT
 * - ' ' (Space) -> STOP
 * - 'H' -> HORN_TRIGGER
 */
export function useKeyboardControls({
  onCommand,
  disabled = false,
  activePwm = 200,
}: UseKeyboardControlsOptions) {
  const activeKeyRef = useRef<string | null>(null);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (disabled || e.repeat) return;

      // Ignore input if user is typing in an input field or textarea
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      let cmd: ControlCommand | null = null;

      switch (key) {
        case 'w':
        case 'arrowup':
          e.preventDefault();
          cmd = 'FORWARD';
          break;
        case 's':
        case 'arrowdown':
          e.preventDefault();
          cmd = 'BACKWARD';
          break;
        case 'a':
        case 'arrowleft':
          e.preventDefault();
          cmd = 'LEFT';
          break;
        case 'd':
        case 'arrowright':
          e.preventDefault();
          cmd = 'RIGHT';
          break;
        case 'q':
          e.preventDefault();
          cmd = 'PIVOT_LEFT';
          break;
        case 'e':
          e.preventDefault();
          cmd = 'PIVOT_RIGHT';
          break;
        case ' ':
          e.preventDefault();
          cmd = 'STOP';
          break;
        case 'h':
          e.preventDefault();
          cmd = 'HORN_TRIGGER';
          break;
        default:
          return;
      }

      if (cmd) {
        activeKeyRef.current = key;
        onCommand(cmd, cmd === 'STOP' ? 0 : activePwm);
      }
    },
    [disabled, onCommand, activePwm]
  );

  const handleKeyUp = useCallback(
    (e: KeyboardEvent) => {
      if (disabled) return;
      const key = e.key.toLowerCase();

      // If the released key matches the currently active directional key, send STOP
      if (
        activeKeyRef.current === key ||
        (key === 'arrowup' && activeKeyRef.current === 'w') ||
        (key === 'arrowdown' && activeKeyRef.current === 's') ||
        (key === 'arrowleft' && activeKeyRef.current === 'a') ||
        (key === 'arrowright' && activeKeyRef.current === 'd')
      ) {
        activeKeyRef.current = null;
        onCommand('STOP', 0);
      }
    },
    [disabled, onCommand]
  );

  // Safety: send STOP if window loses focus
  const handleBlur = useCallback(() => {
    if (activeKeyRef.current) {
      activeKeyRef.current = null;
      onCommand('STOP', 0);
    }
  }, [onCommand]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [handleKeyDown, handleKeyUp, handleBlur]);
}

