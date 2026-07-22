import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { searchApi } from '../api/misc.js';

export function GlobalSearch() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  const { data } = useQuery({
    queryKey: ['search', q],
    queryFn: () => searchApi.search(q),
    enabled: q.trim().length > 1,
  });

  useEffect(() => {
    const onClick = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  const go = (path) => { setOpen(false); setQ(''); navigate(path); };

  const hasResults = data && (data.invoices.length || data.claims.length || data.customers.length);

  return (
    <div className="topbar-search" ref={ref}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3-3" /></svg>
      <input
        className="input"
        placeholder="Search invoices, claims, customers..."
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
      />
      {open && q.trim().length > 1 && (
        <div className="search-dropdown">
          {!hasResults && <div className="result-row">No results</div>}
          {data?.invoices.length > 0 && (
            <>
              <div className="group-label">Invoices</div>
              {data.invoices.map((i) => (
                <div className="result-row" key={i.invoice_number} onClick={() => go(`/invoices/${i.invoice_number}`)}>
                  <span>{i.invoice_number} — {i.customer_name}</span><span>₹{i.amount.toLocaleString('en-IN')}</span>
                </div>
              ))}
            </>
          )}
          {data?.claims.length > 0 && (
            <>
              <div className="group-label">Claims</div>
              {data.claims.map((c) => (
                <div className="result-row" key={c.claim_number} onClick={() => go(`/claims/${c.claim_number}`)}>
                  <span>{c.claim_number}</span><span>{c.status}</span>
                </div>
              ))}
            </>
          )}
          {data?.customers.length > 0 && (
            <>
              <div className="group-label">Customers</div>
              {data.customers.map((c) => (
                <div className="result-row" key={c.customer_code} onClick={() => go(`/customers/${c.customer_code}`)}>
                  <span>{c.customer_name}</span><span>{c.customer_code}</span>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
