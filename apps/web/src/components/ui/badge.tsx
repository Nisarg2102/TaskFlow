import type { TaskPriority, TaskStatus } from '@tasky/contracts';
import type { ReactNode } from 'react';

export type BadgeVariant =
  | 'neutral'
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'review';

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-300',
  primary: 'bg-red-50 text-[#760009] border-red-200',
  secondary: 'bg-blue-50 text-[#1d4ed8] border-blue-200',
  success: 'bg-green-50 text-[#15803d] border-green-200',
  warning: 'bg-amber-50 text-[#a16207] border-amber-200',
  danger: 'bg-red-100 text-red-800 border-red-300',
  review: 'bg-purple-50 text-[#9333ea] border-purple-200',
};

const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  UNDER_REVIEW: 'Pending Verification',
  REOPENED: 'Reopened',
  COMPLETED: 'Completed',
};

const TASK_STATUS_VARIANTS: Record<TaskStatus, BadgeVariant> = {
  ASSIGNED: 'neutral',
  IN_PROGRESS: 'secondary',
  UNDER_REVIEW: 'review',
  REOPENED: 'warning',
  COMPLETED: 'success',
};

export function Badge({
  variant = 'neutral',
  className = '',
  children,
}: {
  readonly variant?: BadgeVariant;
  readonly className?: string;
  readonly children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-[4px] border px-2 py-0.5 text-xs font-medium leading-5 ${BADGE_CLASSES[variant]} ${className}`.trim()}
    >
      {children}
    </span>
  );
}

export function TaskStatusBadge({ status }: { readonly status: TaskStatus }) {
  return (
    <Badge variant={TASK_STATUS_VARIANTS[status]}>
      {TASK_STATUS_LABELS[status]}
    </Badge>
  );
}

export function TaskPriorityBadge({
  priority,
}: {
  readonly priority: TaskPriority;
}) {
  return (
    <Badge variant={priority === 'URGENT' ? 'danger' : 'neutral'}>
      {priority === 'URGENT' ? 'Urgent' : 'Normal'}
    </Badge>
  );
}
