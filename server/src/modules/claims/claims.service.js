import { pool } from '../../db/pool.js';
import { badRequest, notFound } from '../../utils/AppError.js';

export const VALID_TRANSITIONS = {
  submitted: ['under_review', 'approved', 'rejected', 'adjustment_created'],
  under_review: ['approved', 'rejected', 'adjustment_created'],
  approved: ['paid'],
  adjustment_created: ['paid'],
  rejected: [],
  paid: [],
};

export async function listClaims({ status, search, limit = 50, offset = 0 }) {
  const params = [];
  const conditions = [];

  if (status) {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(claim_number ILIKE $${params.length} OR customer_code ILIKE $${params.length} OR invoice_reference ILIKE $${params.length})`);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows: [{ count }] } = await pool.query(`SELECT count(*) FROM claims ${where}`, params);

  params.push(limit, offset);
  const { rows } = await pool.query(
    `SELECT * FROM claims ${where} ORDER BY submitted_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return { data: rows, total: Number(count), limit, offset };
}

export async function getClaimDetail(claimNumber) {
  const { rows: [claim] } = await pool.query('SELECT * FROM claims WHERE claim_number = $1', [claimNumber]);
  if (!claim) return null;

  const { rows: comments } = await pool.query(
    "SELECT * FROM comments WHERE entity_type = 'claim' AND entity_id = $1 ORDER BY created_at ASC",
    [claim.id]
  );
  const { rows: attachments } = await pool.query(
    'SELECT id, original_name, mime_type, size, uploaded_by, uploaded_at FROM attachments WHERE claim_id = $1 ORDER BY uploaded_at DESC',
    [claim.id]
  );

  return { claim, comments, attachments };
}

export async function updateClaimStatus(claimNumber, nextStatus, approvedAmount, notes) {
  const { rows: [claim] } = await pool.query('SELECT * FROM claims WHERE claim_number = $1', [claimNumber]);
  if (!claim) throw notFound('Claim not found');

  const allowed = VALID_TRANSITIONS[claim.status] ?? [];
  if (!allowed.includes(nextStatus)) {
    throw badRequest(`Cannot move claim from "${claim.status}" to "${nextStatus}"`, {
      currentStatus: claim.status,
      allowedNext: allowed,
    });
  }

  const { rows: [updated] } = await pool.query(
    `UPDATE claims SET status = $1::varchar,
       approved_amount = coalesce($2::double precision, approved_amount),
       evidence_notes = coalesce($3::text, evidence_notes),
       reviewed_at = now(),
       resolved_at = CASE WHEN $1::varchar IN ('paid', 'rejected') THEN now() ELSE resolved_at END
     WHERE id = $4::integer
     RETURNING *`,
    [nextStatus, approvedAmount ?? null, notes ?? null, claim.id]
  );

  return updated;
}

export async function getAttachment(claimNumber, attachmentId) {
  const { rows: [attachment] } = await pool.query(
    `SELECT a.* FROM attachments a JOIN claims c ON c.id = a.claim_id WHERE c.claim_number = $1 AND a.id = $2`,
    [claimNumber, attachmentId]
  );
  return attachment;
}

export async function addAttachment(claimNumber, file, uploadedBy) {
  const { rows: [claim] } = await pool.query('SELECT id FROM claims WHERE claim_number = $1', [claimNumber]);
  if (!claim) throw notFound('Claim not found');

  const { rows: [attachment] } = await pool.query(
    `INSERT INTO attachments (claim_id, filename, original_name, mime_type, size, uploaded_by)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [claim.id, file.filename, file.originalname, file.mimetype, file.size, uploadedBy]
  );
  return attachment;
}
