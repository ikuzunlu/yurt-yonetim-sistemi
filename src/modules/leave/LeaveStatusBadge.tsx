import { Badge, type Tone } from '@/components/ui';
import type { IconName } from '@/core/theme';

import { LEAVE_STATUS_LABELS, type LeaveStatus } from './leaveRepository';

export const LEAVE_TONES: Record<LeaveStatus, Tone> = { beklemede: 'warning', onaylandi: 'success', reddedildi: 'danger' };
const ICONS: Record<LeaveStatus, IconName> = { beklemede: 'time', onaylandi: 'checkmark-circle', reddedildi: 'close-circle' };

export function LeaveStatusBadge({ status }: { status: LeaveStatus }) {
  return <Badge label={LEAVE_STATUS_LABELS[status]} tone={LEAVE_TONES[status]} icon={ICONS[status]} />;
}
