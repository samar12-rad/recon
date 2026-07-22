import { pool } from '../../db/pool.js';

export async function listMismatches({ severity, resolutionStatus, search, limit = 50, offset = 0 }) {
  const params = [];
  const conditions = [`r.match_status IN ('partial', 'unmatched')`];

  if (severity) {
    params.push(severity);
    conditions.push(`r.severity = $${params.length}`);
  }
  if (resolutionStatus) {
    params.push(resolutionStatus);
    conditions.push(`r.resolution_status = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(r.invoice_number ILIKE $${params.length} OR r.customer_code ILIKE $${params.length})`);
  }
  const where = `WHERE ${conditions.join(' AND ')}`;

  const { rows: [{ count }] } = await pool.query(`SELECT count(*) FROM reconciliation_results r ${where}`, params);

  params.push(limit, offset);
  const { rows } = await pool.query(
    `SELECT r.*, c.claim_number
     FROM reconciliation_results r
     LEFT JOIN claims c ON c.reconciliation_result_id = r.id
     ${where}
     ORDER BY r.amount_difference DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return { data: rows, total: Number(count), limit, offset };
}

export async function getMismatchDetail(id) {
  const { rows: [mismatch] } = await pool.query('SELECT * FROM reconciliation_results WHERE id = $1', [id]);
  if (!mismatch) return null;

  const { rows: [invoice] } = await pool.query('SELECT * FROM invoices WHERE id = $1', [mismatch.invoice_id]);
  const { rows: [claim] } = await pool.query('SELECT * FROM claims WHERE reconciliation_result_id = $1', [mismatch.id]);
  const { rows: comments } = await pool.query(
    "SELECT * FROM comments WHERE entity_type = 'mismatch' AND entity_id = $1 ORDER BY created_at ASC",
    [mismatch.id]
  );

  return { mismatch, invoice, claim, comments };
}

export async function resolveMismatch(id, action, notes) {
  const { rows: [result] } = await pool.query('SELECT * FROM reconciliation_results WHERE id = $1', [id]);
  if (!result) return null;

  await pool.query(
    `UPDATE reconciliation_results SET resolution_status = 'resolved', resolution_notes = $1, resolved_at = now(), updated_at = now() WHERE id = $2`,
    [`Manual resolution: ${action} - ${notes}`, result.id]
  );

  const { rows: [claim] } = await pool.query('SELECT * FROM claims WHERE reconciliation_result_id = $1', [result.id]);
  if (claim) {
    const absDiff = Math.abs(result.amount_difference);
    let status, approvedAmount;
    if (action === 'accept') { status = 'approved'; approvedAmount = absDiff; }
    else if (action === 'reject') { status = 'rejected'; approvedAmount = 0; }
    else { status = 'adjustment_created'; approvedAmount = absDiff / 2; }

    await pool.query(
      'UPDATE claims SET status = $1, approved_amount = $2, reviewed_at = now(), resolved_at = now() WHERE id = $3',
      [status, approvedAmount, claim.id]
    );
  }

  return { invoice_number: result.invoice_number, resolution: action };
}
