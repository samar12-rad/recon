import { Router } from 'express';
import { join } from 'path';
import { z } from 'zod';
import { config } from '../../config/index.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { validateBody, validateQuery } from '../../middleware/validate.js';
import { auditLog } from '../../middleware/audit.js';
import { attachmentUpload } from '../../middleware/upload.js';
import { notFound, badRequest } from '../../utils/AppError.js';
import { paginationSchema } from '../../utils/pagination.js';
import {
  listClaims, getClaimDetail, updateClaimStatus, addAttachment, getAttachment, VALID_TRANSITIONS,
} from './claims.service.js';
import { addComment, listComments } from '../comments/comments.service.js';

export const claimsRouter = Router();

const listSchema = paginationSchema.extend({ status: z.string().optional() });

/**
 * @openapi
 * /api/claims:
 *   get:
 *     tags: [Claims]
 *     summary: List claims (paginated, filterable by status)
 *     responses:
 *       200: { description: Paginated claim list }
 */
claimsRouter.get('/', validateQuery(listSchema), asyncHandler(async (req, res) => {
  res.json(await listClaims(req.query));
}));

/**
 * @openapi
 * /api/claims/{claimNumber}:
 *   get:
 *     tags: [Claims]
 *     summary: Claim drill-down — claim, comments, attachments
 *     responses:
 *       200: { description: Claim detail }
 *       404: { description: Not found }
 */
claimsRouter.get('/:claimNumber', asyncHandler(async (req, res) => {
  const detail = await getClaimDetail(req.params.claimNumber);
  if (!detail) throw notFound('Claim not found');
  res.json({ data: detail });
}));

const updateSchema = z.object({
  status: z.enum(['under_review', 'approved', 'rejected', 'adjustment_created', 'paid']),
  approved_amount: z.number().nonnegative().optional(),
  notes: z.string().trim().min(1).optional(),
});

/**
 * @openapi
 * /api/claims/{claimNumber}:
 *   put:
 *     tags: [Claims]
 *     summary: Transition a claim's status (submitted → under_review → approved/rejected/adjustment_created → paid)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status: { type: string, enum: [under_review, approved, rejected, adjustment_created, paid] }
 *               approved_amount: { type: number }
 *               notes: { type: string }
 *     responses:
 *       200: { description: Updated claim }
 *       400: { description: Invalid transition for the claim's current status }
 *       404: { description: Not found }
 */
claimsRouter.put('/:claimNumber', validateBody(updateSchema), auditLog('update_claim', { entityType: 'claim', entityIdParam: 'claimNumber' }), asyncHandler(async (req, res) => {
  const { status, approved_amount, notes } = req.body;
  const updated = await updateClaimStatus(req.params.claimNumber, status, approved_amount, notes);
  res.json({ data: updated });
}));

/**
 * @openapi
 * /api/claims/{claimNumber}/transitions:
 *   get:
 *     tags: [Claims]
 *     summary: List valid next statuses for a claim, given its current status
 *     responses:
 *       200: { description: Allowed next statuses }
 */
claimsRouter.get('/:claimNumber/transitions', asyncHandler(async (req, res) => {
  const detail = await getClaimDetail(req.params.claimNumber);
  if (!detail) throw notFound('Claim not found');
  res.json({ data: VALID_TRANSITIONS[detail.claim.status] ?? [] });
}));

claimsRouter.get('/:claimNumber/comments', asyncHandler(async (req, res) => {
  const detail = await getClaimDetail(req.params.claimNumber);
  if (!detail) throw notFound('Claim not found');
  res.json({ data: await listComments('claim', detail.claim.id) });
}));

claimsRouter.post('/:claimNumber/comments', validateBody(z.object({ body: z.string().trim().min(1) })), auditLog('comment_claim', { entityType: 'claim', entityIdParam: 'claimNumber' }), asyncHandler(async (req, res) => {
  const detail = await getClaimDetail(req.params.claimNumber);
  if (!detail) throw notFound('Claim not found');
  const comment = await addComment('claim', detail.claim.id, req.body.body, req.user.name);
  res.status(201).json({ data: comment });
}));

/**
 * @openapi
 * /api/claims/{claimNumber}/attachments:
 *   post:
 *     tags: [Claims]
 *     summary: Upload an evidence attachment for a claim
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, format: binary }
 *     responses:
 *       201: { description: Attachment stored }
 */
claimsRouter.post('/:claimNumber/attachments', attachmentUpload.single('file'), auditLog('upload_attachment', { entityType: 'claim', entityIdParam: 'claimNumber' }), asyncHandler(async (req, res) => {
  if (!req.file) throw badRequest('No file uploaded (expected multipart field "file")');
  const attachment = await addAttachment(req.params.claimNumber, req.file, req.user.name);
  res.status(201).json({ data: attachment });
}));

claimsRouter.get('/:claimNumber/attachments/:id/download', asyncHandler(async (req, res) => {
  const attachment = await getAttachment(req.params.claimNumber, req.params.id);
  if (!attachment) throw notFound('Attachment not found');
  res.download(join(config.uploadDir, attachment.filename), attachment.original_name);
}));
