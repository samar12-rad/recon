import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { mismatchesApi } from '../api/mismatches.js';
import { Badge } from '../components/Badge.jsx';
import { Pagination } from '../components/Pagination.jsx';
import { TableSkeleton } from '../components/Skeleton.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { inr } from '../utils/format.js';

const LIMIT = 20;

export function MismatchesPage() {
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('');
  const [offset, setOffset] = useState(0);
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['mismatches', search, severity, offset],
    queryFn: () => mismatchesApi.list({ search: search || undefined, severity: severity || undefined, limit: LIMIT, offset }),
  });

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Mismatches</h1>
          <p className="page-subtitle">Reconciliation results that need review or resolution</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ gap: 10 }}>
          <input className="input" style={{ maxWidth: 260 }} placeholder="Search invoice or customer..." value={search}
            onChange={(e) => { setSearch(e.target.value); setOffset(0); }} />
          <select className="input" style={{ maxWidth: 160 }} value={severity} onChange={(e) => { setSeverity(e.target.value); setOffset(0); }}>
            <option value="">All severities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        {isLoading ? <TableSkeleton cols={7} /> : data?.data.length === 0 ? (
          <EmptyState title="No mismatches" hint="Everything is reconciled — nice." />
        ) : (
          <table className="data-table">
            <thead><tr><th>Invoice #</th><th>Customer</th><th className="num">Marico</th><th className="num">Customer</th><th className="num">Diff</th><th>Severity</th><th>Status</th></tr></thead>
            <tbody>
              {data?.data.map((m) => (
                <tr key={m.id} className="clickable" onClick={() => navigate(`/mismatches/${m.id}`)}>
                  <td>{m.invoice_number}</td>
                  <td>{m.customer_code}</td>
                  <td className="num">{inr(m.marico_amount)}</td>
                  <td className="num">{inr(m.customer_amount)}</td>
                  <td className="num">{inr(Math.abs(m.amount_difference))}</td>
                  <td><Badge>{m.severity}</Badge></td>
                  <td><Badge>{m.resolution_status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pagination total={data.total} limit={LIMIT} offset={offset} onChange={setOffset} />}
      </div>
    </div>
  );
}
