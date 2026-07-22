import { Skeleton } from './Skeleton.jsx';

export function StatCard({ label, value, hint, loading }) {
  return (
    <div className="kpi-card">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{loading ? <Skeleton height={26} width={60} /> : value}</div>
      {hint && !loading && <div className="kpi-hint">{hint}</div>}
    </div>
  );
}
