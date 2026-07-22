import { useQuery } from '@tanstack/react-query';
import { jobsApi } from '../api/jobs.js';

const ACTIVE_STATUSES = new Set(['queued', 'running']);

export function useJobPolling(jobId, { onSettled } = {}) {
  return useQuery({
    queryKey: ['job', jobId],
    queryFn: async () => {
      const { data } = await jobsApi.get(jobId);
      if (!ACTIVE_STATUSES.has(data.status)) onSettled?.(data);
      return data;
    },
    enabled: Boolean(jobId),
    refetchInterval: (query) => (ACTIVE_STATUSES.has(query.state.data?.status) ? 700 : false),
  });
}
