import { faker } from '@faker-js/faker';
import { pool } from '../../db/pool.js';

const PRODUCTS = ['PARACHUTE_200ML', 'LIVON_100ML', 'SESA_OIL_500ML', 'SAFFOLA_1L', 'HAIR_CODE_50ML'];

function buildCustomers(count) {
  return Array.from({ length: count }, (_, i) => ({
    code: `CUST${String(i + 1).padStart(4, '0')}`,
    name: faker.company.name(),
  }));
}

function randomDateWithinDays(days) {
  return faker.date.recent({ days });
}

function toDateStr(date) {
  return date.toISOString().slice(0, 10);
}

// 70% exact match, 22% price mismatch (mostly small, some medium/large), 8% missing from customer books
function pickOutcome() {
  const r = Math.random();
  if (r < 0.70) return 'exact';
  if (r < 0.92) return 'mismatch';
  return 'missing';
}

function pickMismatchAmount(invoiceAmount) {
  const r = Math.random();
  if (r < 0.5) return faker.number.int({ min: 50, max: 499 }); // auto-resolves
  if (r < 0.85) return faker.number.int({ min: 500, max: 10000 }); // medium/high severity
  return faker.number.int({ min: 10001, max: Math.round(invoiceAmount * 0.3) + 10001 }); // large
}

// ponytail: sequential inserts inside one transaction — fast enough for a few thousand
// rows in a demo; switch to multi-row batched INSERTs if this needs to generate 100k+.
export async function generateDataset({ customerCount = 60, invoiceCount = 2000, onProgress } = {}) {
  const customers = buildCustomers(customerCount);
  const client = await pool.connect();
  let statementsCreated = 0;
  // ponytail: random run tag instead of a DB lookup for the next free sequence — collision-free
  // across repeated runs without an extra round trip; revisit if invoice numbers must stay sequential.
  const runTag = faker.string.alphanumeric({ length: 5, casing: 'upper' });

  try {
    await client.query('BEGIN');

    for (let i = 0; i < invoiceCount; i++) {
      const customer = faker.helpers.arrayElement(customers);
      const invoiceNumber = `INV-${new Date().getFullYear()}-${runTag}-${String(i + 1).padStart(6, '0')}`;
      const invoiceDate = randomDateWithinDays(180);
      const amount = faker.number.int({ min: 5000, max: 300000 });
      const quantity = faker.number.int({ min: 10, max: 1000 });
      const productCode = faker.helpers.arrayElement(PRODUCTS);

      await client.query(
        `INSERT INTO invoices (invoice_number, customer_code, customer_name, invoice_date, amount, quantity, product_code, pod_status, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending_reconciliation')`,
        [invoiceNumber, customer.code, customer.name, toDateStr(invoiceDate), amount, quantity, productCode, faker.helpers.arrayElement(['available', 'pending'])]
      );

      const outcome = pickOutcome();
      if (outcome !== 'missing') {
        const statementAmount = outcome === 'exact' ? amount : amount - pickMismatchAmount(amount);
        const statementDate = faker.date.soon({ days: 5, refDate: invoiceDate });

        await client.query(
          `INSERT INTO customer_statements (customer_code, customer_name, reference_number, transaction_date, amount, transaction_type, description)
           VALUES ($1, $2, $3, $4, $5, 'invoice', $6)`,
          [customer.code, customer.name, invoiceNumber, toDateStr(statementDate), statementAmount, outcome === 'exact' ? 'Matched' : 'Payment with deduction']
        );
        statementsCreated += 1;
      }

      if (onProgress && (i % 50 === 0 || i === invoiceCount - 1)) await onProgress(i + 1);
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  return { customers: customers.length, invoices: invoiceCount, statements: statementsCreated };
}
