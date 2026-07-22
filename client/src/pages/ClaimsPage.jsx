import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { claimsApi } from '../api/claims.js';
import { Badge } from '../components/Badge.jsx';
import { Pagination } from '../components/Pagination.jsx';
import { TableSkeleton } from '../components/Skeleton.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { inr, dateFmt } from '../utils/format.js';

const LIMIT = 20;
const STATUSES = ['submitted', 'under_review', 'approved', 'rejected', 'adjustment_created', 'paid'];

export function ClaimsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [offset, setOffset] = useState(0);
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['claims', search, status, offset],
    queryFn: () => claimsApi.list({ search: search || undefined, status: status || undefined, limit: LIMIT, offset }),
  });

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Claims</h1>
          <p className="page-subtitle">Customer claims raised from mismatches</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ gap: 10 }}>
          <input className="input" style={{ maxWidth: 260 }} placeholder="Search claim, invoice, customer..." value={search}
            onChange={(e) => { setSearch(e.target.value); setOffset(0); }} />
          <select className="input" style={{ maxWidth: 180 }} value={status} onChange={(e) => { setStatus(e.target.value); setOffset(0); }}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>)}
          </select>
        </div>
        {isLoading ? <TableSkeleton cols={6} /> : data?.data.length === 0 ? (
          <EmptyState title="No claims found" />
        ) : (
          <table className="data-table">
            <thead><tr><th>Claim #</th><th>Customer</th><th>Invoice</th><th>Type</th><th className="num">Amount</th><th>Status</th><th>Submitted</th></tr></thead>
            <tbody>
              {data?.data.map((c) => (
                <tr key={c.id} className="clickable" onClick={() => navigate(`/claims/${c.claim_number}`)}>
                  <td>{c.claim_number}</td>
                  <td>{c.customer_code}</td>
                  <td>{c.invoice_reference || '—'}</td>
                  <td>{c.claim_type}</td>
                  <td className="num">{inr(c.claimed_amount)}</td>
                  <td><Badge>{c.status}</Badge></td>
                  <td>{dateFmt(c.submitted_at)}</td>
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
