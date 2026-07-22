const TONE_MAP = {
  resolved: 'success', paid: 'success', approved: 'success', matched: 'success', exact: 'success', low: 'success',
  open: 'warning', submitted: 'warning', pending: 'warning', medium: 'warning', pending_reconciliation: 'warning',
  in_progress: 'info', under_review: 'info', adjustment_created: 'info',
  escalated: 'danger', rejected: 'danger', disputed: 'danger', high: 'danger', unmatched: 'danger',
};

export function Badge({ children, tone }) {
  const resolvedTone = tone || TONE_MAP[String(children).toLowerCase()] || 'neutral';
  return <span className={`badge badge-${resolvedTone}`}>{String(children).replaceAll('_', ' ')}</span>;
}
