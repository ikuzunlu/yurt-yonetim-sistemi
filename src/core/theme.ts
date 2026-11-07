import { useColorScheme } from 'react-native';

const light = {
  background: '#F4F6FA',
  surface: '#FFFFFF',
  text: '#111827',
  textMuted: '#6B7280',
  border: '#E5E7EB',
  primary: '#2563EB',
  primaryText: '#FFFFFF',
  danger: '#DC2626',
  success: '#16A34A',
  warning: '#D97706',
};

const dark: typeof light = {
  background: '#0B1020',
  surface: '#161C2E',
  text: '#F3F4F6',
  textMuted: '#9CA3AF',
  border: '#273049',
  primary: '#3B82F6',
  primaryText: '#FFFFFF',
  danger: '#F87171',
  success: '#4ADE80',
  warning: '#FBBF24',
};

export type Colors = typeof light;

/** Sistem temasına göre açık/karanlık renkleri döndürür (NFR-09). */
export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 8, md: 12, lg: 16 };
