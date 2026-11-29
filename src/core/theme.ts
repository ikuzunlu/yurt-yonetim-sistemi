import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import type { ViewStyle } from 'react-native';

import { useThemeMode } from './themeMode';

type Palette = {
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  primaryText: string;
  danger: string;
  success: string;
  warning: string;
  gradient: readonly [string, string, ...string[]];
  shadow: string;
};

const light: Palette = {
  background: '#F4F5FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF0F8',
  text: '#14162B',
  textMuted: '#6B7089',
  border: '#E4E7F2',
  primary: '#5B5BD6',
  primaryText: '#FFFFFF',
  danger: '#E11D48',
  success: '#059669',
  warning: '#D97706',
  /** Üst başlık ve giriş ekranı degradesi */
  gradient: ['#6366F1', '#8B5CF6', '#A855F7'],
  shadow: '0px 4px 14px rgba(30, 34, 80, 0.08)',
};

const dark: Palette = {
  background: '#0D0E19',
  surface: '#171929',
  surfaceAlt: '#20233A',
  text: '#F2F3FA',
  textMuted: '#9CA0BC',
  border: '#2A2E48',
  primary: '#818CF8',
  primaryText: '#FFFFFF',
  danger: '#FB7185',
  success: '#34D399',
  warning: '#FBBF24',
  gradient: ['#4338CA', '#6D28D9', '#7E22CE'],
  shadow: '0px 4px 14px rgba(0, 0, 0, 0.35)',
};

export type Colors = Palette;

/** Seçili temaya (Sistem / Açık / Koyu) göre renkleri döndürür (NFR-09). */
export function useColors(): Colors {
  return useThemeMode().scheme === 'dark' ? dark : light;
}

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 8, md: 12, lg: 18, xl: 24, pill: 999 };

export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Her modülün kendi rengi ve simgesi; kartlarda ve başlıklarda kullanılır. */
export const ACCENTS = {
  leave: { color: '#6366F1', icon: 'airplane' },
  faults: { color: '#F97316', icon: 'construct' },
  announcements: { color: '#EC4899', icon: 'megaphone' },
  menu: { color: '#10B981', icon: 'restaurant' },
  room: { color: '#0EA5E9', icon: 'bed' },
  laundry: { color: '#8B5CF6', icon: 'shirt' },
  students: { color: '#14B8A6', icon: 'people' },
  study: { color: '#F59E0B', icon: 'library' },
} satisfies Record<string, { color: string; icon: IconName }>;

export type AccentKey = keyof typeof ACCENTS;

/** Rengin şeffaf tonu: "#RRGGBB" + alfa (00-FF). */
export function tint(hex: string, alpha = 0.14): string {
  return hex + Math.round(alpha * 255).toString(16).padStart(2, '0');
}

export function cardShadow(c: Colors): ViewStyle {
  return { boxShadow: c.shadow };
}
