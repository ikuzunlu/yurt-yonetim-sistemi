import { Badge, type Tone } from '@/components/ui';

import { FAULT_STATUS_LABELS, type FaultStatus } from './faultRepository';

const TONES: Record<FaultStatus, Tone> = { beklemede: 'warning', islemde: 'primary', cozuldu: 'success' };

export function FaultStatusBadge({ status }: { status: FaultStatus }) {
  return <Badge label={FAULT_STATUS_LABELS[status]} tone={TONES[status]} />;
}
