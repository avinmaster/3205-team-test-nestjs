import { useCancelJobMutation } from '../api/jobsApi';
import { useActiveJob } from '../hooks/useActiveJob';
import { useAppSelector } from '../store/hooks';
import { StatusBadge } from './StatusBadge';
import { ProgressBar } from './ProgressBar';

const NON_TERMINAL_URL_STATUSES = new Set(['pending', 'in_progress']);

export function JobDetails() {
  const activeJobId = useAppSelector((state) => state.ui.activeJobId);
  const { data: job, isLoading, isTerminal } = useActiveJob(activeJobId);
  const [cancelJob, { isLoading: isCancelling }] = useCancelJobMutation();

  if (!activeJobId) return <p className="muted">Select a job from the list, or create a new one.</p>;
  if (isLoading && !job) return <p>Loading job…</p>;
  if (!job) return <p className="error-text">Job not found.</p>;

  const doneCount = job.urls.filter((u) => !NON_TERMINAL_URL_STATUSES.has(u.status)).length;

  return (
    <div className="job-details">
      <div className="job-details__header">
        <h2>Job {job.id.slice(0, 8)}</h2>
        <StatusBadge status={job.status} />
        {!isTerminal && (
          <button type="button" onClick={() => cancelJob(job.id)} disabled={isCancelling}>
            {isCancelling ? 'Cancelling…' : 'Отменить задание'}
          </button>
        )}
      </div>

      <ProgressBar done={doneCount} total={job.urls.length} />

      <table className="job-details__table">
        <thead>
          <tr>
            <th>URL</th>
            <th>Status</th>
            <th>HTTP</th>
            <th>Duration</th>
            <th>Error</th>
          </tr>
        </thead>
        <tbody>
          {job.urls.map((u) => (
            <tr key={u.url}>
              <td className="job-details__url">{u.url}</td>
              <td>
                <StatusBadge status={u.status} />
              </td>
              <td>{u.httpStatus ?? '—'}</td>
              <td>{u.durationMs !== null ? `${u.durationMs}ms` : '—'}</td>
              <td className="job-details__error">{u.errorMessage ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
