import { Redirect } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, Card, TextField } from '@/components/ui';
import { spacing, useColors } from '@/core/theme';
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
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <AppText variant="title">Yurt Yönetim</AppText>
            <AppText muted>Okul e-postanla giriş yap</AppText>
          </View>

          <Card style={{ gap: spacing.lg }}>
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
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="password"
              textContentType="password"
              onSubmitEditing={onSubmit}
            />
            {error && (
              <AppText variant="caption" style={{ color: c.danger }}>
                {error}
              </AppText>
            )}
            <Button title="Giriş yap" onPress={onSubmit} loading={submitting} />
          </Card>
          <AppText muted variant="caption" style={{ textAlign: 'center' }}>
            Hesabın yok mu? Hesaplar yurt görevlisi tarafından açılır; yurt ofisine başvur.
          </AppText>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.xl },
  header: { gap: spacing.xs, alignItems: 'center' },
});
