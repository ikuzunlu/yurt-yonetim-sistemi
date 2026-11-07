import { Badge, type Tone } from '@/components/ui';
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

export function FaultStatusBadge({ status }: { status: FaultStatus }) {
  return <Badge label={FAULT_STATUS_LABELS[status]} tone={FAULT_TONES[status]} icon={FAULT_STATUS_ICONS[status]} />;
}
