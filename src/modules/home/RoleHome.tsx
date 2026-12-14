import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Children, useCallback, useState, type ReactNode } from 'react';

import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NotificationBell } from '@/components/NotificationBell';
import { TabBar } from '@/components/TabBar';
import { AppText, Avatar, Badge, Button, Card, ErrorText } from '@/components/ui';
import { AppError } from '@/core/collection';
import { formatDateTime, formatDay, todayIso } from '@/core/dates';
import { font, spacing, useColors, type IconName } from '@/core/theme';
import { useFocusData } from '@/core/useFocusData';
import { listUsers } from '@/modules/auth/authRepository';
import { ROLE_LABELS, type PublicUser } from '@/modules/auth/types';
import {
  FAULT_CATEGORY_LABELS,
  listAssignedFaults,
  listMyFaults,
  updateFaultStatus,
} from '@/modules/faults/faultRepository';
import { getMyActive, listMachines, type Machine } from '@/modules/laundry/laundryRepository';
import { LEAVE_STATUS_LABELS, listMyLeaves, listPendingLeaves } from '@/modules/leave/leaveRepository';
import { getMenu } from '@/modules/menu/menuRepository';
import { getMyRoom, listRooms } from '@/modules/rooms/roomRepository';
import { listStudyRooms } from '@/modules/study/studyRepository';

function hhmm(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** FR-02: rolüne göre ana ekran (Özet sekmesi). */
export function RoleHome({ user }: { user: PublicUser }) {
  if (user.role === 'gorevli') return <StaffHome user={user} />;
  if (user.role === 'teknik') return <TechHome user={user} />;
  return <StudentHome user={user} />;
}

/** Ortak iskelet: üstte selam satırı, altta sekme çubuğu. */
function HomeFrame({ user, subtitle, children, onRefresh }: { user: PublicUser; subtitle: string; children: ReactNode; onRefresh: () => void }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={false} onRefresh={onRefresh} />}
        contentContainerStyle={{ paddingTop: insets.top + spacing.md, paddingHorizontal: spacing.lg, paddingBottom: 32, gap: spacing.md }}>
        <View style={styles.header}>
          <Avatar name={user.fullName} size={44} strong />
          <View style={{ flex: 1 }}>
            <Text style={[styles.hello, { color: c.text }]}>Selam {user.fullName.split(' ')[0]}</Text>
            <Text style={[styles.headerSub, { color: c.textMuted }]}>{subtitle}</Text>
          </View>
          <NotificationBell />
        </View>
        {children}
      </ScrollView>
      <TabBar />
    </View>
  );
}

/** Ana ekran kutusu: başlık, büyük bilgi, alt satır. */
function Widget({
  label,
  children,
  href,
  variant = 'plain',
  style,
}: {
  label: string;
  children: ReactNode;
  href: Href;
  variant?: 'plain' | 'brand' | 'ink';
  style?: object;
}) {
  return (
    <Card variant={variant} onPress={() => router.push(href)} style={{ ...styles.widget, ...style }}>
      <AppText variant="label" muted>
        {label}
      </AppText>
      {children}
    </Card>
  );
}

/** Küçük kutu: simge + ad + kısa durum. */
function MiniWidget({ icon, title, detail, href }: { icon: IconName; title: string; detail: string; href: Href }) {
  const c = useColors();
  return (
    <Card onPress={() => router.push(href)} style={styles.mini}>
      <Ionicons name={icon} size={22} color={c.primary} />
      <View style={{ flex: 1 }}>
        <AppText style={font('semibold')}>{title}</AppText>
        <AppText variant="caption" muted numberOfLines={1}>
          {detail}
        </AppText>
      </View>
    </Card>
  );
}

/** Yan yana iki (ya da daha çok) eşit genişlikte kutu. */
function Pair({ children }: { children: ReactNode }) {
  return (
    <View style={styles.pair}>
      {Children.map(children, (child) => (
        <View style={{ flex: 1 }}>{child}</View>
      ))}
    </View>
  );
}

// ───────────────────────── Öğrenci ─────────────────────────

async function loadStudent(user: PublicUser) {
  const [room, machines, mine, menu, leaves, faults, study] = await Promise.all([
    getMyRoom(user.id),
    listMachines(),
    getMyActive(user.id),
    getMenu(todayIso()),
    listMyLeaves(user.id),
    listMyFaults(user.id),
    listStudyRooms(),
  ]);
  return { room, machines, mine, menu, leaves, faults, study };
}

function StudentHome({ user }: { user: PublicUser }) {
  const load = useCallback(() => loadStudent(user), [user]);
  const { data, reload } = useFocusData(load, 'home/student');
  const room = data?.room;
  const subtitle = room ? `Oda ${room.number}, ${room.floor}. kat` : ROLE_LABELS[user.role];

  const hour = new Date().getHours();
  const meal = hour < 10 ? { label: 'Kahvaltı', text: data?.menu?.breakfast } : { label: 'Akşam yemeği', text: data?.menu?.dinner };
  const leave = data?.leaves.find((l) => l.status === 'beklemede') ?? data?.leaves[0];
  const openFaults = data?.faults.filter((f) => f.status !== 'cozuldu').length ?? 0;
  const inside = data?.study.find((s) => s.meInside);
  const myStudy = data?.study.find((s) => s.floor === room?.floor) ?? data?.study[0];

  return (
    <HomeFrame user={user} subtitle={subtitle} onRefresh={reload}>
      <LaundryWidget machines={data?.machines ?? []} mineId={data?.mine?.machineId} mineStart={data?.mine?.slotStart} />
      <Pair>
        <Widget label={meal.label} href="/menu" style={{ minHeight: 150 }}>
          <AppText variant="subtitle" numberOfLines={4} style={{ lineHeight: 22 }}>
            {meal.text || 'Bugün için menü girilmedi'}
          </AppText>
          <AppText variant="caption" muted>
            Haftanın menüsü
          </AppText>
        </Widget>
        <Widget label="İzinlerim" href="/student/leaves" variant="brand" style={{ minHeight: 150 }}>
          {leave ? (
            <>
              <AppText variant="subtitle" style={{ fontSize: 20, lineHeight: 25 }}>
                {formatDay(leave.startDate)} – {formatDay(leave.endDate)}
              </AppText>
              <AppText variant="caption">{LEAVE_STATUS_LABELS[leave.status]}</AppText>
            </>
          ) : (
            <>
              <AppText variant="subtitle">Talep yok</AppText>
              <AppText variant="caption">Yeni izin iste</AppText>
            </>
          )}
        </Widget>
      </Pair>
      <Pair>
        <MiniWidget icon="construct-outline" title="Arıza" detail={openFaults ? `${openFaults} açık` : 'Açık arıza yok'} href="/student/faults" />
        <MiniWidget
          icon="book-outline"
          title="Etüt"
          detail={inside ? 'Şu an içeridesin' : myStudy ? `${Math.max(myStudy.capacity - myStudy.inside, 0)} yer boş` : 'Salonlar'}
          href="/student/study"
        />
      </Pair>
      <MiniWidget
        icon="bed-outline"
        title="Odam"
        detail={room ? `Oda ${room.number}, yatak ${room.bed}` : 'Henüz odaya atanmadın'}
        href="/student/room"
      />
    </HomeFrame>
  );
}

function LaundryWidget({ machines, mineId, mineStart }: { machines: Machine[]; mineId?: string; mineStart?: string }) {
  const c = useColors();
  const free = machines.filter((m) => m.state === 'bos').length;
  const mineName = machines.find((m) => m.id === mineId)?.name;
  return (
    <Widget label="Çamaşırhane" href="/student/laundry">
      <View style={{ flexDirection: 'row', gap: spacing.sm, marginVertical: 6 }}>
        {machines.map((m) => {
          const mine = m.id === mineId;
          const bg = mine ? c.ink : m.state === 'bos' ? c.primarySoft : c.surfaceAlt;
          const fg = mine ? c.onInk : c.text;
          const status = mine ? 'Senin' : m.state === 'bos' ? 'Boş' : m.until ? hhmm(m.until) : 'Dolu';
          const statusColor = mine ? c.inkAccent : m.state === 'bos' ? c.onPrimarySoft : c.textMuted;
          return (
            <View key={m.id} style={[styles.machine, { backgroundColor: bg }]}>
              <Text numberOfLines={1} style={[font('semibold'), { color: fg, fontSize: 14 }]}>
                {m.name.replace(/makine\s*/i, 'M')}
              </Text>
              <Text style={[font('regular'), { color: statusColor, fontSize: 12 }]}>{status}</Text>
            </View>
          );
        })}
      </View>
      <AppText>
        {mineName && mineStart ? `Rezervasyonun ${hhmm(mineStart)}'de, ${mineName}` : `${free} makine boş`}
      </AppText>
    </Widget>
  );
}

// ───────────────────────── Yurt görevlisi ─────────────────────────

async function loadStaff() {
  const [pending, rooms, menu, students] = await Promise.all([
    listPendingLeaves(),
    listRooms(),
    getMenu(todayIso()),
    listUsers('ogrenci'),
  ]);
  const capacity = rooms.reduce((s, r) => s + r.capacity, 0);
  const occupied = rooms.reduce((s, r) => s + r.occupied, 0);
  return { pending, capacity, occupied, menu, students: students.filter((s) => s.active).length };
}

function StaffHome({ user }: { user: PublicUser }) {
  const c = useColors();
  const { data, reload } = useFocusData(loadStaff, 'home/staff');
  const next = data?.pending[0];
  const pct = data && data.capacity ? Math.round((data.occupied / data.capacity) * 100) : 0;

  return (
    <HomeFrame user={user} subtitle={ROLE_LABELS[user.role]} onRefresh={reload}>
      <Widget label="İzin onayları" href="/staff/leaves" variant="brand" style={{ minHeight: 150 }}>
        <Text style={[font('semibold'), { color: c.primaryText, fontSize: 40, lineHeight: 46 }]}>
          {data?.pending.length ?? '–'}
          <Text style={[font('regular'), { fontSize: 16 }]}> talep bekliyor</Text>
        </Text>
        <AppText variant="caption" numberOfLines={1}>
          {next ? `Sıradaki: ${next.studentName}, ${formatDay(next.startDate)} – ${formatDay(next.endDate)}` : 'Bekleyen talep yok'}
        </AppText>
      </Widget>
      <Pair>
        <Widget label="Doluluk" href="/staff/rooms" style={{ minHeight: 140 }}>
          <Text style={[font('semibold'), { color: c.text, fontSize: 28 }]}>
            {data?.occupied ?? '–'}
            <Text style={[font('regular'), { color: c.textMuted, fontSize: 15 }]}> / {data?.capacity ?? '–'} yatak</Text>
          </Text>
          <View style={[styles.bar, { backgroundColor: c.primarySoft }]}>
            <View style={{ width: `${pct}%`, height: '100%', borderRadius: 4, backgroundColor: c.primary }} />
          </View>
        </Widget>
        <Widget label="Yemek menüsü" href="/staff/menu" style={{ minHeight: 140 }}>
          <AppText variant="subtitle" style={{ lineHeight: 22 }}>
            {data?.menu ? 'Bugünün menüsü girildi' : 'Bugün için menü girilmedi'}
          </AppText>
          <AppText variant="caption" style={{ color: c.primary, ...font('semibold') }}>
            Menü gir
          </AppText>
        </Widget>
      </Pair>
      <Pair>
        <MiniWidget icon="people-outline" title="Öğrenciler" detail={data ? `${data.students} kayıtlı` : ''} href="/staff/students" />
        <MiniWidget icon="qr-code-outline" title="QR kodları" detail="Makine, etüt" href="/staff/qr-codes" />
      </Pair>
    </HomeFrame>
  );
}

// ───────────────────────── Teknik personel ─────────────────────────

function TechHome({ user }: { user: PublicUser }) {
  const c = useColors();
  const load = useCallback(() => listAssignedFaults(user.id), [user.id]);
  const { data, reload } = useFocusData(load, 'home/tech');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const count = (s: string) => data?.filter((f) => f.status === s).length ?? 0;
  // Liste en eski üstte gelir: sıradaki iş en eski bekleyen talep.
  const next = data?.find((f) => f.status === 'beklemede');
  // Üzerinde çalışılan işler ana ekranda kalır, "Çözüldü" tek dokunuşla işaretlenir.
  const working = (data ?? []).filter((f) => f.status === 'islemde');
  const others = (data ?? []).filter((f) => f.status === 'beklemede' && f.id !== next?.id).slice(0, 3);

  async function setStatus(id: string, status: 'islemde' | 'cozuldu') {
    setError(null);
    setBusy(true);
    try {
      await updateFaultStatus(id, user.id, status);
      await reload();
    } catch (e) {
      setError(e instanceof AppError ? e.message : 'Durum güncellenemedi.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <HomeFrame user={user} subtitle={ROLE_LABELS[user.role]} onRefresh={reload}>
      <View style={styles.pair}>
        {(
          [
            ['beklemede', 'Bekliyor'],
            ['islemde', 'İşlemde'],
            ['cozuldu', 'Çözülen'],
          ] as const
        ).map(([s, label]) => (
          <Card
            key={s}
            onPress={() => router.push({ pathname: '/tech/faults', params: { durum: s } })}
            style={{ flex: 1, minHeight: 92, justifyContent: 'space-between' }}>
            <AppText variant="label" muted>
              {label}
            </AppText>
            <Text style={[font('semibold'), { fontSize: 30, color: s === 'cozuldu' ? c.primary : c.text }]}>{count(s)}</Text>
          </Card>
        ))}
      </View>

      <ErrorText>{error}</ErrorText>
      {working.length > 0 && (
        <>
          <AppText variant="subtitle" style={{ marginTop: spacing.xs }}>
            Şu an yaptığın {working.length > 1 ? 'işler' : 'iş'}
          </AppText>
          {working.map((f) => (
            <Card key={f.id} variant="ink" style={{ gap: spacing.sm }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={[font('medium'), { color: c.inkAccent, fontSize: 13 }]}>{FAULT_CATEGORY_LABELS[f.category]}</Text>
                <AppText variant="caption" muted>
                  {formatDateTime(f.createdAt)}
                </AppText>
              </View>
              <AppText variant="title" style={{ fontSize: 22 }}>
                {f.roomNumber ? `Oda ${f.roomNumber}` : f.studentName}
              </AppText>
              <AppText muted>{f.description}</AppText>
              <Button
                title="Çözüldü olarak işaretle"
                icon="checkmark-done"
                variant="light"
                loading={busy}
                onPress={() => setStatus(f.id, 'cozuldu')}
                style={{ marginTop: spacing.xs }}
              />
            </Card>
          ))}
        </>
      )}
      <AppText variant="subtitle" style={{ marginTop: spacing.xs }}>
        Sıradaki iş
      </AppText>
      {next ? (
        <Card variant={working.length > 0 ? 'plain' : 'ink'} style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[font('medium'), { color: working.length > 0 ? c.primary : c.inkAccent, fontSize: 13 }]}>
              {FAULT_CATEGORY_LABELS[next.category]}
            </Text>
            <AppText variant="caption" muted>
              {formatDateTime(next.createdAt)}
            </AppText>
          </View>
          <AppText variant="title" style={{ fontSize: 22 }}>
            {next.roomNumber ? `Oda ${next.roomNumber}` : next.studentName}
          </AppText>
          <AppText muted>{next.description}</AppText>
          <Button
            title="İşe başla"
            icon="play"
            variant={working.length > 0 ? 'soft' : 'light'}
            loading={busy}
            onPress={() => setStatus(next.id, 'islemde')}
            style={{ marginTop: spacing.xs }}
          />
        </Card>
      ) : (
        <Card>
          <AppText muted>Bekleyen iş yok.</AppText>
        </Card>
      )}

      {others.length > 0 && (
        <>
          <AppText variant="subtitle" style={{ marginTop: spacing.xs }}>
            Bekleyen diğer işler
          </AppText>
          <Card style={{ padding: 0, gap: 0 }}>
            {others.map((f, i) => (
              <Pressable
                key={f.id}
                accessibilityRole="button"
                onPress={() => router.push('/tech/faults')}
                style={[styles.jobRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border }]}>
                <View style={{ flex: 1 }}>
                  <AppText style={font('semibold')}>{f.roomNumber ? `Oda ${f.roomNumber}` : f.studentName}</AppText>
                  <AppText variant="caption" muted numberOfLines={1}>
                    {FAULT_CATEGORY_LABELS[f.category]}. {f.description}
                  </AppText>
                </View>
                <Badge label="Bekliyor" tone="warning" />
              </Pressable>
            ))}
          </Card>
        </>
      )}
    </HomeFrame>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xs },
  hello: { fontSize: 20, ...font('semibold') },
  headerSub: { fontSize: 13, ...font('medium') },
  widget: { justifyContent: 'space-between', gap: spacing.sm },
  mini: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 76 },
  pair: { flexDirection: 'row', gap: spacing.md },
  machine: { flex: 1, minHeight: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  bar: { height: 8, borderRadius: 4, overflow: 'hidden' },
  jobRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: 14 },
});
