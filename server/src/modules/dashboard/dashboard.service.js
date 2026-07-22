import { pool } from '../../db/pool.js';

export async function getSummary() {
  const { rows: [totals] } = await pool.query(`
    SELECT
      (SELECT count(*) FROM invoices) AS total_invoices,
      (SELECT count(*) FROM reconciliation_results WHERE match_status = 'exact') AS matched_count,
      (SELECT count(*) FROM reconciliation_results WHERE match_status = 'partial') AS mismatched_count,
      (SELECT count(*) FROM reconciliation_results WHERE resolution_status IN ('open', 'in_progress', 'escalated')) AS unresolved_count,
      (SELECT coalesce(sum(amount_difference), 0) FROM reconciliation_results WHERE resolution_status != 'resolved' AND amount_difference > 0) AS blocked_working_capital,
      (SELECT count(*) FROM reconciliation_results WHERE match_status = 'partial' AND created_at < now() - interval '7 days') AS aged_mismatches,
      (SELECT count(*) FROM claims WHERE status NOT IN ('paid', 'rejected')) AS open_claims
  `);

  const totalInvoices = Number(totals.total_invoices);
  const matched = Number(totals.matched_count);

  return {
    total_invoices: totalInvoices,
    matched_count: matched,
    mismatched_count: Number(totals.mismatched_count),
    unresolved_count: Number(totals.unresolved_count),
    blocked_working_capital: Number(totals.blocked_working_capital),
    aged_mismatches: Number(totals.aged_mismatches),
    open_claims: Number(totals.open_claims),
    match_rate: totalInvoices > 0 ? Math.round((matched / totalInvoices) * 10000) / 100 : 0,
  };
}

export async function getTrend(days = 30) {
  const { rows } = await pool.query(
    `SELECT date_trunc('day', created_at)::date AS day,
       count(*) FILTER (WHERE match_status = 'exact') AS exact,
       count(*) FILTER (WHERE match_status = 'partial') AS partial,
       count(*) FILTER (WHERE match_status = 'unmatched') AS unmatched
     FROM reconciliation_results
     WHERE created_at >= now() - ($1 || ' days')::interval
     GROUP BY 1 ORDER BY 1`,
    [days]
  );
  return rows.map((r) => ({ day: r.day, exact: Number(r.exact), partial: Number(r.partial), unmatched: Number(r.unmatched) }));
}

export async function getSeverityBreakdown() {
  const { rows } = await pool.query(
    `SELECT severity, count(*) AS count FROM reconciliation_results WHERE match_status = 'partial' GROUP BY severity`
  );
  return rows.map((r) => ({ severity: r.severity, count: Number(r.count) }));
}

export async function getAgingBuckets() {
  const { rows: [b] } = await pool.query(`
    SELECT
      count(*) FILTER (WHERE now() - created_at < interval '7 days') AS bucket_0_7,
      count(*) FILTER (WHERE now() - created_at >= interval '7 days' AND now() - created_at < interval '14 days') AS bucket_8_14,
      count(*) FILTER (WHERE now() - created_at >= interval '14 days' AND now() - created_at < interval '30 days') AS bucket_15_30,
      count(*) FILTER (WHERE now() - created_at >= interval '30 days') AS bucket_30_plus
    FROM reconciliation_results
    WHERE match_status IN ('partial', 'unmatched') AND resolution_status != 'resolved'
  `);
  return [
    { bucket: '0-7 days', count: Number(b.bucket_0_7) },
    { bucket: '8-14 days', count: Number(b.bucket_8_14) },
    { bucket: '15-30 days', count: Number(b.bucket_15_30) },
    { bucket: '30+ days', count: Number(b.bucket_30_plus) },
  ];
}

export async function getCustomerSummary() {
  const { rows } = await pool.query(`
    SELECT customer_code, count(*) AS total_transactions, sum(abs(amount_difference)) AS total_discrepancy
    FROM reconciliation_results
    WHERE match_status = 'partial'
    GROUP BY customer_code
    ORDER BY total_discrepancy DESC
  `);
  return rows.map((r) => ({
    customer_code: r.customer_code,
    total_transactions: Number(r.total_transactions),
    total_discrepancy: Number(r.total_discrepancy) || 0,
  }));
}

export async function exportReconciliation() {
  const { rows } = await pool.query('SELECT * FROM reconciliation_results ORDER BY created_at DESC');
  return rows.map((r) => ({
    invoice_number: r.invoice_number,
    customer_code: r.customer_code,
    match_status: r.match_status,
    marico_amount: r.marico_amount,
    customer_amount: r.customer_amount,
    amount_difference: r.amount_difference,
    mismatch_type: r.mismatch_type,
    severity: r.severity,
    resolution_status: r.resolution_status,
  }));
}

export function toCsv(rows) {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape = (v) => (v === null || v === undefined ? '' : String(v).includes(',') ? `"${v}"` : String(v));
  return [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))].join('\n');
}
