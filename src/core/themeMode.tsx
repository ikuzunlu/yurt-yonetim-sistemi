import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

import { readJson, writeJson } from './storage';

/** Kullanıcının tema tercihi: telefonun ayarını izle, ya da hep açık / hep koyu. */
export type ThemeMode = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'theme-mode';

interface ThemeModeValue {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  /** Ekranda gerçekten kullanılan tema */
  scheme: 'light' | 'dark';
}

const ThemeModeContext = createContext<ThemeModeValue | null>(null);

/**
 * NFR-09: açık/koyu mod. Tercih cihazda saklanır, uygulama yeniden açıldığında hatırlanır.
 * Telefonda ayrıca Appearance.setColorScheme ile klavye, uyarı pencereleri gibi sistem
 * parçaları da seçilen temaya geçer.
 */
export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    readJson<ThemeMode>(STORAGE_KEY, 'system').then(setModeState);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' && typeof Appearance.setColorScheme === 'function') {
      Appearance.setColorScheme(mode === 'system' ? 'unspecified' : mode);
    }
  }, [mode]);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    writeJson(STORAGE_KEY, m);
  }, []);

  const scheme: 'light' | 'dark' = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  const value = useMemo(() => ({ mode, setMode, scheme }), [mode, setMode, scheme]);
  return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>;
}

export function useThemeMode(): ThemeModeValue {
  const ctx = useContext(ThemeModeContext);
  if (!ctx) throw new Error('useThemeMode, ThemeModeProvider içinde kullanılmalı');
  return ctx;
}
