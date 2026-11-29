import { useCallback } from 'react';
import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { AppText, Card, Screen, SectionTitle } from '@/components/ui';
import { spacing } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import { listMachineCodes } from '@/modules/laundry/laundryRepository';
import { getStudyRoomCode } from '@/modules/study/studyRepository';

/**
 * Görevli için makinelerin ve etüt salonunun QR kodları. Bu ekran yazdırılıp
 * makinelere / salon kapısına yapıştırılır; demoda telefonla doğrudan okutulabilir.
 */
export default function QrCodesScreen() {
  return <RoleGate roles={['gorevli']}>{() => <QrCodes />}</RoleGate>;
}

function QrCodes() {
  const load = useCallback(async () => ({ machines: await listMachineCodes(), study: await getStudyRoomCode() }), []);
  const { data } = useFocusData(load);

  return (
    <Screen title="QR Kodları" subtitle="Yazdırıp makinelere ve salon kapısına yapıştır" accent="laundry">
      {data?.study && (
        <>
          <SectionTitle>Etüt salonu</SectionTitle>
          <QrCard title={data.study.name} code={data.study.code} />
        </>
      )}
      <SectionTitle>Çamaşır makineleri</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        {data?.machines.map((m) => (
          <View key={m.id} style={{ flexBasis: '46%', flexGrow: 1 }}>
            <QrCard title={m.name} code={m.code} />
          </View>
        ))}
      </View>
    </Screen>
  );
}

function QrCard({ title, code }: { title: string; code: string }) {
  return (
    <Card style={{ alignItems: 'center', gap: spacing.sm }}>
      <AppText variant="subtitle">{title}</AppText>
      {/* QR beyaz zemin üzerinde olmalı; koyu temada da okunabilsin diye çerçeve beyaz. */}
      <View style={{ backgroundColor: '#FFFFFF', padding: 12, borderRadius: 12 }}>
        <QRCode value={code} size={150} />
      </View>
      <AppText muted variant="caption">
        {code}
      </AppText>
    </Card>
  );
}
