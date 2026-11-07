import { useCallback, useState } from 'react';
import { View } from 'react-native';

import {
  AppText,
  Badge,
  Button,
  Card,
  ErrorText,
  IconBubble,
  Meta,
  Row,
  Screen,
  SectionTitle,
  SuccessText,
  TextField,
} from '@/components/ui';
import { ACCENTS } from '@/core/theme';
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
    <Screen title="Öğrenciler" subtitle="Hesap aç, aktif/pasif yap" accent="students" onRefresh={reload}>
      <Card style={{ gap: 12 }}>
        <Row>
          <IconBubble icon="person-add" color={ACCENTS.students.color} size={36} />
          <AppText variant="subtitle">Yeni öğrenci hesabı</AppText>
        </Row>
        <TextField label="Ad soyad" icon="person-outline" value={fullName} onChangeText={setFullName} />
        <TextField
          label="Okul e-postası"
          icon="mail-outline"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextField label="Geçici şifre (en az 6 karakter)" icon="key-outline" value={password} onChangeText={setPassword} />
        <TextField label="Telefon (isteğe bağlı)" icon="call-outline" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <ErrorText>{error}</ErrorText>
        <SuccessText>{message}</SuccessText>
        <Button title="Hesap oluştur" icon="person-add-outline" onPress={submit} loading={saving} />
      </Card>

      <SectionTitle>Kayıtlı öğrenciler ({data?.length ?? 0})</SectionTitle>
      {data?.map((s) => (
        <Card key={s.id} style={s.active ? undefined : { opacity: 0.65 }}>
          <Row style={{ gap: 12, alignItems: 'flex-start' }}>
            <IconBubble icon="person" color={s.active ? ACCENTS.students.color : '#9CA3AF'} size={40} />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="subtitle">{s.fullName}</AppText>
              <Meta icon="mail-outline">{s.email}</Meta>
              {s.phone ? <Meta icon="call-outline">{s.phone}</Meta> : null}
            </View>
            <Badge label={s.active ? 'Aktif' : 'Pasif'} tone={s.active ? 'success' : 'neutral'} />
          </Row>
          <Row style={{ marginTop: 8 }}>
            <Button
              small
              variant={s.active ? 'outline' : 'success'}
              icon={s.active ? 'pause-circle-outline' : 'play-circle-outline'}
              title={s.active ? 'Pasif yap' : 'Aktif yap'}
              onPress={() => toggle(s.id, !s.active)}
            />
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
