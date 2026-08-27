'use client';

import React, { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';

interface ProvidersProps {
  children: React.ReactNode;
}

/**
 * Synchronizes Zustand theme state with document root class and data-mode attribute.
 */
function ThemeSync() {
  const theme = useAuthStore((state) => state.theme);

  useEffect(() => {
    const root = document.documentElement;
    const updateTheme = () => {
      let isDark = theme === 'dark';
      if (theme === 'auto') {
        isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      }

      if (isDark) {
        root.classList.add('dark');
        root.classList.remove('light');
        root.setAttribute('data-mode', 'dark');
      } else {
        root.classList.add('light');
        root.classList.remove('dark');
        root.setAttribute('data-mode', 'light');
      }
    };

    updateTheme();

    if (theme === 'auto') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const listener = () => updateTheme();
      mediaQuery.addEventListener('change', listener);
      return () => mediaQuery.removeEventListener('change', listener);
    }
  }, [theme]);

  return null;
}

/**
 * Root providers wrapper.
 * Wraps the application with global theme and state synchronizers.
 */
export function Providers({ children }: ProvidersProps) {
  return (
    <>
      <ThemeSync />
      {children}
    </>
  );
}
