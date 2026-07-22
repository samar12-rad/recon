import { Router } from 'express';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { validateQuery } from '../../middleware/validate.js';
import { auditLog } from '../../middleware/audit.js';
import { csvUpload } from '../../middleware/upload.js';
import { badRequest } from '../../utils/AppError.js';
import { paginationSchema } from '../../utils/pagination.js';
import { listStatements, parseStatementRows, insertStatements } from './statements.service.js';

export const statementsRouter = Router();

/**
 * @openapi
 * /api/statements:
 *   get:
 *     tags: [Statements]
 *     summary: List customer statement transactions (paginated, searchable)
 *     responses:
 *       200: { description: Paginated statement list }
 */
statementsRouter.get('/', validateQuery(paginationSchema), asyncHandler(async (req, res) => {
  res.json(await listStatements(req.query));
}));

/**
 * @openapi
 * /api/statements/upload:
 *   post:
 *     tags: [Statements]
 *     summary: Upload a CSV of customer statements. Pass ?dryRun=true to validate without committing.
 *     parameters:
 *       - in: query
 *         name: dryRun
 *         schema: { type: boolean }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file: { type: string, format: binary }
 *     responses:
 *       200: { description: Validation report or commit summary }
 */
statementsRouter.post('/upload', csvUpload.single('file'), auditLog('upload_statements'), asyncHandler(async (req, res) => {
  if (!req.file) throw badRequest('No file uploaded (expected multipart field "file")');

  const { total, valid, errors } = parseStatementRows(req.file.buffer.toString('utf-8'));
  const dryRun = req.query.dryRun === 'true';

  if (dryRun) {
    return res.json({ dryRun: true, total, validCount: valid.length, errorCount: errors.length, errors: errors.slice(0, 20) });
  }

  const inserted = await insertStatements(valid);
  res.json({ dryRun: false, total, inserted, errorCount: errors.length, errors: errors.slice(0, 20) });
}));
