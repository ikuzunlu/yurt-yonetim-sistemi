import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import {
  AppText,
  Badge,
  Card,
  EmptyState,
  FilterChips,
  ListRow,
  ListScreen,
  normalizeSearch,
  Row,
  SearchBar,
} from '@/components/ui';
import { font, radius, useColors } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import { listRooms } from '@/modules/rooms/roomRepository';
import type { RoomView } from '@/modules/rooms/types';

/**
 * FR-09: odaların doluluk listesi. Yüzlerce odada da kullanılabilsin diye kat seçici,
 * oda no / öğrenci adı araması ve "boş yeri olan" filtresi var; odaya dokununca atama ekranı açılır.
 */
export default function RoomsScreen() {
  return <RoleGate roles={['gorevli']}>{() => <Rooms />}</RoleGate>;
}

type Availability = 'tumu' | 'bos' | 'dolu';

function Rooms() {
  const load = useCallback(() => listRooms(), []);
  const { data, reload } = useFocusData(load, 'staff/rooms');
  const [floor, setFloor] = useState<string>('tumu');
  const [availability, setAvailability] = useState<Availability>('tumu');
  const [query, setQuery] = useState('');

  const all = useMemo(() => data ?? [], [data]);
  const floors = useMemo(() => [...new Set(all.map((r) => r.floor))].sort((a, b) => a - b), [all]);

  // Önce kat süzülür; doluluk özeti ve sayılar seçili kata göre hesaplanır.
  const onFloor = useMemo(() => (floor === 'tumu' ? all : all.filter((r) => String(r.floor) === floor)), [all, floor]);
  const hasSpace = (r: RoomView) => r.occupied < r.capacity;

  const visible = useMemo(() => {
    const q = normalizeSearch(query);
    return onFloor.filter((r) => {
      if (availability === 'bos' && !hasSpace(r)) return false;
      if (availability === 'dolu' && hasSpace(r)) return false;
      if (!q) return true;
      return r.number.startsWith(q) || r.beds.some((b) => b.student && normalizeSearch(b.student.fullName).includes(q));
    });
  }, [onFloor, availability, query]);

  const total = onFloor.reduce((n, r) => n + r.capacity, 0);
  const occupied = onFloor.reduce((n, r) => n + r.occupied, 0);

  return (
    <ListScreen
      title="Oda Yönetimi"
      tab
      subtitle="Odaya dokunarak yatak ata"
      onRefresh={reload}
      header={
        <>
          {data && (
            <OccupancySummary
              occupied={occupied}
              total={total}
              label={floor === 'tumu' ? 'Genel doluluk' : `${floor}. kat doluluğu`}
            />
          )}
          <FilterChips
            value={floor}
            onChange={setFloor}
            options={[
              { value: 'tumu', label: 'Tüm katlar' },
              ...floors.map((f) => ({ value: String(f), label: `${f}. kat` })),
            ]}
          />
          <SearchBar value={query} onChange={setQuery} placeholder="Oda no ya da öğrenci adı ara" />
          <FilterChips
            value={availability}
            onChange={setAvailability}
            options={[
              { value: 'tumu', label: 'Tümü', count: onFloor.length },
              { value: 'bos', label: 'Boş yeri olan', count: onFloor.filter(hasSpace).length },
              { value: 'dolu', label: 'Dolu', count: onFloor.filter((r) => !hasSpace(r)).length },
            ]}
          />
        </>
      }
      data={visible}
      keyExtractor={(r) => r.id}
      renderItem={(r) => <RoomRow room={r} />}
      empty={data ? <EmptyState icon="search-outline" text="Aramana uyan oda yok." /> : null}
    />
  );
}

function RoomRow({ room: r }: { room: RoomView }) {
  const c = useColors();
  const full = r.occupied === r.capacity;
  const names = r.beds
    .filter((b) => b.student)
    .map((b) => b.student!.fullName)
    .join(' · ');
  return (
    <ListRow
      leading={<RoomNumber number={r.number} full={full} />}
      title={`${r.floor}. kat · ${r.occupied}/${r.capacity} dolu`}
      subtitle={names || 'Oda boş'}
      trailing={
        <View style={{ alignItems: 'flex-end', gap: 6 }}>
          <Row style={{ gap: 2 }}>
            {r.beds.map((b) => (
              <Ionicons
                key={b.bed}
                name={b.student ? 'person' : 'person-outline'}
                size={14}
                color={b.student ? c.primary : c.textMuted}
              />
            ))}
          </Row>
          {full ? <Badge label="Dolu" /> : <Badge label={`${r.capacity - r.occupied} boş`} tone="success" />}
        </View>
      }
      onPress={() => router.push({ pathname: '/staff/rooms/[id]', params: { id: r.id } })}
    />
  );
}

function RoomNumber({ number, full }: { number: string; full: boolean }) {
  const c = useColors();
  return (
    <View
      style={{
        width: 52,
        height: 44,
        borderRadius: 12,
        backgroundColor: full ? c.surfaceAlt : c.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={[font('semibold'), { color: full ? c.textMuted : c.onPrimarySoft, fontSize: 16 }]}>{number}</Text>
    </View>
  );
}

function OccupancySummary({ occupied, total, label }: { occupied: number; total: number; label: string }) {
  const c = useColors();
  const pct = total ? Math.round((occupied / total) * 100) : 0;
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <AppText variant="subtitle">{label}</AppText>
        <AppText variant="subtitle" style={{ color: c.primary }}>
          %{pct}
        </AppText>
      </Row>
      <View
        style={{ height: 8, borderRadius: radius.pill, backgroundColor: c.primarySoft, overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: '100%', borderRadius: radius.pill, backgroundColor: c.primary }} />
      </View>
      <AppText muted variant="caption">
        {occupied} dolu · {total - occupied} boş yatak · toplam {total}
      </AppText>
    </Card>
  );
}
