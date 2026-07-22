import { pool } from '../../db/pool.js';
import { getAllSettings } from '../settings/settings.service.js';
import { matchInvoice } from './matching.js';
import { classifyMismatch } from './classifier.js';
import { decideResolution } from './autoResolver.js';
import { startJob, updateProgress } from '../jobs/jobs.service.js';

async function saveResult(invoice, result) {
  await pool.query(
    `INSERT INTO reconciliation_results
       (invoice_id, invoice_number, customer_code, match_status, customer_reference, marico_amount,
        customer_amount, amount_difference, quantity_difference, mismatch_type, severity, auto_resolvable, resolution_status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     ON CONFLICT (invoice_id) DO UPDATE SET
       match_status = EXCLUDED.match_status,
       customer_reference = EXCLUDED.customer_reference,
       marico_amount = EXCLUDED.marico_amount,
       customer_amount = EXCLUDED.customer_amount,
       amount_difference = EXCLUDED.amount_difference,
       quantity_difference = EXCLUDED.quantity_difference,
       mismatch_type = EXCLUDED.mismatch_type,
       severity = EXCLUDED.severity,
       auto_resolvable = EXCLUDED.auto_resolvable,
       resolution_status = EXCLUDED.resolution_status,
       updated_at = now()`,
    [
      invoice.id, invoice.invoice_number, invoice.customer_code, result.match_status, result.customer_reference,
      result.marico_amount, result.customer_amount, result.amount_difference, result.quantity_difference,
      result.mismatch_type, result.severity, result.auto_resolvable, result.resolution_status,
    ]
  );

  const newStatus = result.match_status === 'exact' ? 'matched' : 'disputed';
  await pool.query('UPDATE invoices SET status = $1, updated_at = now() WHERE id = $2', [newStatus, invoice.id]);
}

async function runMatching(settings, jobId) {
  const { rows: invoices } = await pool.query("SELECT * FROM invoices WHERE status = 'pending_reconciliation'");
  await startJob(jobId, invoices.length || 1);

  let exact = 0, partial = 0, unmatched = 0;

  for (let i = 0; i < invoices.length; i++) {
    const invoice = invoices[i];
    const { rows: statements } = await pool.query(
      'SELECT * FROM customer_statements WHERE customer_code = $1',
      [invoice.customer_code]
    );
    const result = matchInvoice(invoice, statements, settings);
    if (result.match_status === 'exact') exact += 1;
    else if (result.match_status === 'partial') partial += 1;
    else unmatched += 1;
    await saveResult(invoice, result);

    if (i % 25 === 0 || i === invoices.length - 1) await updateProgress(jobId, i + 1);
  }

  return { total: invoices.length, exact_matches: exact, partial_matches: partial, unmatched };
}

async function classifyMismatches(settings) {
  const { rows: mismatches } = await pool.query("SELECT * FROM reconciliation_results WHERE match_status = 'partial'");

  for (const m of mismatches) {
    const classified = classifyMismatch(m, settings);
    await pool.query(
      `UPDATE reconciliation_results
       SET mismatch_type = $1, sub_type = $2, resolution_suggestion = $3, direction = $4, updated_at = now()
       WHERE id = $5`,
      [classified.mismatch_type, classified.sub_type, classified.resolution_suggestion, classified.direction, m.id]
    );
  }

  return mismatches.length;
}

async function createClaim(mismatch, claimType, description) {
  const claimNumber = `CLM-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${mismatch.id}`;
  await pool.query(
    `INSERT INTO claims (claim_number, customer_code, invoice_reference, reconciliation_result_id, claim_type, claimed_amount, status, evidence_notes)
     VALUES ($1, $2, $3, $4, $5, $6, 'submitted', $7)`,
    [claimNumber, mismatch.customer_code, mismatch.invoice_number, mismatch.id, claimType, Math.abs(mismatch.amount_difference), description]
  );
}

async function autoResolve(settings) {
  const { rows: openMismatches } = await pool.query(
    "SELECT * FROM reconciliation_results WHERE match_status = 'partial' AND resolution_status = 'open'"
  );

  let autoResolved = 0, escalated = 0;

  for (const m of openMismatches) {
    const decision = decideResolution(m, settings);

    await pool.query(
      `UPDATE reconciliation_results
       SET resolution_status = $1, resolution_notes = coalesce($2, resolution_notes), resolved_at = coalesce($3, resolved_at), updated_at = now()
       WHERE id = $4`,
      [decision.resolution_status, decision.resolution_notes ?? null, decision.resolved_at ?? null, m.id]
    );

    if (decision.claim) {
      await createClaim(m, decision.claim.claim_type, decision.claim.description);
    }

    if (decision.resolution_status === 'resolved') autoResolved += 1;
    else escalated += 1;
  }

  return { auto_resolved: autoResolved, escalated };
}

export async function runFullReconciliation(jobId) {
  const settings = await getAllSettings();
  const matching = await runMatching(settings, jobId);
  const classified = await classifyMismatches(settings);
  const resolution = await autoResolve(settings);
  return { matching, classified, resolution };
}
