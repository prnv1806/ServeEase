import React from 'react';
import {
  AlertCircle,
  Ban,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  PlayCircle,
  XCircle,
} from 'lucide-react';
import { cn } from '../lib/utils.js';

const SCHEDULED_PILL =
  'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A] dark:bg-[#451A03] dark:text-[#FCD34D] dark:border-[#78350F]';
const IN_PROGRESS_PILL =
  'bg-[#FFEDD5] text-[#9A3412] border-[#FED7AA] dark:bg-[#431407] dark:text-[#FDBA74] dark:border-[#7C2D12]';
const COMPLETED_PILL =
  'bg-[#D1FAE5] text-[#065F46] border-[#A7F3D0] dark:bg-[#064E3B] dark:text-[#6EE7B7] dark:border-[#065F46]';
const CANCELLED_PILL =
  'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA] dark:bg-[#450A0A] dark:text-[#FCA5A5] dark:border-[#7F1D1D]';

const STATUS_META = {
  REQUESTED: { icon: Clock, classes: SCHEDULED_PILL },
  ACCEPTED: { icon: Check, classes: SCHEDULED_PILL },
  PENDING: { icon: Clock, classes: SCHEDULED_PILL },
  IN_PROGRESS: { icon: PlayCircle, classes: IN_PROGRESS_PILL },
  IN_REVIEW: { icon: Eye, classes: IN_PROGRESS_PILL },
  COMPLETED: { icon: CheckCircle2, classes: COMPLETED_PILL },
  APPROVED: { icon: CheckCircle2, classes: COMPLETED_PILL },
  RESOLVED: { icon: CheckCircle2, classes: COMPLETED_PILL },
  REJECTED: { icon: XCircle, classes: CANCELLED_PILL },
  CANCELLED: { icon: Ban, classes: CANCELLED_PILL },
  OPEN: { icon: AlertCircle, classes: CANCELLED_PILL },
};

export default function StatusBadge({ status, className }) {
  const meta = STATUS_META[status] || {
    icon: Clock,
    classes: SCHEDULED_PILL,
  };
  const Icon = meta.icon;
  const label = (status || '').replace(/_/g, ' ');

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border whitespace-nowrap',
        meta.classes,
        className
      )}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
