import { useState } from 'react';
import { initials, dateTimeFmt } from '../utils/format.js';
import { EmptyState } from './EmptyState.jsx';

export function CommentThread({ comments, onAdd, submitting }) {
  const [body, setBody] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    onAdd(body.trim());
    setBody('');
  };

  return (
    <div>
      {comments.length === 0 ? (
        <EmptyState title="No comments yet" hint="Leave a note for whoever picks this up next" />
      ) : (
        <div className="timeline" style={{ marginBottom: 18 }}>
          {comments.map((c) => (
            <div className="timeline-item" key={c.id}>
              <div className="avatar">{initials(c.author)}</div>
              <div>
                <div><strong>{c.author}</strong> {c.body}</div>
                <div className="meta">{dateTimeFmt(c.created_at)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
      <form onSubmit={submit} style={{ display: 'flex', gap: 8 }}>
        <input className="input" placeholder="Add a comment..." value={body} onChange={(e) => setBody(e.target.value)} />
        <button className="btn btn-primary btn-sm" disabled={submitting || !body.trim()}>Post</button>
      </form>
    </div>
  );
}
