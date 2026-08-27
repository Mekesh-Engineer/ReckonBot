'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'operator' | 'viewer';
  avatarUrl?: string;
}

interface AuthState {
  isAuthenticated: boolean;
  user: AdminUser | null;
  selectedRobotId: string;
  selectedTeam: string;
  theme: 'dark' | 'light' | 'auto';
  isSearchOpen: boolean;
  isSidebarOpenMobile: boolean;

  // Actions
  login: (email: string, name?: string, avatarUrl?: string, role?: 'admin' | 'operator' | 'viewer', uid?: string) => void;
  logout: () => void;
  setSelectedRobotId: (robotId: string) => void;
  setSelectedTeam: (team: string) => void;
  setTheme: (theme: 'dark' | 'light' | 'auto') => void;
  setSearchOpen: (open: boolean) => void;
  toggleSidebarMobile: () => void;
  setSidebarMobile: (open: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      isAuthenticated: false,
      user: null,
      selectedRobotId: 'BOT_01',
      selectedTeam: 'Field Robotics Ops',
      theme: 'dark',
      isSearchOpen: false,
      isSidebarOpenMobile: false,

      login: (email: string, name = 'Admin Controller', avatarUrl?: string, role: 'admin' | 'operator' | 'viewer' = 'admin', uid?: string) => {
        set({
          isAuthenticated: true,
          user: {
            id: uid || `usr-${Date.now()}`,
            name,
            email,
            role,
            avatarUrl: avatarUrl || 'https://images.unsplash.com/photo-1659482633369-9fe69af50bfb?ixlib=rb-4.0.3&auto=format&fit=facearea&facepad=3&w=320&h=320&q=80',
          },
        });
      },

      logout: () => {
        set({
          isAuthenticated: false,
          user: null,
        });
      },

      setSelectedRobotId: (robotId) => set({ selectedRobotId: robotId }),
      setSelectedTeam: (team) => set({ selectedTeam: team }),
      setTheme: (theme) => set({ theme }),
      setSearchOpen: (open) => set({ isSearchOpen: open }),
      toggleSidebarMobile: () => set((state) => ({ isSidebarOpenMobile: !state.isSidebarOpenMobile })),
      setSidebarMobile: (open) => set({ isSidebarOpenMobile: open }),
    }),
    {
      name: 'reckonbot-auth-storage',
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        user: state.user,
        selectedRobotId: state.selectedRobotId,
        selectedTeam: state.selectedTeam,
        theme: state.theme,
      }),
    }
  )
);
