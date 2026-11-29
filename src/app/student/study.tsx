import { router } from 'expo-router';
import { useCallback } from 'react';
import { Text, View } from 'react-native';

import { AppText, Badge, Button, Card, EmptyState, Row, Screen } from '@/components/ui';
import { radius, spacing, tint, useColors } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import { getOccupancy } from '@/modules/study/studyRepository';

/** FR-34 / FR-35: etüt salonu doluluğu ve QR ile giriş-çıkış. */
export default function StudyScreen() {
  return <RoleGate roles={['ogrenci']}>{() => <Study />}</RoleGate>;
}

function Study() {
  const c = useColors();
  const load = useCallback(() => getOccupancy(), []);
  const { data, loaded, reload } = useFocusData(load);

  if (!loaded) return <Screen title="Etüt Salonu">{null}</Screen>;
  if (!data)
    return (
      <Screen title="Etüt Salonu" accent="study">
        <EmptyState text="Etüt salonu bilgisi bulunamadı." />
      </Screen>
    );

  const pct = Math.round((data.inside / data.capacity) * 100);
  const color = pct >= 90 ? c.danger : pct >= 60 ? c.warning : c.success;
  const label = pct >= 90 ? 'Neredeyse dolu' : pct >= 60 ? 'Kalabalık' : 'Rahat';

  return (
    <Screen title={data.roomName} subtitle="Anlık doluluk" accent="study" onRefresh={reload}>
      <Card style={{ alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xl }}>
        <Text style={{ fontSize: 56, fontWeight: '800', color }}>%{pct}</Text>
        <AppText muted>
          {data.inside} / {data.capacity} kişi içeride
        </AppText>
        <View style={{ alignSelf: 'stretch', height: 12, borderRadius: radius.pill, backgroundColor: tint(color, 0.18), overflow: 'hidden' }}>
          <View style={{ width: `${Math.min(pct, 100)}%`, height: '100%', backgroundColor: color, borderRadius: radius.pill }} />
        </View>
        <Badge label={label} tone={pct >= 90 ? 'danger' : pct >= 60 ? 'warning' : 'success'} />
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <AppText variant="subtitle">Durumun</AppText>
          <Badge label={data.meInside ? 'İçeridesin' : 'Dışarıdasın'} tone={data.meInside ? 'primary' : 'neutral'} icon={data.meInside ? 'enter' : 'exit'} />
        </Row>
        <AppText muted>
          {data.meInside
            ? 'Çıkarken kapıdaki QR kodu tekrar okutmayı unutma.'
            : 'Salona girerken kapıdaki QR kodu okut.'}
        </AppText>
      </Card>

      <Button
        icon="qr-code-outline"
        title={data.meInside ? 'QR ile çıkış yap' : 'QR ile giriş yap'}
        onPress={() => router.push('/scan')}
      />
    </Screen>
  );
}
