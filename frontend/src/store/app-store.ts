import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppMode, Language, ProfileResponse, ThemeMode } from '../types/api';

interface AppState {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  token: string | null;
  setToken: (token: string | null) => void;
  logout: () => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  language: Language;
  setLanguage: (language: Language) => void;
  notificationsEnabled: boolean;
  toggleNotifications: () => void;
  profile: ProfileResponse | null;
  setProfile: (profile: ProfileResponse | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      mode: 'individual',
      setMode: (mode) => set({ mode }),
      token: null,
      setToken: (token) => set({ token }),
      logout: () =>
        set({
          token: null,
          profile: null,
          mode: 'individual',
        }),
      theme: 'light',
      setTheme: (theme) => set({ theme }),
      language: 'TR',
      setLanguage: (language) => set({ language }),
      notificationsEnabled: true,
      toggleNotifications: () =>
        set((state) => ({
          notificationsEnabled: !state.notificationsEnabled,
        })),
      profile: null,
      setProfile: (profile) => set({ profile }),
    }),
    {
      name: 'social-mobile-store',
      partialize: (state) => ({
        mode: state.mode,
        token: state.token,
        theme: state.theme,
        language: state.language,
        notificationsEnabled: state.notificationsEnabled,
      }),
    },
  ),
);
