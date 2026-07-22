import { useJobPolling } from '../hooks/useJobPolling.js';

export function JobProgress({ jobId, label, onSettled }) {
  const { data: job } = useJobPolling(jobId, { onSettled });
  if (!job) return null;

  const pct = job.total ? Math.round((job.processed / job.total) * 100) : job.status === 'completed' ? 100 : 0;

  return (
    <div className="card card-pad" style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
        <strong>{label}</strong>
        <span style={{ color: 'var(--color-text-muted)' }}>
          {job.status === 'completed' ? 'Done' : job.status === 'failed' ? 'Failed' : `${job.processed}/${job.total || '?'}`}
        </span>
      </div>
      <div className="progress-bar">
        <div style={{ width: `${job.status === 'failed' ? 100 : pct}%`, background: job.status === 'failed' ? 'var(--color-danger)' : undefined }} />
      </div>
      {job.status === 'failed' && <div className="field-error" style={{ marginTop: 8 }}>{job.error}</div>}
    </div>
  );
}
