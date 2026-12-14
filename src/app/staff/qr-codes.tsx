import { Ionicons } from '@expo/vector-icons';
import { useCallback, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { AppText, Button, ListRow, IconBubble, Screen, SectionTitle } from '@/components/ui';
import { ACCENTS, font, radius, spacing, useColors, type IconName } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import { listMachineCodes } from '@/modules/laundry/laundryRepository';
import { listStudyRoomCodes } from '@/modules/study/studyRepository';

/**
 * Görevli için makinelerin ve etüt salonlarının QR kodları. Liste hâlinde durur; birine
 * dokununca yalnızca o kod büyük olarak açılır (okuturken yan yana kodlar karışmasın diye).
 * Açılan ekran yazdırılıp makineye / salon kapısına yapıştırılabilir.
 */
export default function QrCodesScreen() {
  return <RoleGate roles={['gorevli']}>{() => <QrCodes />}</RoleGate>;
}

interface QrItem {
  title: string;
  code: string;
  icon: IconName;
}

function QrCodes() {
  const c = useColors();
  const load = useCallback(async () => ({ machines: await listMachineCodes(), rooms: await listStudyRoomCodes() }), []);
  const { data } = useFocusData(load, 'staff/qr-codes');
  const [open, setOpen] = useState<QrItem | null>(null);

  return (
    <Screen title="QR Kodları" subtitle="Koda dokun, büyük hâli açılsın">
      <SectionTitle>Çamaşır makineleri</SectionTitle>
      {data?.machines.map((m) => {
        const item: QrItem = { title: m.name, code: m.code, icon: ACCENTS.laundry.icon };
        return (
          <ListRow
            key={m.id}
            leading={<IconBubble icon={item.icon} size={32} />}
            title={m.name}
            subtitle={m.code}
            trailing={<Ionicons name="qr-code-outline" size={22} color={c.primary} />}
            onPress={() => setOpen(item)}
          />
        );
      })}

      <SectionTitle>Etüt salonları</SectionTitle>
      {data?.rooms.map((r) => {
        const item: QrItem = { title: r.name, code: r.code, icon: ACCENTS.study.icon };
        return (
          <ListRow
            key={r.code}
            leading={<IconBubble icon={item.icon} size={32} />}
            title={r.name}
            subtitle={r.code}
            trailing={<Ionicons name="qr-code-outline" size={22} color={c.primary} />}
            onPress={() => setOpen(item)}
          />
        );
      })}

      <QrModal item={open} onClose={() => setOpen(null)} />
    </Screen>
  );
}

function QrModal({ item, onClose }: { item: QrItem | null; onClose: () => void }) {
  const c = useColors();
  return (
    <Modal visible={!!item} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Kapat">
        {item && (
          // İç kutuya dokunmak modalı kapatmasın.
          <Pressable style={[styles.box, { backgroundColor: c.surface }]} onPress={() => {}}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <IconBubble icon={item.icon} size={32} />
              <AppText variant="subtitle" style={{ fontSize: 20 }}>
                {item.title}
              </AppText>
            </View>
            {/* QR her temada beyaz zeminde olmalı ki kamera rahat okusun. */}
            <View style={styles.qrWrap}>
              <QRCode value={item.code} size={240} />
            </View>
            <Text style={[font('regular'), { color: c.textMuted, fontSize: 15, letterSpacing: 1 }]}>{item.code}</Text>
            <AppText muted variant="caption" style={{ textAlign: 'center' }}>
              Öğrenci uygulamasında "QR Okut" ile bu kodu okutun.
            </AppText>
            <View style={{ alignSelf: 'stretch' }}>
              <Button variant="outline" icon="close" title="Kapat" onPress={onClose} />
            </View>
          </Pressable>
        )}
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  box: { width: '100%', maxWidth: 380, borderRadius: radius.xl, padding: spacing.xl, alignItems: 'center', gap: spacing.md },
  qrWrap: { backgroundColor: '#FFFFFF', padding: 16, borderRadius: radius.lg },
});
