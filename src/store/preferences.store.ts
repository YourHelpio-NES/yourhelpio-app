import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Language = 'uk' | 'en';

interface Preferences {
  theme: 'light' | 'dark';
  setTheme: (theme: Preferences['theme']) => void;
  language: Language;
  setLanguage: (language: Language) => void;
}

export const usePreferences = create<Preferences>()(
  persist(
    (set) => ({
      theme: 'light',
      setTheme: (theme) => set({ theme }),
      language: 'uk',
      setLanguage: (language) => set({ language }),
    }),
    {
      name: 'yourhelpio-preferences',
    }
  )
);
