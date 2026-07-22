import { useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { invoicesApi } from '../api/invoices.js';
import { Badge } from '../components/Badge.jsx';
import { Pagination } from '../components/Pagination.jsx';
import { TableSkeleton } from '../components/Skeleton.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { inr, dateFmt } from '../utils/format.js';

const LIMIT = 20;

export function InvoicesPage() {
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const fileRef = useRef(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['invoices', search, offset],
    queryFn: () => invoicesApi.list({ search: search || undefined, limit: LIMIT, offset }),
  });

  const uploadMutation = useMutation({
    mutationFn: (file) => invoicesApi.upload(file, false),
    onSuccess: (result) => {
      toast.success(`Imported ${result.inserted} invoice(s)${result.errorCount ? `, ${result.errorCount} row error(s)` : ''}`);
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
    onError: (err) => toast.error(err.message),
  });

  const onFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) uploadMutation.mutate(file);
    e.target.value = '';
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Invoices</h1>
          <p className="page-subtitle">All SAP invoices ingested into the platform</p>
        </div>
        <div className="page-actions">
          <input ref={fileRef} type="file" accept=".csv" hidden onChange={onFileChange} />
          <button className="btn btn-primary" onClick={() => fileRef.current.click()} disabled={uploadMutation.isPending}>
            {uploadMutation.isPending ? 'Uploading...' : 'Upload CSV'}
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <input className="input" style={{ maxWidth: 280 }} placeholder="Search invoice or customer..." value={search}
            onChange={(e) => { setSearch(e.target.value); setOffset(0); }} />
        </div>
        {isLoading ? <TableSkeleton cols={6} /> : data?.data.length === 0 ? (
          <EmptyState title="No invoices found" hint="Upload a CSV or generate demo data from the Data & Jobs page" />
        ) : (
          <table className="data-table">
            <thead><tr><th>Invoice #</th><th>Customer</th><th>Date</th><th className="num">Amount</th><th>Product</th><th>Status</th></tr></thead>
            <tbody>
              {data?.data.map((inv) => (
                <tr key={inv.id} className="clickable" onClick={() => navigate(`/invoices/${inv.invoice_number}`)}>
                  <td>{inv.invoice_number}</td>
                  <td>{inv.customer_name || inv.customer_code}</td>
                  <td>{dateFmt(inv.invoice_date)}</td>
                  <td className="num">{inr(inv.amount)}</td>
                  <td>{inv.product_code || '—'}</td>
                  <td><Badge>{inv.status}</Badge></td>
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
