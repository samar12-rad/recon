import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { dashboardApi } from '../api/dashboard.js';

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  const { data: aging } = useQuery({ queryKey: ['aging'], queryFn: dashboardApi.aging, refetchInterval: 30000 });

  useEffect(() => {
    const onClick = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  const aged = (aging?.data ?? []).filter((b) => b.bucket !== '0-7 days').reduce((sum, b) => sum + b.count, 0);

  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button className="icon-btn" onClick={() => setOpen((o) => !o)} aria-label="Notifications">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>
        {aged > 0 && <span className="dot" />}
      </button>
      {open && (
        <div className="search-dropdown" style={{ width: 280, right: 0, left: 'auto' }}>
          <div className="group-label">Aging mismatches</div>
          {aged === 0 ? (
            <div className="result-row">Nothing older than 7 days 🎉</div>
          ) : (
            (aging?.data ?? []).filter((b) => b.count > 0 && b.bucket !== '0-7 days').map((b) => (
              <div className="result-row" key={b.bucket} onClick={() => { setOpen(false); navigate('/mismatches'); }}>
                <span>{b.bucket}</span><span>{b.count} open</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
