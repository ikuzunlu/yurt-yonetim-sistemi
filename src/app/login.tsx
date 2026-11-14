import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeToggle } from '@/components/ThemeToggle';
import { AppText, Button, Card, ErrorText, TextField } from '@/components/ui';
import { radius, spacing, useColors } from '@/core/theme';
import { isSupabaseConfigured } from '@/core/supabase';
import { AuthError } from '@/modules/auth/authRepository';
import { useSession } from '@/modules/auth/SessionContext';

export default function LoginScreen() {
  const c = useColors();
  const { user, signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Redirect href="/home" />;

  async function onSubmit() {
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch (e) {
      setError(e instanceof AuthError ? e.message : 'Beklenmeyen bir hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <LinearGradient colors={c.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
      <StatusBar style="light" />
      {/* Arka plandaki yumuşak daireler */}
      <View style={[styles.blob, { top: -80, right: -60, width: 240, height: 240 }]} />
      <View style={[styles.blob, { bottom: 60, left: -90, width: 200, height: 200 }]} />

      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <ThemeToggle />
        </View>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
            <View style={styles.header}>
              <View style={styles.logo}>
                <Ionicons name="business" size={38} color="#FFFFFF" />
              </View>
              <Text style={styles.appName}>Yurt Yönetim</Text>
              <Text style={styles.tagline}>Yurt hayatın tek uygulamada</Text>
            </View>

            <Card style={{ gap: spacing.lg, padding: spacing.xl, borderRadius: radius.xl }}>
              <View style={{ gap: 2 }}>
                <AppText variant="subtitle" style={{ fontSize: 20 }}>
                  Hoş geldin 👋
                </AppText>
                <AppText muted>Okul e-postanla giriş yap</AppText>
              </View>
              <TextField
                label="E-posta"
                icon="mail-outline"
                placeholder="ornek@yurt.edu.tr"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
              />
              <TextField
                label="Şifre"
                icon="lock-closed-outline"
                placeholder="••••••••"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password"
                textContentType="password"
                onSubmitEditing={onSubmit}
              />
              {!isSupabaseConfigured && (
                <ErrorText>Veritabanı ayarları eksik: .env dosyasına Supabase adresini ve anahtarını yazın.</ErrorText>
              )}
              <ErrorText>{error}</ErrorText>
              <Button title="Giriş yap" icon="log-in-outline" onPress={onSubmit} loading={submitting} />
            </Card>

            <View style={styles.footer}>
              <Ionicons name="information-circle-outline" size={16} color="rgba(255,255,255,0.85)" />
              <Text style={styles.footerText}>Hesabın yok mu? Hesaplar yurt görevlisi tarafından açılır.</Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  container: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.xl },
  header: { alignItems: 'center', gap: spacing.sm },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  appName: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  tagline: { color: 'rgba(255,255,255,0.85)', fontSize: 15 },
  blob: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.10)' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: spacing.lg },
  footerText: { color: 'rgba(255,255,255,0.9)', fontSize: 13, textAlign: 'center', flexShrink: 1 },
});
