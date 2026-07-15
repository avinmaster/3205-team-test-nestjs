import { useListJobsQuery } from '../api/jobsApi';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setActiveJobId } from '../store/uiSlice';
import { StatusBadge } from './StatusBadge';

const LIST_POLL_INTERVAL_MS = 5000;

export function JobList() {
  const { data: jobs, isLoading, error } = useListJobsQuery(undefined, {
    pollingInterval: LIST_POLL_INTERVAL_MS,
  });
  const activeJobId = useAppSelector((state) => state.ui.activeJobId);
  const dispatch = useAppDispatch();

  if (isLoading) return <p>Loading jobs…</p>;
  if (error) return <p className="error-text">Failed to load jobs.</p>;
  if (!jobs || jobs.length === 0) return <p className="muted">No jobs yet. Create one above.</p>;

  return (
    <ul className="job-list">
      {jobs.map((job) => (
        <li key={job.id}>
          <button
            type="button"
            className={`job-list__item${job.id === activeJobId ? ' job-list__item--active' : ''}`}
            onClick={() => dispatch(setActiveJobId(job.id))}
          >
            <span className="job-list__id">{job.id.slice(0, 8)}</span>
            <span className="job-list__date">{new Date(job.createdAt).toLocaleString()}</span>
            <StatusBadge status={job.status} />
            <span className="job-list__stats">
              {job.successCount}✓ / {job.errorCount}✗ / {job.totalUrls} total
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
