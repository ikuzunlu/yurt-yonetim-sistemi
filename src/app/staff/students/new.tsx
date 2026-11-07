import { router } from 'expo-router';
import { useState } from 'react';

import { Button, ErrorText, Screen, TextField } from '@/components/ui';
import { AppError } from '@/core/collection';
import { createStudent } from '@/modules/auth/authRepository';
import { RoleGate } from '@/modules/auth/RoleGate';

/** FR-05: yeni öğrenci hesabı; oluşturulunca öğrencinin detayına geçilir (odaya yerleştirmek için). */
export default function NewStudentScreen() {
  return <RoleGate roles={['gorevli']}>{() => <NewStudent />}</RoleGate>;
}

function NewStudent() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    setError(null);
    setSaving(true);
    try {
      const s = await createStudent({ fullName, email, password, phone });
      router.replace({ pathname: '/staff/students/[id]', params: { id: s.id, created: '1' } });
    } catch (e) {
      setError(e instanceof AppError ? e.message : 'Hesap oluşturulamadı.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen title="Yeni Öğrenci" subtitle="Giriş bilgilerini öğrenciye ilet" accent="students">
      <TextField label="Ad soyad" icon="person-outline" value={fullName} onChangeText={setFullName} />
      <TextField
        label="Okul e-postası"
        icon="mail-outline"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <TextField
        label="Geçici şifre (en az 6 karakter)"
        icon="key-outline"
        value={password}
        onChangeText={setPassword}
      />
      <TextField
        label="Telefon (isteğe bağlı)"
        icon="call-outline"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />
      <ErrorText>{error}</ErrorText>
      <Button title="Hesap oluştur" icon="person-add-outline" onPress={submit} loading={saving} />
    </Screen>
  );
}
