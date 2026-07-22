import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import { validateQuery } from '../../middleware/validate.js';
import { auditLog } from '../../middleware/audit.js';
import { csvUpload } from '../../middleware/upload.js';
import { notFound, badRequest } from '../../utils/AppError.js';
import { paginationSchema } from '../../utils/pagination.js';
import { listInvoices, getInvoiceDetail, parseInvoiceRows, insertInvoices } from './invoices.service.js';

export const invoicesRouter = Router();

const listSchema = paginationSchema.extend({ status: z.string().optional() });

/**
 * @openapi
 * /api/invoices:
 *   get:
 *     tags: [Invoices]
 *     summary: List invoices (paginated, searchable)
 *     responses:
 *       200: { description: Paginated invoice list }
 */
invoicesRouter.get('/', validateQuery(listSchema), asyncHandler(async (req, res) => {
  res.json(await listInvoices(req.query));
}));

/**
 * @openapi
 * /api/invoices/{invoiceNumber}:
 *   get:
 *     tags: [Invoices]
 *     summary: Invoice drill-down — invoice, matched statement, reconciliation result, claim, comments
 *     parameters:
 *       - in: path
 *         name: invoiceNumber
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Invoice detail }
 *       404: { description: Invoice not found }
 */
invoicesRouter.get('/:invoiceNumber', asyncHandler(async (req, res) => {
  const detail = await getInvoiceDetail(req.params.invoiceNumber);
  if (!detail) throw notFound('Invoice not found');
  res.json({ data: detail });
}));

/**
 * @openapi
 * /api/invoices/upload:
 *   post:
 *     tags: [Invoices]
 *     summary: Upload a CSV of invoices. Pass ?dryRun=true to validate without committing.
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
invoicesRouter.post('/upload', csvUpload.single('file'), auditLog('upload_invoices'), asyncHandler(async (req, res) => {
  if (!req.file) throw badRequest('No file uploaded (expected multipart field "file")');

  const { total, valid, errors } = parseInvoiceRows(req.file.buffer.toString('utf-8'));
  const dryRun = req.query.dryRun === 'true';

  if (dryRun) {
    return res.json({ dryRun: true, total, validCount: valid.length, errorCount: errors.length, errors: errors.slice(0, 20) });
  }

  const inserted = await insertInvoices(valid);
  res.json({ dryRun: false, total, inserted, skipped: valid.length - inserted, errorCount: errors.length, errors: errors.slice(0, 20) });
}));
