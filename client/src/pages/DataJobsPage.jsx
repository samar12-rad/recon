import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { opsApi, reconciliationApi, jobsApi } from '../api/jobs.js';
import { JobProgress } from '../components/JobProgress.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { Badge } from '../components/Badge.jsx';
import { dateTimeFmt } from '../utils/format.js';

export function DataJobsPage() {
  const [activeJobId, setActiveJobId] = useState(null);
  const [activeLabel, setActiveLabel] = useState('');
  const [invoiceCount, setInvoiceCount] = useState(2000);
  const [customerCount, setCustomerCount] = useState(60);
  const queryClient = useQueryClient();

  const { data: jobs } = useQuery({ queryKey: ['jobs'], queryFn: jobsApi.list, refetchInterval: 4000 });

  const refreshEverything = () => {
    queryClient.invalidateQueries();
  };

  const seedMutation = useMutation({
    mutationFn: opsApi.seedSample,
    onSuccess: (r) => { toast.success(`Loaded ${r.invoices} invoices, ${r.statements} statements`); refreshEverything(); },
    onError: (err) => toast.error(err.message),
  });

  const startJob = (label, promise) =>
    promise
      .then(({ data: job }) => { setActiveJobId(job.id); setActiveLabel(label); })
      .catch((err) => toast.error(err.message));

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Data &amp; Jobs</h1>
          <p className="page-subtitle">Load data and run reconciliation as trackable background jobs</p>
        </div>
      </div>

      {activeJobId && (
        <JobProgress
          jobId={activeJobId}
          label={activeLabel}
          onSettled={(job) => {
            if (job.status === 'completed') toast.success(`${activeLabel} finished`);
            refreshEverything();
          }}
        />
      )}

      <div className="grid-2" style={{ marginBottom: 16 }}>
        <div className="card card-pad">
          <h3 style={{ marginTop: 0 }}>Generate demo dataset</h3>
          <p className="page-subtitle">Realistic synthetic invoices &amp; statements — exact matches, price mismatches, and missing records, generated as a background job so it doesn't block the UI.</p>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="field" style={{ flex: 1 }}>
              <label>Invoices</label>
              <input className="input" type="number" min={10} max={20000} value={invoiceCount} onChange={(e) => setInvoiceCount(e.target.value)} />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label>Customers</label>
              <input className="input" type="number" min={1} max={2000} value={customerCount} onChange={(e) => setCustomerCount(e.target.value)} />
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => startJob('Generating dataset', opsApi.generateDataset(Number(invoiceCount), Number(customerCount)))}>
            Generate
          </button>
        </div>

        <div className="card card-pad">
          <h3 style={{ marginTop: 0 }}>Quick actions</h3>
          <p className="page-subtitle">Load the small bundled sample (4 invoices) or run the reconciliation engine over whatever's currently loaded.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button className="btn" disabled={seedMutation.isPending} onClick={() => seedMutation.mutate()}>
              {seedMutation.isPending ? 'Loading...' : 'Load bundled sample data'}
            </button>
            <button className="btn btn-primary" onClick={() => startJob('Running reconciliation', reconciliationApi.run())}>
              Run reconciliation
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h3>Recent jobs</h3></div>
        {!jobs || jobs.data.length === 0 ? <EmptyState title="No jobs yet" /> : (
          <table className="data-table">
            <thead><tr><th>Type</th><th>Status</th><th className="num">Progress</th><th>Started</th><th>By</th></tr></thead>
            <tbody>
              {jobs.data.map((j) => (
                <tr key={j.id}>
                  <td>{j.type.replaceAll('_', ' ')}</td>
                  <td><Badge>{j.status}</Badge></td>
                  <td className="num">{j.processed}/{j.total || '—'}</td>
                  <td>{dateTimeFmt(j.created_at)}</td>
                  <td>{j.created_by || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
