import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ThemeModeProvider, useThemeMode } from '@/core/themeMode';
import { SessionProvider } from '@/modules/auth/SessionContext';

export default function RootLayout() {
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
  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SessionProvider>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />
      </SessionProvider>
    </ThemeProvider>
  );
}
