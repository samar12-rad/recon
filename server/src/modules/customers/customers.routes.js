import { Router } from 'express';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { validateQuery } from '../../middleware/validate.js';
import { notFound } from '../../utils/AppError.js';
import { paginationSchema } from '../../utils/pagination.js';
import { listCustomers, getCustomerDetail } from './customers.service.js';

export const customersRouter = Router();

/**
 * @openapi
 * /api/customers:
 *   get:
 *     tags: [Customers]
 *     summary: List customers with aggregate invoice/discrepancy totals
 *     responses:
 *       200: { description: Paginated customer list }
 */
customersRouter.get('/', validateQuery(paginationSchema), asyncHandler(async (req, res) => {
  res.json(await listCustomers(req.query));
}));

/**
 * @openapi
 * /api/customers/{code}:
 *   get:
 *     tags: [Customers]
 *     summary: Customer 360 — profile, recent invoices, recent claims, discrepancy trend
 *     responses:
 *       200: { description: Customer detail }
 *       404: { description: Not found }
 */
customersRouter.get('/:code', asyncHandler(async (req, res) => {
  const detail = await getCustomerDetail(req.params.code);
  if (!detail) throw notFound('Customer not found');
  res.json({ data: detail });
}));
