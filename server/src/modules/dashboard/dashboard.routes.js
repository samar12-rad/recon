import { Router } from 'express';
import { asyncHandler } from '../../middleware/asyncHandler.js';
import {
  getSummary, getTrend, getSeverityBreakdown, getAgingBuckets, getCustomerSummary, exportReconciliation, toCsv,
} from './dashboard.service.js';

export const dashboardRouter = Router();
export const exportRouter = Router();

/**
 * @openapi
 * /api/dashboard/summary:
 *   get:
 *     tags: [Dashboard]
 *     summary: Top-line KPIs
 *     responses:
 *       200: { description: KPI summary }
 */
dashboardRouter.get('/summary', asyncHandler(async (req, res) => res.json(await getSummary())));

/**
 * @openapi
 * /api/dashboard/trend:
 *   get:
 *     tags: [Dashboard]
 *     summary: Daily match/mismatch/unmatched counts for the trend chart
 *     responses:
 *       200: { description: Trend series }
 */
dashboardRouter.get('/trend', asyncHandler(async (req, res) => res.json({ data: await getTrend(Number(req.query.days) || 30) })));

/**
 * @openapi
 * /api/dashboard/severity-breakdown:
 *   get:
 *     tags: [Dashboard]
 *     summary: Open mismatch counts by severity
 *     responses:
 *       200: { description: Severity breakdown }
 */
dashboardRouter.get('/severity-breakdown', asyncHandler(async (req, res) => res.json({ data: await getSeverityBreakdown() })));

/**
 * @openapi
 * /api/dashboard/aging:
 *   get:
 *     tags: [Dashboard]
 *     summary: Unresolved mismatches bucketed by age
 *     responses:
 *       200: { description: Aging buckets }
 */
dashboardRouter.get('/aging', asyncHandler(async (req, res) => res.json({ data: await getAgingBuckets() })));

/**
 * @openapi
 * /api/dashboard/customers:
 *   get:
 *     tags: [Dashboard]
 *     summary: Customer-wise mismatch discrepancy summary
 *     responses:
 *       200: { description: Customer summary }
 */
dashboardRouter.get('/customers', asyncHandler(async (req, res) => res.json({ data: await getCustomerSummary() })));

/**
 * @openapi
 * /api/export/reconciliation.json:
 *   get:
 *     tags: [Export]
 *     summary: Export all reconciliation results as JSON
 *     responses:
 *       200: { description: Export payload }
 */
exportRouter.get('/reconciliation.json', asyncHandler(async (req, res) => {
  const data = await exportReconciliation();
  res.json({ export_date: new Date().toISOString(), total_records: data.length, data });
}));

/**
 * @openapi
 * /api/export/reconciliation.csv:
 *   get:
 *     tags: [Export]
 *     summary: Download all reconciliation results as a CSV file
 *     responses:
 *       200: { description: CSV file }
 */
exportRouter.get('/reconciliation.csv', asyncHandler(async (req, res) => {
  const data = await exportReconciliation();
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="reconciliation-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(toCsv(data));
}));
