import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemeToggle } from '@/components/ThemeToggle';
import { Button, Card, ErrorText, TextField } from '@/components/ui';
import { font, spacing, useColors } from '@/core/theme';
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
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }}>
      <View style={styles.topBar}>
        <ThemeToggle />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View style={[styles.logo, { backgroundColor: c.primary }]}>
              <Ionicons name="business-outline" size={34} color={c.primaryText} />
            </View>
            <Text style={[styles.appName, { color: c.text }]}>Yurt Yönetim</Text>
            <Text style={[styles.tagline, { color: c.textMuted }]}>Kerebi Gazi Yurdu, Çorum</Text>
          </View>

          <Card style={{ gap: spacing.lg, padding: spacing.xl }}>
            <TextField
              label="E-posta"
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
            <Button title="Giriş yap" onPress={onSubmit} loading={submitting} />
          </Card>

          <Text style={[styles.footer, { color: c.textMuted }]}>Hesabını yurt görevlisi açar.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  container: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.xl },
  header: { gap: 6, paddingHorizontal: spacing.sm },
  logo: { width: 64, height: 64, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  appName: { fontSize: 32, letterSpacing: -0.5, ...font('semibold') },
  tagline: { fontSize: 16, ...font('regular') },
  footer: { fontSize: 14, textAlign: 'center', ...font('regular') },
});
