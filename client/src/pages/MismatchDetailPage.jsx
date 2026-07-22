import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { mismatchesApi } from '../api/mismatches.js';
import { Badge } from '../components/Badge.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { Modal } from '../components/Modal.jsx';
import { CommentThread } from '../components/CommentThread.jsx';
import { inr, dateTimeFmt } from '../utils/format.js';

export function MismatchDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [resolveOpen, setResolveOpen] = useState(false);
  const [action, setAction] = useState('accept');
  const [notes, setNotes] = useState('');

  const { data, isLoading } = useQuery({ queryKey: ['mismatch', id], queryFn: () => mismatchesApi.detail(id) });

  const resolveMutation = useMutation({
    mutationFn: () => mismatchesApi.resolve(id, action, notes),
    onSuccess: () => {
      toast.success('Mismatch resolved');
      setResolveOpen(false);
      setNotes('');
      queryClient.invalidateQueries({ queryKey: ['mismatch', id] });
      queryClient.invalidateQueries({ queryKey: ['mismatches'] });
    },
    onError: (err) => toast.error(err.message),
  });

  const commentMutation = useMutation({
    mutationFn: (body) => mismatchesApi.addComment(id, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['mismatch', id] }),
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) return <div className="page"><Skeleton height={200} /></div>;
  const { mismatch, invoice, claim, comments } = data.data;
  const resolved = mismatch.resolution_status === 'resolved';

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <button className="btn btn-sm btn-ghost" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">Mismatch — {mismatch.invoice_number}</h1>
          <p className="page-subtitle">{mismatch.customer_code}{invoice ? ` · ${invoice.customer_name}` : ''}</p>
        </div>
        <div className="page-actions">
          <Link className="btn" to={`/invoices/${mismatch.invoice_number}`}>View invoice</Link>
          {!resolved && <button className="btn btn-primary" onClick={() => setResolveOpen(true)}>Resolve</button>}
        </div>
      </div>

      <div className="detail-grid">
        <div className="card card-pad">
          <div className="kv-list">
            <div className="kv-row"><span className="k">Marico amount</span><span className="v">{inr(mismatch.marico_amount)}</span></div>
            <div className="kv-row"><span className="k">Customer amount</span><span className="v">{inr(mismatch.customer_amount)}</span></div>
            <div className="kv-row"><span className="k">Difference</span><span className="v">{inr(Math.abs(mismatch.amount_difference))}</span></div>
            <div className="kv-row"><span className="k">Type</span><span className="v"><Badge>{mismatch.mismatch_type ?? '—'}</Badge></span></div>
            <div className="kv-row"><span className="k">Suggestion</span><span className="v">{mismatch.resolution_suggestion?.replaceAll('_', ' ') ?? '—'}</span></div>
            <div className="kv-row"><span className="k">Severity</span><span className="v"><Badge>{mismatch.severity}</Badge></span></div>
            <div className="kv-row"><span className="k">Status</span><span className="v"><Badge>{mismatch.resolution_status}</Badge></span></div>
            <div className="kv-row"><span className="k">Detected</span><span className="v">{dateTimeFmt(mismatch.created_at)}</span></div>
            {mismatch.resolution_notes && <div className="kv-row"><span className="k">Notes</span><span className="v">{mismatch.resolution_notes}</span></div>}
          </div>

          <h3>Activity</h3>
          <CommentThread comments={comments} onAdd={(body) => commentMutation.mutate(body)} submitting={commentMutation.isPending} />
        </div>

        <div className="card card-pad">
          <h3 style={{ marginTop: 0 }}>Linked claim</h3>
          {claim ? (
            <>
              <div className="kv-list">
                <div className="kv-row"><span className="k">Claim #</span><span className="v">{claim.claim_number}</span></div>
                <div className="kv-row"><span className="k">Type</span><span className="v">{claim.claim_type}</span></div>
                <div className="kv-row"><span className="k">Amount</span><span className="v">{inr(claim.claimed_amount)}</span></div>
                <div className="kv-row"><span className="k">Status</span><span className="v"><Badge>{claim.status}</Badge></span></div>
              </div>
              <Link className="btn btn-sm" style={{ marginTop: 12, width: '100%', justifyContent: 'center' }} to={`/claims/${claim.claim_number}`}>Open claim</Link>
            </>
          ) : <p className="page-subtitle">No claim was generated for this mismatch.</p>}
        </div>
      </div>

      {resolveOpen && (
        <Modal
          title="Resolve mismatch"
          onClose={() => setResolveOpen(false)}
          footer={<>
            <button className="btn" onClick={() => setResolveOpen(false)}>Cancel</button>
            <button className="btn btn-primary" disabled={!notes.trim() || resolveMutation.isPending} onClick={() => resolveMutation.mutate()}>
              {resolveMutation.isPending ? 'Resolving...' : 'Confirm'}
            </button>
          </>}
        >
          <div className="field">
            <label>Action</label>
            <select className="input" value={action} onChange={(e) => setAction(e.target.value)}>
              <option value="accept">Accept customer's version</option>
              <option value="reject">Reject, keep our version</option>
              <option value="adjust">Create a 50/50 adjustment</option>
            </select>
          </div>
          <div className="field">
            <label>Resolution notes</label>
            <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Why this resolution..." />
          </div>
        </Modal>
      )}
    </div>
  );
}
