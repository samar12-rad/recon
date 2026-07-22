import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { customersApi } from '../api/customers.js';
import { Badge } from '../components/Badge.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { inr, dateFmt } from '../utils/format.js';

export function CustomerDetailPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({ queryKey: ['customer', code], queryFn: () => customersApi.detail(code) });

  if (isLoading) return <div className="page"><Skeleton height={200} /></div>;
  const { profile, invoices, claims, trend } = data.data;
  const trendRows = trend.map((t) => ({ ...t, month: dateFmt(t.month) }));

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <button className="btn btn-sm btn-ghost" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{profile.customer_name}</h1>
          <p className="page-subtitle">{profile.customer_code}</p>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card"><div className="kpi-label">Total invoices</div><div className="kpi-value">{profile.total_invoices}</div></div>
        <div className="kpi-card"><div className="kpi-label">Total invoiced</div><div className="kpi-value">{inr(profile.total_invoiced)}</div></div>
        <div className="kpi-card"><div className="kpi-label">Open claims</div><div className="kpi-value">{claims.filter((c) => !['paid', 'rejected'].includes(c.status)).length}</div></div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header"><h3>Discrepancy trend</h3></div>
        <div className="card-pad">
          {trendRows.length === 0 ? <EmptyState title="No discrepancies recorded" /> : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trendRows}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="discrepancy" stroke="var(--color-primary)" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header"><h3>Recent invoices</h3></div>
          {invoices.length === 0 ? <EmptyState title="No invoices" /> : (
            <table className="data-table">
              <thead><tr><th>Invoice #</th><th>Date</th><th className="num">Amount</th><th>Status</th></tr></thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="clickable" onClick={() => navigate(`/invoices/${inv.invoice_number}`)}>
                    <td>{inv.invoice_number}</td>
                    <td>{dateFmt(inv.invoice_date)}</td>
                    <td className="num">{inr(inv.amount)}</td>
                    <td><Badge>{inv.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <div className="card-header"><h3>Claims</h3></div>
          {claims.length === 0 ? <EmptyState title="No claims" /> : (
            <div style={{ padding: '8px 0' }}>
              {claims.map((c) => (
                <Link key={c.id} to={`/claims/${c.claim_number}`} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 20px', borderBottom: '1px solid var(--color-border)' }}>
                  <span>{c.claim_number}</span>
                  <Badge>{c.status}</Badge>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
