import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { auditApi } from '../api/misc.js';
import { Pagination } from '../components/Pagination.jsx';
import { TableSkeleton } from '../components/Skeleton.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { dateTimeFmt } from '../utils/format.js';

const LIMIT = 25;

export function AuditLogPage() {
  const [offset, setOffset] = useState(0);
  const { data, isLoading } = useQuery({ queryKey: ['audit-log', offset], queryFn: () => auditApi.list({ limit: LIMIT, offset }) });

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Audit log</h1>
          <p className="page-subtitle">Who did what, and when</p>
        </div>
      </div>

      <div className="card">
        {isLoading ? <TableSkeleton cols={5} /> : data?.data.length === 0 ? (
          <EmptyState title="No activity recorded yet" />
        ) : (
          <table className="data-table">
            <thead><tr><th>When</th><th>User</th><th>Action</th><th>Path</th><th>Entity</th></tr></thead>
            <tbody>
              {data?.data.map((row) => (
                <tr key={row.id}>
                  <td>{dateTimeFmt(row.created_at)}</td>
                  <td>{row.user_email || 'system'}</td>
                  <td>{row.action.replaceAll('_', ' ')}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{row.method} {row.path}</td>
                  <td>{row.entity_type ? `${row.entity_type} #${row.entity_id}` : '—'}</td>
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
