import { Router } from 'express';
import { pool } from '../../db/pool.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { validateQuery } from '../../middleware/validate.js';
import { paginationSchema } from '../../utils/pagination.js';

export const auditRouter = Router();

/**
 * @openapi
 * /api/audit-log:
 *   get:
 *     tags: [Audit]
 *     summary: List recent audit log entries (who did what, when)
 *     responses:
 *       200: { description: Paginated audit log }
 */
auditRouter.get('/', validateQuery(paginationSchema.omit({ search: true })), asyncHandler(async (req, res) => {
  const { limit, offset } = req.query;
  const { rows: [{ count }] } = await pool.query('SELECT count(*) FROM audit_log');
  const { rows } = await pool.query(
    'SELECT * FROM audit_log ORDER BY created_at DESC LIMIT $1 OFFSET $2',
    [limit, offset]
  );
  res.json({ data: rows, total: Number(count), limit, offset });
}));
