import { useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { claimsApi } from '../api/claims.js';
import { Badge } from '../components/Badge.jsx';
import { Skeleton } from '../components/Skeleton.jsx';
import { Modal } from '../components/Modal.jsx';
import { CommentThread } from '../components/CommentThread.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { inr, dateTimeFmt } from '../utils/format.js';

export function ClaimDetailPage() {
  const { claimNumber } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fileRef = useRef(null);
  const [pendingStatus, setPendingStatus] = useState(null);
  const [approvedAmount, setApprovedAmount] = useState('');
  const [notes, setNotes] = useState('');

  const { data, isLoading } = useQuery({ queryKey: ['claim', claimNumber], queryFn: () => claimsApi.detail(claimNumber) });
  const { data: transitions } = useQuery({ queryKey: ['claim-transitions', claimNumber], queryFn: () => claimsApi.transitions(claimNumber) });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['claim', claimNumber] });
    queryClient.invalidateQueries({ queryKey: ['claim-transitions', claimNumber] });
    queryClient.invalidateQueries({ queryKey: ['claims'] });
  };

  const statusMutation = useMutation({
    mutationFn: () => claimsApi.updateStatus(claimNumber, pendingStatus, approvedAmount ? Number(approvedAmount) : undefined, notes || undefined),
    onSuccess: () => { toast.success(`Claim moved to ${pendingStatus.replaceAll('_', ' ')}`); setPendingStatus(null); setApprovedAmount(''); setNotes(''); invalidate(); },
    onError: (err) => toast.error(err.message),
  });

  const commentMutation = useMutation({
    mutationFn: (body) => claimsApi.addComment(claimNumber, body),
    onSuccess: invalidate,
    onError: (err) => toast.error(err.message),
  });

  const uploadMutation = useMutation({
    mutationFn: (file) => claimsApi.uploadAttachment(claimNumber, file),
    onSuccess: () => { toast.success('Attachment uploaded'); invalidate(); },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) return <div className="page"><Skeleton height={200} /></div>;
  const { claim, comments, attachments } = data.data;
  const nextStatuses = transitions?.data ?? [];

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <button className="btn btn-sm btn-ghost" onClick={() => navigate(-1)}>← Back</button>
          <h1 className="page-title">{claim.claim_number}</h1>
          <p className="page-subtitle">{claim.customer_code} · {claim.invoice_reference}</p>
        </div>
        <Badge>{claim.status}</Badge>
      </div>

      <div className="detail-grid">
        <div className="card card-pad">
          <div className="kv-list">
            <div className="kv-row"><span className="k">Type</span><span className="v">{claim.claim_type}</span></div>
            <div className="kv-row"><span className="k">Claimed amount</span><span className="v">{inr(claim.claimed_amount)}</span></div>
            <div className="kv-row"><span className="k">Approved amount</span><span className="v">{claim.approved_amount != null ? inr(claim.approved_amount) : '—'}</span></div>
            <div className="kv-row"><span className="k">Submitted</span><span className="v">{dateTimeFmt(claim.submitted_at)}</span></div>
            {claim.evidence_notes && <div className="kv-row"><span className="k">Notes</span><span className="v">{claim.evidence_notes}</span></div>}
          </div>

          {nextStatuses.length > 0 && (
            <div className="tag-list" style={{ marginTop: 16, marginBottom: 8 }}>
              {nextStatuses.map((s) => (
                <button key={s} className={`btn btn-sm ${s === 'rejected' ? 'btn-danger' : 'btn-primary'}`} onClick={() => setPendingStatus(s)}>
                  Move to {s.replaceAll('_', ' ')}
                </button>
              ))}
            </div>
          )}

          <h3>Activity</h3>
          <CommentThread comments={comments} onAdd={(body) => commentMutation.mutate(body)} submitting={commentMutation.isPending} />
        </div>

        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0 }}>Attachments</h3>
            <input ref={fileRef} type="file" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadMutation.mutate(f); e.target.value = ''; }} />
            <button className="btn btn-sm" onClick={() => fileRef.current.click()} disabled={uploadMutation.isPending}>+ Add</button>
          </div>
          {attachments.length === 0 ? <EmptyState title="No evidence uploaded" /> : (
            <div className="timeline" style={{ marginTop: 12 }}>
              {attachments.map((a) => (
                <div className="timeline-item" key={a.id}>
                  <div className="avatar">📎</div>
                  <div>
                    <div><a href={claimsApi.attachmentDownloadUrl(claimNumber, a.id)}>{a.original_name}</a></div>
                    <div className="meta">{a.uploaded_by} · {dateTimeFmt(a.uploaded_at)} · {Math.round(a.size / 1024)} KB</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {pendingStatus && (
        <Modal
          title={`Move to ${pendingStatus.replaceAll('_', ' ')}`}
          onClose={() => setPendingStatus(null)}
          footer={<>
            <button className="btn" onClick={() => setPendingStatus(null)}>Cancel</button>
            <button className="btn btn-primary" disabled={statusMutation.isPending} onClick={() => statusMutation.mutate()}>
              {statusMutation.isPending ? 'Saving...' : 'Confirm'}
            </button>
          </>}
        >
          {['approved', 'adjustment_created'].includes(pendingStatus) && (
            <div className="field">
              <label>Approved amount (₹)</label>
              <input className="input" type="number" min="0" value={approvedAmount} onChange={(e) => setApprovedAmount(e.target.value)} placeholder={String(claim.claimed_amount)} />
            </div>
          )}
          <div className="field">
            <label>Notes (optional)</label>
            <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </Modal>
      )}
    </div>
  );
}
