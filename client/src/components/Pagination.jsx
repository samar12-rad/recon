export function Pagination({ total, limit, offset, onChange }) {
  const page = Math.floor(offset / limit) + 1;
  const pageCount = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="pagination">
      <span>{total === 0 ? '0 results' : `${offset + 1}-${Math.min(offset + limit, total)} of ${total}`}</span>
      <div className="controls">
        <button className="btn btn-sm" disabled={page <= 1} onClick={() => onChange(Math.max(0, offset - limit))}>Prev</button>
        <span style={{ padding: '0 6px' }}>Page {page} of {pageCount}</span>
        <button className="btn btn-sm" disabled={page >= pageCount} onClick={() => onChange(offset + limit)}>Next</button>
      </div>
    </div>
  );
}
