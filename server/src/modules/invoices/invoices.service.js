import { pool } from '../../db/pool.js';
import { parseCsv } from '../../utils/csv.js';

export async function listInvoices({ search, status, limit = 50, offset = 0 }) {
  const params = [];
  const conditions = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(invoice_number ILIKE $${params.length} OR customer_code ILIKE $${params.length} OR customer_name ILIKE $${params.length})`);
  }
  if (status) {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows: [{ count }] } = await pool.query(`SELECT count(*) FROM invoices ${where}`, params);

  params.push(limit, offset);
  const { rows } = await pool.query(
    `SELECT * FROM invoices ${where} ORDER BY invoice_date DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return { data: rows, total: Number(count), limit, offset };
}

export async function getInvoiceDetail(invoiceNumber) {
  const { rows: [invoice] } = await pool.query('SELECT * FROM invoices WHERE invoice_number = $1', [invoiceNumber]);
  if (!invoice) return null;

  const { rows: [reconciliation] } = await pool.query(
    'SELECT * FROM reconciliation_results WHERE invoice_id = $1',
    [invoice.id]
  );

  let statement = null;
  let claim = null;
  let comments = [];

  if (reconciliation) {
    if (reconciliation.customer_reference) {
      const { rows: [stmt] } = await pool.query(
        'SELECT * FROM customer_statements WHERE customer_code = $1 AND reference_number = $2',
        [invoice.customer_code, reconciliation.customer_reference]
      );
      statement = stmt ?? null;
    }

    const { rows: [claimRow] } = await pool.query(
      'SELECT * FROM claims WHERE reconciliation_result_id = $1',
      [reconciliation.id]
    );
    claim = claimRow ?? null;

    const { rows } = await pool.query(
      "SELECT * FROM comments WHERE entity_type = 'mismatch' AND entity_id = $1 ORDER BY created_at ASC",
      [reconciliation.id]
    );
    comments = rows;
  }

  return { invoice, reconciliation, statement, claim, comments };
}

const REQUIRED_FIELDS = ['invoice_number', 'customer_code', 'invoice_date', 'amount'];

export function parseInvoiceRows(csvText) {
  const rows = parseCsv(csvText);
  const valid = [];
  const errors = [];

  rows.forEach((row, index) => {
    const missing = REQUIRED_FIELDS.filter((f) => !row[f]);
    if (missing.length) {
      errors.push({ row: index + 2, error: `Missing required field(s): ${missing.join(', ')}` });
      return;
    }
    if (Number.isNaN(Number(row.amount))) {
      errors.push({ row: index + 2, error: `Invalid amount: ${row.amount}` });
      return;
    }
    if (Number.isNaN(Date.parse(row.invoice_date))) {
      errors.push({ row: index + 2, error: `Invalid invoice_date: ${row.invoice_date}` });
      return;
    }

    valid.push({
      invoice_number: row.invoice_number,
      customer_code: row.customer_code,
      customer_name: row.customer_name || '',
      invoice_date: row.invoice_date,
      amount: Number(row.amount),
      quantity: row.quantity ? Number(row.quantity) : null,
      product_code: row.product_code || null,
      pod_status: row.pod_status || 'pending',
    });
  });

  return { total: rows.length, valid, errors };
}

export async function insertInvoices(rows) {
  let inserted = 0;
  for (const row of rows) {
    const result = await pool.query(
      `INSERT INTO invoices (invoice_number, customer_code, customer_name, invoice_date, amount, quantity, product_code, pod_status, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending_reconciliation')
       ON CONFLICT (invoice_number) DO NOTHING`,
      [row.invoice_number, row.customer_code, row.customer_name, row.invoice_date, row.amount, row.quantity, row.product_code, row.pod_status]
    );
    inserted += result.rowCount;
  }
  return inserted;
}
