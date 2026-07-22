import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { validateBody } from '../../middleware/validate.js';
import { auditLog } from '../../middleware/audit.js';
import { notFound } from '../../utils/AppError.js';
import { listSettings, updateSetting } from './settings.service.js';

export const settingsRouter = Router();

const updateSchema = z.object({ value: z.number() });

/**
 * @openapi
 * /api/settings:
 *   get:
 *     tags: [Settings]
 *     summary: List configurable reconciliation rule thresholds
 *     responses:
 *       200: { description: List of settings }
 */
settingsRouter.get('/', asyncHandler(async (req, res) => {
  res.json({ data: await listSettings() });
}));

/**
 * @openapi
 * /api/settings/{key}:
 *   put:
 *     tags: [Settings]
 *     summary: Update a rule threshold
 *     parameters:
 *       - in: path
 *         name: key
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [value]
 *             properties:
 *               value: { type: number }
 *     responses:
 *       200: { description: Updated setting }
 *       404: { description: Unknown setting key }
 */
settingsRouter.put('/:key', validateBody(updateSchema), auditLog('update_setting', { entityType: 'setting', entityIdParam: 'key' }), asyncHandler(async (req, res) => {
  const updated = await updateSetting(req.params.key, req.body.value);
  if (!updated) throw notFound(`Unknown setting: ${req.params.key}`);
  res.json({ data: updated });
}));
