import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { pool } from '../../db/pool.js';
import { parseCsv } from '../../utils/csv.js';

const SAMPLE_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'sample_data');

async function seedInvoices() {
  const rows = parseCsv(readFileSync(join(SAMPLE_DIR, 'sap_invoices.csv'), 'utf-8'));
  let inserted = 0;
  for (const row of rows) {
    const result = await pool.query(
      `INSERT INTO invoices (invoice_number, customer_code, customer_name, invoice_date, amount, quantity, product_code, pod_status, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending_reconciliation')
       ON CONFLICT (invoice_number) DO NOTHING`,
      [row.invoice_number, row.customer_code, row.customer_name || '', row.invoice_date, Number(row.amount), row.quantity ? Number(row.quantity) : null, row.product_code || null, row.pod_status || 'pending']
    );
    inserted += result.rowCount;
  }
  return inserted;
}

async function seedStatements() {
  const rows = parseCsv(readFileSync(join(SAMPLE_DIR, 'customer_statements.csv'), 'utf-8'));
  for (const row of rows) {
    await pool.query(
      `INSERT INTO customer_statements (customer_code, customer_name, reference_number, transaction_date, amount, transaction_type, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [row.customer_code, row.customer_name || '', row.reference_number, row.transaction_date, Number(row.amount), row.transaction_type || 'invoice', row.description || '']
    );
  }
  return rows.length;
}

export async function seedSampleData() {
  const invoices = await seedInvoices();
  const statements = await seedStatements();
  return { invoices, statements };
}
