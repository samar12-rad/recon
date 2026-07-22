import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { customersApi } from '../api/customers.js';
import { Pagination } from '../components/Pagination.jsx';
import { TableSkeleton } from '../components/Skeleton.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { inr } from '../utils/format.js';

const LIMIT = 20;

export function CustomersPage() {
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['customers', search, offset],
    queryFn: () => customersApi.list({ search: search || undefined, limit: LIMIT, offset }),
  });

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Customers</h1>
          <p className="page-subtitle">Discrepancy exposure by customer</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <input className="input" style={{ maxWidth: 280 }} placeholder="Search customer..." value={search}
            onChange={(e) => { setSearch(e.target.value); setOffset(0); }} />
        </div>
        {isLoading ? <TableSkeleton cols={4} /> : data?.data.length === 0 ? (
          <EmptyState title="No customers yet" />
        ) : (
          <table className="data-table">
            <thead><tr><th>Customer</th><th className="num">Invoices</th><th className="num">Total invoiced</th><th className="num">Discrepancy</th></tr></thead>
            <tbody>
              {data?.data.map((c) => (
                <tr key={c.customer_code} className="clickable" onClick={() => navigate(`/customers/${c.customer_code}`)}>
                  <td>{c.customer_name} <span style={{ color: 'var(--color-text-faint)' }}>({c.customer_code})</span></td>
                  <td className="num">{c.total_invoices}</td>
                  <td className="num">{inr(c.total_invoiced)}</td>
                  <td className="num">{inr(c.total_discrepancy)}</td>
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
