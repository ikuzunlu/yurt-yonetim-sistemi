import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, Stack } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, Card, TextField } from '@/components/ui';
import { AppError } from '@/core/collection';
import { font, radius, spacing, tint, useColors } from '@/core/theme';
import { RoleGate } from '@/modules/auth/RoleGate';
import { EarlyStartError, scanMachine } from '@/modules/laundry/laundryRepository';
import { scanStudyRoom } from '@/modules/study/studyRepository';

type Result = {
  ok: boolean;
  title: string;
  detail: string;
  target: '/student/laundry' | '/student/study' | null;
  /** Rezervasyon saatinden erken okutuldu: bu kod "Yine de devam et" ile zorla başlatılabilir. */
  forceCode?: string;
};

/** QR kodun içeriğine göre çamaşır makinesi (FR-30/31) ya da etüt salonu (FR-34) işlemi yapar. */
async function handleCode(raw: string, force = false): Promise<Result> {
  const code = raw.trim().toUpperCase();
  try {
    if (code.startsWith('YURT-CAMASIR')) {
      const r = await scanMachine(code, force);
      return r === 'basladi'
        ? { ok: true, title: 'Makine başlatıldı 🧺', detail: 'Kullanımın başladı. Bitince tekrar okut ya da uygulamadan bitir.', target: '/student/laundry' }
        : { ok: true, title: 'Kullanım bitti ✅', detail: 'Makine boşa çıkarıldı. Teşekkürler!', target: '/student/laundry' };
    }
    if (code.startsWith('YURT-ETUT')) {
      const r = await scanStudyRoom(code);
      return r === 'giris'
        ? { ok: true, title: 'Etüt salonuna giriş yapıldı 📚', detail: 'Çıkarken aynı QR kodu tekrar okut.', target: '/student/study' }
        : { ok: true, title: 'Etüt salonundan çıkış yapıldı 👋', detail: 'İyi çalışmalar!', target: '/student/study' };
    }
    return { ok: false, title: 'Tanınmayan QR kod', detail: 'Bu kod bir çamaşır makinesine ya da etüt salonuna ait değil.', target: null };
  } catch (e) {
    if (e instanceof EarlyStartError) {
      return { ok: false, title: 'Rezervasyon saatin henüz gelmedi', detail: e.message, target: null, forceCode: code };
    }
    return { ok: false, title: 'İşlem yapılamadı', detail: e instanceof AppError ? e.message : 'Bir hata oluştu.', target: null };
  }
}

export default function ScanScreen() {
  return <RoleGate roles={['ogrenci']}>{() => <Scanner />}</RoleGate>;
}

function Scanner() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [manual, setManual] = useState('');
  const [showManual, setShowManual] = useState(false);
  // Kamera aynı kodu saniyede birkaç kez okur; işlem bitene kadar yenilerini yok say.
  const locked = useRef(false);

  async function process(data: string, force = false) {
    if (locked.current && !force) return;
    locked.current = true;
    setBusy(true);
    setResult(await handleCode(data, force));
    setBusy(false);
  }

  function again() {
    setResult(null);
    setManual('');
    setShowManual(false);
    locked.current = false;
  }

  const cameraAllowed = permission?.granted && Platform.OS !== 'web';

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <Stack.Screen
        options={{ headerShown: true, title: 'QR Okut', headerTransparent: true, headerTintColor: '#FFFFFF', headerTitleStyle: { color: '#FFFFFF' } }}
      />

      {cameraAllowed && !result ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={busy || result ? undefined : ({ data }) => process(data)}
        />
      ) : null}

      {/* Okuma çerçevesi */}
      {cameraAllowed && !result && (
        <View style={styles.overlay} pointerEvents="none">
          <View style={styles.frame}>
            {[styles.tl, styles.tr, styles.bl, styles.br].map((s, i) => (
              <View key={i} style={[styles.corner, s]} />
            ))}
          </View>
          <Text style={styles.hint}>Makinenin ya da etüt salonunun üzerindeki QR kodu çerçeveye getir</Text>
          {busy && <ActivityIndicator color="#FFFFFF" style={{ marginTop: spacing.lg }} />}
        </View>
      )}

      <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.lg }]}>
        {result ? (
          <Card style={{ gap: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <View
                style={[
                  styles.resultIcon,
                  { backgroundColor: tint(result.ok ? c.success : c.danger, 0.15) },
                ]}>
                <Ionicons name={result.ok ? 'checkmark-circle' : 'alert-circle'} size={30} color={result.ok ? c.success : c.danger} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="subtitle">{result.title}</AppText>
                <AppText muted>{result.detail}</AppText>
              </View>
            </View>
            {result.forceCode && (
              // Deneme sürümü: sunumda rezervasyon saatini beklemeden başlatabilmek için.
              <Button
                variant="success"
                icon="play"
                title="Yine de devam et"
                loading={busy}
                onPress={() => process(result.forceCode!, true)}
              />
            )}
            {result.target && <Button title="Ayrıntıları gör" icon="arrow-forward" onPress={() => router.replace(result.target!)} />}
            <Button variant="outline" icon="scan" title="Tekrar okut" onPress={again} />
          </Card>
        ) : !cameraAllowed ? (
          <Card style={{ gap: spacing.md }}>
            {Platform.OS === 'web' ? (
              <AppText muted>Tarayıcıda kamera ile QR okutma desteklenmiyor; kodu elle yazabilirsin.</AppText>
            ) : permission && !permission.granted ? (
              <>
                <AppText variant="subtitle">Kamera izni gerekiyor</AppText>
                <AppText muted>QR kodu okutabilmek için kameraya izin ver.</AppText>
                <Button
                  icon="camera"
                  title={permission.canAskAgain ? 'Kameraya izin ver' : 'Ayarlardan izin ver'}
                  onPress={requestPermission}
                />
              </>
            ) : (
              <ActivityIndicator />
            )}
            <ManualEntry value={manual} onChange={setManual} onSubmit={() => manual && process(manual)} busy={busy} />
          </Card>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => setShowManual((v) => !v)}
            style={{ alignSelf: 'center', padding: spacing.sm }}>
            <Text style={[font('regular'), { color: 'rgba(255,255,255,0.8)', textDecorationLine: 'underline' }]}>
              QR okunmuyor mu? Kodu elle gir
            </Text>
          </Pressable>
        )}
        {cameraAllowed && !result && showManual && (
          <Card style={{ marginTop: spacing.sm }}>
            <ManualEntry value={manual} onChange={setManual} onSubmit={() => manual && process(manual)} busy={busy} />
          </Card>
        )}
      </View>
    </View>
  );
}

function ManualEntry({
  value,
  onChange,
  onSubmit,
  busy,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  busy: boolean;
}) {
  return (
    <View style={{ gap: spacing.sm }}>
      <TextField
        label="QR kod içeriği"
        icon="keypad-outline"
        placeholder="ör. YURT-CAMASIR-1"
        value={value}
        onChangeText={onChange}
        autoCapitalize="characters"
        onSubmitEditing={onSubmit}
      />
      <Button small icon="checkmark" title="Gönder" onPress={onSubmit} loading={busy} disabled={!value.trim()} />
    </View>
  );
}

const FRAME = 240;
const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  frame: { width: FRAME, height: FRAME },
  corner: { position: 'absolute', width: 40, height: 40, borderColor: '#FFFFFF' },
  tl: { top: 0, left: 0, borderTopWidth: 5, borderLeftWidth: 5, borderTopLeftRadius: radius.lg },
  tr: { top: 0, right: 0, borderTopWidth: 5, borderRightWidth: 5, borderTopRightRadius: radius.lg },
  bl: { bottom: 0, left: 0, borderBottomWidth: 5, borderLeftWidth: 5, borderBottomLeftRadius: radius.lg },
  br: { bottom: 0, right: 0, borderBottomWidth: 5, borderRightWidth: 5, borderBottomRightRadius: radius.lg },
  hint: { color: '#FFFFFF', marginTop: spacing.xl, textAlign: 'center', paddingHorizontal: spacing.xl, fontSize: 15, ...font('regular') },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.lg },
  resultIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
