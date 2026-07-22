import { pool } from '../../db/pool.js';

export async function listCustomers({ search, limit = 50, offset = 0 }) {
  const params = [];
  let where = '';
  if (search) {
    params.push(`%${search}%`);
    where = `WHERE i.customer_code ILIKE $${params.length} OR i.customer_name ILIKE $${params.length}`;
  }

  const { rows: [{ count }] } = await pool.query(
    `SELECT count(DISTINCT i.customer_code) FROM invoices i ${where}`,
    params
  );

  params.push(limit, offset);
  const { rows } = await pool.query(
    `SELECT i.customer_code,
            max(i.customer_name) AS customer_name,
            count(*) AS total_invoices,
            sum(i.amount) AS total_invoiced,
            coalesce(sum(abs(r.amount_difference)) FILTER (WHERE r.match_status = 'partial'), 0) AS total_discrepancy
     FROM invoices i
     LEFT JOIN reconciliation_results r ON r.invoice_id = i.id
     ${where}
     GROUP BY i.customer_code
     ORDER BY total_discrepancy DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return {
    data: rows.map((r) => ({
      customer_code: r.customer_code,
      customer_name: r.customer_name,
      total_invoices: Number(r.total_invoices),
      total_invoiced: Number(r.total_invoiced),
      total_discrepancy: Number(r.total_discrepancy),
    })),
    total: Number(count),
    limit,
    offset,
  };
}

export async function getCustomerDetail(customerCode) {
  const { rows: [profile] } = await pool.query(
    `SELECT customer_code,
            max(customer_name) AS customer_name,
            count(*) AS total_invoices,
            sum(amount) AS total_invoiced
     FROM invoices WHERE customer_code = $1 GROUP BY customer_code`,
    [customerCode]
  );
  if (!profile) return null;

  const { rows: invoices } = await pool.query(
    'SELECT * FROM invoices WHERE customer_code = $1 ORDER BY invoice_date DESC LIMIT 25',
    [customerCode]
  );

  const { rows: claims } = await pool.query(
    'SELECT * FROM claims WHERE customer_code = $1 ORDER BY submitted_at DESC LIMIT 25',
    [customerCode]
  );

  const { rows: trend } = await pool.query(
    `SELECT date_trunc('month', created_at)::date AS month, sum(abs(amount_difference)) AS discrepancy
     FROM reconciliation_results
     WHERE customer_code = $1 AND match_status = 'partial'
     GROUP BY 1 ORDER BY 1`,
    [customerCode]
  );

  return {
    profile: {
      customer_code: profile.customer_code,
      customer_name: profile.customer_name,
      total_invoices: Number(profile.total_invoices),
      total_invoiced: Number(profile.total_invoiced),
    },
    invoices,
    claims,
    trend: trend.map((t) => ({ month: t.month, discrepancy: Number(t.discrepancy) })),
  };
}
