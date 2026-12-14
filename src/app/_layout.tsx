import {
  Rubik_400Regular,
  Rubik_500Medium,
  Rubik_600SemiBold,
  Rubik_700Bold,
  useFonts,
} from '@expo-google-fonts/rubik';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useColors } from '@/core/theme';
import { ThemeModeProvider, useThemeMode } from '@/core/themeMode';
import { SessionProvider } from '@/modules/auth/SessionContext';
import { NotificationsProvider } from '@/modules/notifications/NotificationsContext';

/** Alt sekme çubuğundaki sayfalar: aralarında geçişte kayma animasyonu olmaz. */
const TAB_ROUTES = ['home', 'announcements', 'profile', 'student/leaves', 'staff/rooms', 'tech/faults'];

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Rubik_400Regular, Rubik_500Medium, Rubik_600SemiBold, Rubik_700Bold });
  if (!fontsLoaded) return null;
  return (
    <SafeAreaProvider>
      <ThemeModeProvider>
        <ThemedApp />
      </ThemeModeProvider>
    </SafeAreaProvider>
  );
}

function ThemedApp() {
  const { scheme } = useThemeMode();
  const c = useColors();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: c.background, card: c.background, primary: c.primary, text: c.text, border: c.border },
  };
  return (
    <ThemeProvider value={navTheme}>
      <SessionProvider>
        <NotificationsProvider>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
            {TAB_ROUTES.map((name) => (
              <Stack.Screen key={name} name={name} options={{ animation: 'none' }} />
            ))}
          </Stack>
        </NotificationsProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
