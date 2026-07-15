import type { JobStatus, UrlCheckStatus } from '../types/job';

const COLORS: Record<JobStatus | UrlCheckStatus, string> = {
  pending: '#9aa5b1',
  in_progress: '#2b6cb0',
  completed: '#2f855a',
  success: '#2f855a',
  cancelled: '#a0522d',
  failed: '#c53030',
  error: '#c53030',
};

interface StatusBadgeProps {
  status: JobStatus | UrlCheckStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className="status-badge" style={{ backgroundColor: COLORS[status] }} data-testid="status-badge">
      {status.replace('_', ' ')}
    </span>
  );
}
