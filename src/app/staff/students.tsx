import { useCallback, useState } from 'react';

import { AppText, Badge, Button, Card, ErrorText, Row, Screen, SectionTitle, TextField } from '@/components/ui';
import { AppError } from '@/core/collection';
import { useFocusData } from '@/core/useFocusData';
import { createStudent, listUsers, setActive } from '@/modules/auth/authRepository';
import { RoleGate } from '@/modules/auth/RoleGate';

/** FR-05: görevli öğrenci hesabı oluşturur ve pasif/aktif yapar. */
export default function StudentsScreen() {
  return <RoleGate roles={['gorevli']}>{() => <Students />}</RoleGate>;
}

function Students() {
  const load = useCallback(() => listUsers('ogrenci'), []);
  const { data, reload } = useFocusData(load);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    setError(null);
    setMessage(null);
    setSaving(true);
    try {
      const s = await createStudent({ fullName, email, password, phone });
      setMessage(`${s.fullName} için hesap oluşturuldu. Giriş bilgilerini öğrenciye iletin.`);
      setFullName('');
      setEmail('');
      setPassword('');
      setPhone('');
      await reload();
    } catch (e) {
      setError(e instanceof AppError ? e.message : 'Hesap oluşturulamadı.');
    } finally {
      setSaving(false);
    }
  }

  async function toggle(id: string, active: boolean) {
    await setActive(id, active);
    await reload();
  }

  return (
    <Screen title="Öğrenciler" onRefresh={reload}>
      <Card style={{ gap: 12 }}>
        <AppText variant="subtitle">Yeni öğrenci hesabı</AppText>
        <TextField label="Ad soyad" value={fullName} onChangeText={setFullName} />
        <TextField
          label="Okul e-postası"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextField label="Geçici şifre (en az 6 karakter)" value={password} onChangeText={setPassword} />
        <TextField label="Telefon (isteğe bağlı)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <ErrorText>{error}</ErrorText>
        {message ? <AppText style={{ fontWeight: '600' }}>{message}</AppText> : null}
        <Button title="Hesap oluştur" onPress={submit} loading={saving} />
      </Card>

      <SectionTitle>Kayıtlı öğrenciler ({data?.length ?? 0})</SectionTitle>
      {data?.map((s) => (
        <Card key={s.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <AppText variant="subtitle">{s.fullName}</AppText>
            <Badge label={s.active ? 'Aktif' : 'Pasif'} tone={s.active ? 'success' : 'neutral'} />
          </Row>
          <AppText muted>{s.email}</AppText>
          {s.phone ? <AppText muted>{s.phone}</AppText> : null}
          <Row style={{ marginTop: 8 }}>
            <Button
              small
              variant={s.active ? 'outline' : 'success'}
              title={s.active ? 'Pasif yap' : 'Aktif yap'}
              onPress={() => toggle(s.id, !s.active)}
            />
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
