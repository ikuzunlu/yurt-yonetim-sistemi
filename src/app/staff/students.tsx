import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  FilterChips,
  ListRow,
  ListScreen,
  normalizeSearch,
  SearchBar,
} from '@/components/ui';
import { ACCENTS } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import { listStudentsWithRooms, type StudentWithRoom } from '@/modules/rooms/roomRepository';

type Filter = 'tumu' | 'odasiz' | 'pasif';

/**
 * FR-05: görevlinin öğrenci listesi. Yüzlerce öğrencide de kullanılabilsin diye
 * ad/e-posta/oda araması, filtreler ve kompakt satırlar; satıra dokununca detay açılır.
 */
export default function StudentsScreen() {
  return <RoleGate roles={['gorevli']}>{() => <Students />}</RoleGate>;
}

function Students() {
  const load = useCallback(() => listStudentsWithRooms(), []);
  const { data, reload } = useFocusData(load);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('tumu');

  const all = useMemo(() => data ?? [], [data]);
  const counts = {
    tumu: all.length,
    odasiz: all.filter((s) => s.active && !s.roomId).length,
    pasif: all.filter((s) => !s.active).length,
  };

  const visible = useMemo(() => {
    const q = normalizeSearch(query);
    return all.filter((s) => {
      if (filter === 'odasiz' && (!s.active || s.roomId)) return false;
      if (filter === 'pasif' && s.active) return false;
      if (!q) return true;
      return (
        normalizeSearch(s.fullName).includes(q) ||
        s.email.includes(q) ||
        (s.roomNumber ?? '').startsWith(q)
      );
    });
  }, [all, filter, query]);

  return (
    <ListScreen
      title="Öğrenciler"
      subtitle={data ? `${counts.tumu} kayıtlı öğrenci` : undefined}
      accent="students"
      onRefresh={reload}
      header={
        <>
          <Button title="Yeni öğrenci" icon="person-add-outline" onPress={() => router.push('/staff/students/new')} />
          <SearchBar value={query} onChange={setQuery} placeholder="Ad, e-posta veya oda no ara" />
          <FilterChips
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'tumu', label: 'Tümü', count: counts.tumu },
              { value: 'odasiz', label: 'Odası olmayan', count: counts.odasiz },
              { value: 'pasif', label: 'Pasif', count: counts.pasif },
            ]}
          />
        </>
      }
      data={visible}
      keyExtractor={(s) => s.id}
      renderItem={(s) => <StudentRow student={s} />}
      empty={data ? <EmptyState icon="search-outline" text="Aramana uyan öğrenci yok." /> : null}
    />
  );
}

function StudentRow({ student: s }: { student: StudentWithRoom }) {
  return (
    <ListRow
      dimmed={!s.active}
      leading={<Avatar name={s.fullName} color={s.active ? ACCENTS.students.color : '#9CA3AF'} />}
      title={s.fullName}
      subtitle={s.email}
      trailing={
        !s.active ? (
          <Badge label="Pasif" />
        ) : s.roomNumber ? (
          <Badge label={`Oda ${s.roomNumber}`} tone="primary" icon="bed" />
        ) : (
          <Badge label="Odasız" tone="warning" icon="alert-circle" />
        )
      }
      onPress={() => router.push({ pathname: '/staff/students/[id]', params: { id: s.id } })}
    />
  );
}
