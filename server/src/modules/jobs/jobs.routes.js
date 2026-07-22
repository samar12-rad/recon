import { Router } from 'express';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { notFound } from '../../utils/AppError.js';
import { getJob, listJobs } from './jobs.service.js';

export const jobsRouter = Router();

/**
 * @openapi
 * /api/jobs:
 *   get:
 *     tags: [Jobs]
 *     summary: List recent background jobs (reconciliation runs, imports, dataset generation)
 *     responses:
 *       200: { description: Recent jobs }
 */
jobsRouter.get('/', asyncHandler(async (req, res) => {
  res.json({ data: await listJobs() });
}));

/**
 * @openapi
 * /api/jobs/{id}:
 *   get:
 *     tags: [Jobs]
 *     summary: Poll a background job's status/progress
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200: { description: Job status }
 *       404: { description: Job not found }
 */
jobsRouter.get('/:id', asyncHandler(async (req, res) => {
  const job = await getJob(req.params.id);
  if (!job) throw notFound('Job not found');
  res.json({ data: job });
}));
