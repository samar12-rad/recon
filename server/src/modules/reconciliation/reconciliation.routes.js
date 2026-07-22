import { Router } from 'express';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { auditLog } from '../../middleware/audit.js';
import { runJob } from '../jobs/jobs.service.js';
import { runFullReconciliation } from './reconciliation.service.js';

export const reconciliationRouter = Router();

/**
 * @openapi
 * /api/reconcile/run:
 *   post:
 *     tags: [Reconciliation]
 *     summary: Kick off a reconciliation run (matching + classification + auto-resolution) as a background job
 *     responses:
 *       202: { description: Job accepted, poll GET /api/jobs/{id} for progress }
 */
reconciliationRouter.post('/run', auditLog('run_reconciliation'), asyncHandler(async (req, res) => {
  const job = await runJob('reconciliation', req.user.email, runFullReconciliation);
  res.status(202).json({ data: job });
}));
