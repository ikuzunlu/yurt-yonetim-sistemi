import { Badge, type Tone } from '@/components/ui';

import { LEAVE_STATUS_LABELS, type LeaveStatus } from './leaveRepository';

const TONES: Record<LeaveStatus, Tone> = { beklemede: 'warning', onaylandi: 'success', reddedildi: 'danger' };

export function LeaveStatusBadge({ status }: { status: LeaveStatus }) {
  return <Badge label={LEAVE_STATUS_LABELS[status]} tone={TONES[status]} />;
}
