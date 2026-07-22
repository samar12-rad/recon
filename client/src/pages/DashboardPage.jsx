import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { dashboardApi, exportApi } from '../api/dashboard.js';
import { StatCard } from '../components/StatCard.jsx';
import { TrendChart } from '../charts/TrendChart.jsx';
import { SeverityPie } from '../charts/SeverityPie.jsx';
import { AgingBarChart } from '../charts/AgingBarChart.jsx';
import { inr } from '../utils/format.js';

export function DashboardPage() {
  const { data: summary, isLoading } = useQuery({ queryKey: ['summary'], queryFn: dashboardApi.summary, refetchInterval: 15000 });
  const { data: trend } = useQuery({ queryKey: ['trend'], queryFn: () => dashboardApi.trend(30) });
  const { data: severity } = useQuery({ queryKey: ['severity'], queryFn: dashboardApi.severityBreakdown });
  const { data: aging } = useQuery({ queryKey: ['aging'], queryFn: dashboardApi.aging });

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Live view of reconciliation health across all customers</p>
        </div>
        <div className="page-actions">
          <a className="btn" href={exportApi.csvUrl}>Export CSV</a>
          <Link className="btn btn-primary" to="/data">Run reconciliation</Link>
        </div>
      </div>

      <div className="kpi-grid">
        <StatCard label="Match rate" value={`${summary?.match_rate ?? 0}%`} loading={isLoading} />
        <StatCard label="Matched invoices" value={summary?.matched_count} loading={isLoading} />
        <StatCard label="Mismatches" value={summary?.mismatched_count} loading={isLoading} />
        <StatCard label="Unresolved items" value={summary?.unresolved_count} loading={isLoading} />
        <StatCard label="Blocked capital" value={inr(summary?.blocked_working_capital)} loading={isLoading} />
        <StatCard label="Open claims" value={summary?.open_claims} loading={isLoading} />
      </div>

      <div className="grid-charts">
        <div className="card">
          <div className="card-header"><h3>Reconciliation trend (30 days)</h3></div>
          <div className="card-pad"><TrendChart data={trend?.data} /></div>
        </div>
        <div className="card">
          <div className="card-header"><h3>Open mismatches by severity</h3></div>
          <div className="card-pad"><SeverityPie data={severity?.data} /></div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h3>Unresolved mismatches by age</h3></div>
        <div className="card-pad"><AgingBarChart data={aging?.data} /></div>
      </div>
    </div>
  );
}
