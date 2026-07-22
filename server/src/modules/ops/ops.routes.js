import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { validateBody } from '../../middleware/validate.js';
import { auditLog } from '../../middleware/audit.js';
import { runJob, updateProgress, startJob } from '../jobs/jobs.service.js';
import { seedSampleData } from './seedSample.js';
import { generateDataset } from '../dataset/generator.js';

export const opsRouter = Router();

/**
 * @openapi
 * /api/ops/seed-sample:
 *   post:
 *     tags: [Ops]
 *     summary: Load the small bundled sample dataset (4 invoices, 5 statements)
 *     responses:
 *       200: { description: Rows inserted }
 */
opsRouter.post('/seed-sample', auditLog('seed_sample_data'), asyncHandler(async (req, res) => {
  res.json({ status: 'success', ...(await seedSampleData()) });
}));

const generateSchema = z.object({
  invoiceCount: z.number().int().min(10).max(20000).default(2000),
  customerCount: z.number().int().min(1).max(2000).default(60),
});

/**
 * @openapi
 * /api/ops/generate-dataset:
 *   post:
 *     tags: [Ops]
 *     summary: Generate a large realistic synthetic dataset as a background job
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               invoiceCount: { type: integer }
 *               customerCount: { type: integer }
 *     responses:
 *       202: { description: Job accepted, poll GET /api/jobs/{id} for progress }
 */
opsRouter.post('/generate-dataset', validateBody(generateSchema), auditLog('generate_dataset'), asyncHandler(async (req, res) => {
  const { invoiceCount, customerCount } = req.body;

  const job = await runJob('dataset_generation', req.user.email, async (jobId) => {
    await startJob(jobId, invoiceCount);
    return generateDataset({ invoiceCount, customerCount, onProgress: (n) => updateProgress(jobId, n) });
  });

  res.status(202).json({ data: job });
}));
