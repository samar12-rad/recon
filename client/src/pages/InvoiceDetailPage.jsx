import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { invoicesApi } from '../api/invoices.js';
import { Badge } from '../components/Badge.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { inr, dateFmt } from '../utils/format.js';

export function InvoiceDetailPage() {
  const { invoiceNumber } = useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({
    queryKey: ['invoice', invoiceNumber],
    queryFn: () => invoicesApi.detail(invoiceNumber),
  });

  if (isLoading) return <div className="page"><Skeleton height={200} /></div>;
  const { invoice, reconciliation, statement, claim } = data.data;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <button className="btn btn-sm btn-ghost" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{invoice.invoice_number}</h1>
          <p className="page-subtitle">{invoice.customer_name} ({invoice.customer_code})</p>
        </div>
        <Badge>{invoice.status}</Badge>
      </div>

      <div className="detail-grid">
        <div className="card card-pad">
          <h3 style={{ marginTop: 0 }}>Invoice</h3>
          <div className="kv-list">
            <div className="kv-row"><span className="k">Amount</span><span className="v">{inr(invoice.amount)}</span></div>
            <div className="kv-row"><span className="k">Quantity</span><span className="v">{invoice.quantity ?? '—'}</span></div>
            <div className="kv-row"><span className="k">Product</span><span className="v">{invoice.product_code ?? '—'}</span></div>
            <div className="kv-row"><span className="k">Invoice date</span><span className="v">{dateFmt(invoice.invoice_date)}</span></div>
            <div className="kv-row"><span className="k">POD status</span><span className="v"><Badge>{invoice.pod_status}</Badge></span></div>
          </div>

          {statement && (
            <>
              <h3>Matched customer statement</h3>
              <div className="kv-list">
                <div className="kv-row"><span className="k">Reference</span><span className="v">{statement.reference_number}</span></div>
                <div className="kv-row"><span className="k">Amount</span><span className="v">{inr(statement.amount)}</span></div>
                <div className="kv-row"><span className="k">Date</span><span className="v">{dateFmt(statement.transaction_date)}</span></div>
                <div className="kv-row"><span className="k">Description</span><span className="v">{statement.description || '—'}</span></div>
              </div>
            </>
          )}

          {!reconciliation && <p className="page-subtitle">Not reconciled yet — run reconciliation from the Data &amp; Jobs page.</p>}
        </div>

        <div className="card card-pad">
          <h3 style={{ marginTop: 0 }}>Reconciliation</h3>
          {reconciliation ? (
            <>
              <div className="kv-list">
                <div className="kv-row"><span className="k">Match status</span><span className="v"><Badge>{reconciliation.match_status}</Badge></span></div>
                <div className="kv-row"><span className="k">Difference</span><span className="v">{inr(Math.abs(reconciliation.amount_difference))}</span></div>
                <div className="kv-row"><span className="k">Severity</span><span className="v"><Badge>{reconciliation.severity}</Badge></span></div>
                <div className="kv-row"><span className="k">Resolution</span><span className="v"><Badge>{reconciliation.resolution_status}</Badge></span></div>
              </div>
              <Link className="btn btn-sm" style={{ marginTop: 12, width: '100%', justifyContent: 'center' }} to={`/mismatches/${reconciliation.id}`}>
                Open mismatch detail
              </Link>
            </>
          ) : <p className="page-subtitle">—</p>}

          {claim && (
            <>
              <h3>Claim</h3>
              <div className="kv-list">
                <div className="kv-row"><span className="k">Claim #</span><span className="v">{claim.claim_number}</span></div>
                <div className="kv-row"><span className="k">Status</span><span className="v"><Badge>{claim.status}</Badge></span></div>
              </div>
              <Link className="btn btn-sm" style={{ marginTop: 12, width: '100%', justifyContent: 'center' }} to={`/claims/${claim.claim_number}`}>
                Open claim
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
