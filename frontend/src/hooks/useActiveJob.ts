import { useEffect, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query/react';
import { useGetJobQuery } from '../api/jobsApi';
import { isTerminalStatus } from '../types/job';

const POLL_INTERVAL_MS = 2000;

/**
 * Polls GET /api/jobs/:id every POLL_INTERVAL_MS while the job is non-terminal,
 * and stops automatically once it reaches a terminal status.
 *
 * RTK Query keys its cache by the query argument (the jobId), so switching
 * `jobId` (or passing null, via skipToken) immediately unsubscribes from the
 * previous job's polling — an in-flight response for the old id is cached
 * under the old id and can never overwrite the newly active job's state.
 */
export function useActiveJob(jobId: string | null) {
  const [pollingInterval, setPollingInterval] = useState(POLL_INTERVAL_MS);

  const result = useGetJobQuery(jobId ?? skipToken, { pollingInterval });

  useEffect(() => {
    setPollingInterval(POLL_INTERVAL_MS);
  }, [jobId]);

  useEffect(() => {
    if (result.data && isTerminalStatus(result.data.status)) {
      setPollingInterval(0);
    }
  }, [result.data]);

  const isTerminal = result.data ? isTerminalStatus(result.data.status) : false;

  return { ...result, isTerminal };
}
