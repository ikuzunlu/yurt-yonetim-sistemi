import { Badge, Tabs, type Tone } from '@/components/ui';
import type { IconName } from '@/core/theme';

import { FAULT_STATUS_LABELS, type FaultCategory, type FaultStatus } from './faultRepository';

export const FAULT_TONES: Record<FaultStatus, Tone> = { beklemede: 'warning', islemde: 'primary', cozuldu: 'success' };
export const FAULT_STATUS_ICONS: Record<FaultStatus, IconName> = {
  beklemede: 'time',
  islemde: 'build',
  cozuldu: 'checkmark-circle',
};
export const FAULT_CATEGORY_ICONS: Record<FaultCategory, IconName> = {
  elektrik: 'flash',
  su: 'water',
  isitma: 'flame',
  mobilya: 'bed',
  internet: 'wifi',
  diger: 'ellipsis-horizontal-circle',
};

const STATUSES: FaultStatus[] = ['beklemede', 'islemde', 'cozuldu'];

/** Beklemede / İşlemde / Çözüldü sekmeleri; her sekmede o durumdaki talep sayısı. */
export function FaultStatusTabs({
  faults,
  value,
  onChange,
}: {
  faults: { status: FaultStatus }[];
  value: FaultStatus;
  onChange: (s: FaultStatus) => void;
}) {
  return (
    <Tabs
      value={value}
      onChange={onChange}
      tabs={STATUSES.map((s) => ({
        value: s,
        label: FAULT_STATUS_LABELS[s],
        icon: FAULT_STATUS_ICONS[s],
        count: faults.filter((f) => f.status === s).length,
        color: TAB_COLORS[s],
      }))}
    />
  );
}

const TAB_COLORS: Record<FaultStatus, string> = { beklemede: '#D97706', islemde: '#5B5BD6', cozuldu: '#059669' };

export function FaultStatusBadge({ status }: { status: FaultStatus }) {
  return <Badge label={FAULT_STATUS_LABELS[status]} tone={FAULT_TONES[status]} icon={FAULT_STATUS_ICONS[status]} />;
}
