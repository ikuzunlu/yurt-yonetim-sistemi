import { useCallback, useEffect, useState } from 'react';

import { fonts } from '@/core/theme';
import { AppText, Button, Card, ErrorText, Row, Screen, SuccessText, TextField } from '@/components/ui';
import { AppError } from '@/core/collection';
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
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (data) setDays(data);
  }, [data]);

  function edit(id: string, field: 'breakfast' | 'dinner', text: string) {
    setSaved(false);
    setDays((prev) => prev.map((d) => (d.id === id ? { ...d, [field]: text } : d)));
  }

  async function save() {
    setError(null);
    setSaving(true);
    try {
      await saveWeek(days);
      setSaved(true);
    } catch (e) {
      setError(e instanceof AppError ? e.message : 'Menü kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  }

  function changeWeek(delta: number) {
    setSaved(false);
    setWeek((w) => addDays(w, delta * 7));
  }

  return (
    <Screen title="Menü Gir" subtitle="Haftalık kahvaltı ve akşam yemeği">
      <Row style={{ justifyContent: 'space-between' }}>
        <Button small variant="soft" icon="chevron-back" title="Önceki" onPress={() => changeWeek(-1)} />
        <AppText style={{ fontFamily: fonts.semibold }}>
          {formatDay(week)} – {formatDay(addDays(week, 6))}
        </AppText>
        <Button small variant="soft" icon="chevron-forward" title="Sonraki" onPress={() => changeWeek(1)} />
      </Row>
      {days.map((d) => (
        <Card key={d.id} style={{ gap: 8 }}>
          <AppText variant="subtitle" style={{ textTransform: 'capitalize' }}>
            {formatDayLong(d.id)}
          </AppText>
          <TextField label="Kahvaltı" icon="sunny-outline" value={d.breakfast} onChangeText={(t) => edit(d.id, 'breakfast', t)} multiline />
          <TextField label="Akşam yemeği" icon="moon-outline" value={d.dinner} onChangeText={(t) => edit(d.id, 'dinner', t)} multiline />
        </Card>
      ))}
      <ErrorText>{error}</ErrorText>
      <SuccessText>{saved ? 'Menü kaydedildi.' : null}</SuccessText>
      <Button title="Haftayı kaydet" icon="save-outline" onPress={save} loading={saving} />
    </Screen>
  );
}
