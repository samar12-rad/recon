import { pool } from '../../db/pool.js';
import { parseCsv } from '../../utils/csv.js';

export async function listStatements({ search, limit = 50, offset = 0 }) {
  const params = [];
  let where = '';
  if (search) {
    params.push(`%${search}%`);
    where = `WHERE customer_code ILIKE $${params.length} OR reference_number ILIKE $${params.length} OR customer_name ILIKE $${params.length}`;
  }

  const { rows: [{ count }] } = await pool.query(`SELECT count(*) FROM customer_statements ${where}`, params);

  params.push(limit, offset);
  const { rows } = await pool.query(
    `SELECT * FROM customer_statements ${where} ORDER BY transaction_date DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return { data: rows, total: Number(count), limit, offset };
}

const REQUIRED_FIELDS = ['customer_code', 'reference_number', 'transaction_date', 'amount'];

export function parseStatementRows(csvText) {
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
    if (Number.isNaN(Date.parse(row.transaction_date))) {
      errors.push({ row: index + 2, error: `Invalid transaction_date: ${row.transaction_date}` });
      return;
    }

    valid.push({
      customer_code: row.customer_code,
      customer_name: row.customer_name || '',
      reference_number: row.reference_number,
      transaction_date: row.transaction_date,
      amount: Number(row.amount),
      transaction_type: row.transaction_type || 'invoice',
      description: row.description || '',
    });
  });

  return { total: rows.length, valid, errors };
}

export async function insertStatements(rows) {
  for (const row of rows) {
    await pool.query(
      `INSERT INTO customer_statements (customer_code, customer_name, reference_number, transaction_date, amount, transaction_type, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [row.customer_code, row.customer_name, row.reference_number, row.transaction_date, row.amount, row.transaction_type, row.description]
    );
  }
  return rows.length;
}
