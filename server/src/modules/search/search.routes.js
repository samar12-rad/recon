import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../../db/pool.js';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { validateQuery } from '../../middleware/validate.js';

export const searchRouter = Router();

const searchSchema = z.object({ q: z.string().trim().min(1) });

/**
 * @openapi
 * /api/search:
 *   get:
 *     tags: [Search]
 *     summary: Global search across invoices, claims, and customers
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Grouped search results }
 */
searchRouter.get('/', validateQuery(searchSchema), asyncHandler(async (req, res) => {
  const term = `%${req.query.q}%`;

  const [invoices, claims, customers] = await Promise.all([
    pool.query(
      `SELECT invoice_number, customer_code, customer_name, amount, status
       FROM invoices WHERE invoice_number ILIKE $1 OR customer_code ILIKE $1 OR customer_name ILIKE $1 LIMIT 5`,
      [term]
    ),
    pool.query(
      `SELECT claim_number, customer_code, invoice_reference, status, claimed_amount
       FROM claims WHERE claim_number ILIKE $1 OR invoice_reference ILIKE $1 OR customer_code ILIKE $1 LIMIT 5`,
      [term]
    ),
    pool.query(
      `SELECT DISTINCT customer_code, customer_name FROM invoices
       WHERE customer_code ILIKE $1 OR customer_name ILIKE $1 LIMIT 5`,
      [term]
    ),
  ]);

  res.json({
    invoices: invoices.rows,
    claims: claims.rows,
    customers: customers.rows,
  });
}));
