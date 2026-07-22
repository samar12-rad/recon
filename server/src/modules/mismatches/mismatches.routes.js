import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { validateBody, validateQuery } from '../../middleware/validate.js';
import { auditLog } from '../../middleware/audit.js';
import { notFound } from '../../utils/AppError.js';
import { paginationSchema } from '../../utils/pagination.js';
import { listMismatches, getMismatchDetail, resolveMismatch } from './mismatches.service.js';
import { addComment, listComments } from '../comments/comments.service.js';

export const mismatchesRouter = Router();

const listSchema = paginationSchema.extend({
  severity: z.enum(['low', 'medium', 'high']).optional(),
  resolutionStatus: z.string().optional(),
});

/**
 * @openapi
 * /api/mismatches:
 *   get:
 *     tags: [Mismatches]
 *     summary: List reconciliation mismatches (paginated, filterable by severity/status)
 *     responses:
 *       200: { description: Paginated mismatch list }
 */
mismatchesRouter.get('/', validateQuery(listSchema), asyncHandler(async (req, res) => {
  res.json(await listMismatches(req.query));
}));

/**
 * @openapi
 * /api/mismatches/{id}:
 *   get:
 *     tags: [Mismatches]
 *     summary: Mismatch drill-down — result, invoice, claim, comments
 *     responses:
 *       200: { description: Mismatch detail }
 *       404: { description: Not found }
 */
mismatchesRouter.get('/:id', asyncHandler(async (req, res) => {
  const detail = await getMismatchDetail(req.params.id);
  if (!detail) throw notFound('Mismatch not found');
  res.json({ data: detail });
}));

const resolveSchema = z.object({
  action: z.enum(['accept', 'reject', 'adjust']),
  notes: z.string().trim().min(1),
});

/**
 * @openapi
 * /api/mismatches/{id}/resolve:
 *   post:
 *     tags: [Mismatches]
 *     summary: Manually resolve a mismatch (accept/reject/adjust)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [action, notes]
 *             properties:
 *               action: { type: string, enum: [accept, reject, adjust] }
 *               notes: { type: string }
 *     responses:
 *       200: { description: Resolved }
 *       404: { description: Not found }
 */
mismatchesRouter.post('/:id/resolve', validateBody(resolveSchema), auditLog('resolve_mismatch', { entityType: 'mismatch', entityIdParam: 'id' }), asyncHandler(async (req, res) => {
  const { action, notes } = req.body;
  const result = await resolveMismatch(req.params.id, action, notes);
  if (!result) throw notFound('Mismatch not found');
  res.json({ status: 'success', ...result });
}));

/**
 * @openapi
 * /api/mismatches/{id}/comments:
 *   get:
 *     tags: [Mismatches]
 *     summary: List comments on a mismatch
 *     responses:
 *       200: { description: Comments }
 *   post:
 *     tags: [Mismatches]
 *     summary: Add a comment to a mismatch
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [body]
 *             properties:
 *               body: { type: string }
 *     responses:
 *       201: { description: Comment created }
 */
mismatchesRouter.get('/:id/comments', asyncHandler(async (req, res) => {
  res.json({ data: await listComments('mismatch', req.params.id) });
}));

mismatchesRouter.post('/:id/comments', validateBody(z.object({ body: z.string().trim().min(1) })), auditLog('comment_mismatch', { entityType: 'mismatch', entityIdParam: 'id' }), asyncHandler(async (req, res) => {
  const comment = await addComment('mismatch', req.params.id, req.body.body, req.user.name);
  res.status(201).json({ data: comment });
}));
