import type { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import type { TextStyle } from 'react-native';

import { useThemeMode } from './themeMode';

type Palette = {
  /** Sayfa zemini (açık gri-yeşil) */
  background: string;
  /** Kutular ve kartlar */
  surface: string;
  /** Kart içindeki alanlar, giriş kutuları, seçilmemiş düğmeler */
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  /** Tek marka rengi: yeşil */
  primary: string;
  primaryText: string;
  /** Yeşilin açık tonu ve üzerindeki yazı rengi */
  primarySoft: string;
  onPrimarySoft: string;
  /** Koyu vurgu kartları (rezervasyon, sıradaki iş) ve seçili haplar */
  ink: string;
  onInk: string;
  onInkMuted: string;
  /** Koyu kart üzerindeki açık yeşil vurgu */
  inkAccent: string;
  danger: string;
  success: string;
  warning: string;
};

const light: Palette = {
  background: '#F1F3F1',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF1EE',
  text: '#1D2420',
  textMuted: '#5E6661',
  border: '#E3E6E3',
  primary: '#22814A',
  primaryText: '#FFFFFF',
  primarySoft: '#E3F2E8',
  onPrimarySoft: '#1B6B3D',
  ink: '#1D2420',
  onInk: '#FFFFFF',
  onInkMuted: '#B4BCB7',
  inkAccent: '#B9F0CB',
  danger: '#C92A2A',
  success: '#22814A',
  warning: '#A65300',
};

const dark: Palette = {
  background: '#101412',
  surface: '#1A201C',
  surfaceAlt: '#242B26',
  text: '#EEF2EF',
  textMuted: '#9DA69F',
  border: '#2C342F',
  primary: '#3DB86C',
  primaryText: '#0B2115',
  primarySoft: '#1D3527',
  onPrimarySoft: '#9BE3B6',
  ink: '#2A332D',
  onInk: '#FFFFFF',
  onInkMuted: '#B4BCB7',
  inkAccent: '#B9F0CB',
  danger: '#FF6B6B',
  success: '#3DB86C',
  warning: '#F0A44B',
};

export type Colors = Palette;

/** Seçili temaya (Sistem / Açık / Koyu) göre renkleri döndürür (NFR-09). */
export function useColors(): Colors {
  return useThemeMode().scheme === 'dark' ? dark : light;
}

/** Rubik yazı tipi; her kalınlık ayrı bir dosya olduğu için fontWeight yerine bunlar kullanılır. */
export const fonts = {
  regular: 'Rubik_400Regular',
  medium: 'Rubik_500Medium',
  semibold: 'Rubik_600SemiBold',
  bold: 'Rubik_700Bold',
} as const;

/** `{ fontFamily }` döndürür: font('semibold') gibi. */
export function font(weight: keyof typeof fonts): TextStyle {
  return { fontFamily: fonts[weight] };
}

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 8, md: 12, lg: 18, xl: 22, pill: 999 };

export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Her modülün simgesi (renkli kutu yok; simgeler marka renginde çizilir). */
export const ACCENTS = {
  leave: { icon: 'calendar-outline' },
  faults: { icon: 'construct-outline' },
  announcements: { icon: 'megaphone-outline' },
  menu: { icon: 'restaurant-outline' },
  room: { icon: 'bed-outline' },
  laundry: { icon: 'shirt-outline' },
  students: { icon: 'people-outline' },
  study: { icon: 'book-outline' },
} satisfies Record<string, { icon: IconName }>;

export type AccentKey = keyof typeof ACCENTS;

/** Rengin şeffaf tonu: "#RRGGBB" + alfa (00-FF). */
export function tint(hex: string, alpha = 0.14): string {
  return hex + Math.round(alpha * 255).toString(16).padStart(2, '0');
}
