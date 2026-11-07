import { useCallback, useEffect, useState } from 'react';

import { AppText, Button, Card, Row, Screen, TextField } from '@/components/ui';
import { addDays, formatDay, formatDayLong, todayIso, weekStart } from '@/core/dates';
import { useFocusData } from '@/core/useFocusData';
import { RoleGate } from '@/modules/auth/RoleGate';
import { getWeek, saveWeek, type MenuDay } from '@/modules/menu/menuRepository';

/** FR-26: görevli haftalık kahvaltı ve akşam yemeği menüsünü girer. */
export default function MenuEditScreen() {
  return <RoleGate roles={['gorevli']}>{() => <MenuEdit />}</RoleGate>;
}

function MenuEdit() {
  const [week, setWeek] = useState(weekStart(todayIso()));
  const load = useCallback(() => getWeek(week), [week]);
  const { data } = useFocusData(load);
  const [days, setDays] = useState<MenuDay[]>([]);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setDays(data);
  }, [data]);

  function edit(id: string, field: 'breakfast' | 'dinner', text: string) {
    setSaved(false);
    setDays((prev) => prev.map((d) => (d.id === id ? { ...d, [field]: text } : d)));
  }

  async function save() {
    setSaving(true);
    await saveWeek(days);
    setSaving(false);
    setSaved(true);
  }

  function changeWeek(delta: number) {
    setSaved(false);
    setWeek((w) => addDays(w, delta * 7));
  }

  return (
    <Screen title="Menü Gir">
      <Row style={{ justifyContent: 'space-between' }}>
        <Button small variant="outline" title="‹ Önceki" onPress={() => changeWeek(-1)} />
        <AppText style={{ fontWeight: '600' }}>
          {formatDay(week)} – {formatDay(addDays(week, 6))}
        </AppText>
        <Button small variant="outline" title="Sonraki ›" onPress={() => changeWeek(1)} />
      </Row>
      {days.map((d) => (
        <Card key={d.id} style={{ gap: 8 }}>
          <AppText variant="subtitle">{formatDayLong(d.id)}</AppText>
          <TextField label="Kahvaltı" value={d.breakfast} onChangeText={(t) => edit(d.id, 'breakfast', t)} multiline />
          <TextField label="Akşam yemeği" value={d.dinner} onChangeText={(t) => edit(d.id, 'dinner', t)} multiline />
        </Card>
      ))}
      {saved && <AppText style={{ fontWeight: '600' }}>Menü kaydedildi.</AppText>}
      <Button title="Haftayı kaydet" onPress={save} loading={saving} />
    </Screen>
  );
}
