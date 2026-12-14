import { View } from 'react-native';

import { AppText, Card, IconBubble, Meta, Row } from '@/components/ui';
import { formatDateTime } from '@/core/dates';

import { FAULT_CATEGORY_LABELS, type FaultWithNames } from './faultRepository';
import { FAULT_CATEGORY_ICONS, FaultStatusBadge } from './FaultStatusBadge';

/** Öğrencinin gördüğü arıza kartı; kimin bildirdiğini de gösterir (mine = kendi bildirimi). */
export function StudentFaultCard({ fault: f, mine }: { fault: FaultWithNames; mine: boolean }) {
  return (
    <Card>
      <Row style={{ gap: 12 }}>
        <IconBubble icon={FAULT_CATEGORY_ICONS[f.category]} size={32} />
        <View style={{ flex: 1, gap: 4 }}>
          <AppText variant="subtitle">{FAULT_CATEGORY_LABELS[f.category]}</AppText>
          <FaultStatusBadge status={f.status} />
        </View>
      </Row>
      <AppText style={{ marginTop: 6 }}>{f.description}</AppText>
      <Row style={{ flexWrap: 'wrap', columnGap: 14, rowGap: 4 }}>
        <Meta icon="megaphone-outline">Bildiren: {mine ? 'Sen' : f.studentName}</Meta>
        {f.roomNumber ? <Meta icon="bed-outline">Oda {f.roomNumber}</Meta> : null}
        <Meta icon="time-outline">{formatDateTime(f.createdAt)}</Meta>
        {f.assigneeName ? <Meta icon="construct-outline">Teknik: {f.assigneeName}</Meta> : null}
      </Row>
    </Card>
  );
}
