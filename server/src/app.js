import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';

import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import { openapiSpec } from './docs/openapi.js';
import { requireAuth } from './middleware/auth.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

import { authRouter } from './modules/auth/auth.routes.js';
import { invoicesRouter } from './modules/invoices/invoices.routes.js';
import { statementsRouter } from './modules/statements/statements.routes.js';
import { mismatchesRouter } from './modules/mismatches/mismatches.routes.js';
import { claimsRouter } from './modules/claims/claims.routes.js';
import { dashboardRouter, exportRouter } from './modules/dashboard/dashboard.routes.js';
import { customersRouter } from './modules/customers/customers.routes.js';
import { searchRouter } from './modules/search/search.routes.js';
import { settingsRouter } from './modules/settings/settings.routes.js';
import { jobsRouter } from './modules/jobs/jobs.routes.js';
import { reconciliationRouter } from './modules/reconciliation/reconciliation.routes.js';
import { opsRouter } from './modules/ops/ops.routes.js';
import { auditRouter } from './modules/audit/audit.routes.js';

export const app = express();

app.use(helmet());
app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(pinoHttp({ logger }));
app.use('/api', apiLimiter);

app.get('/health', (req, res) => res.json({ status: 'healthy', timestamp: new Date().toISOString() }));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec));
app.get('/api/docs.json', (req, res) => res.json(openapiSpec));

// public
app.use('/api/auth', authRouter);

// everything below requires a logged-in session
app.use('/api', requireAuth);

app.use('/api/dashboard', dashboardRouter);
app.use('/api/export', exportRouter);
app.use('/api/invoices', invoicesRouter);
app.use('/api/statements', statementsRouter);
app.use('/api/mismatches', mismatchesRouter);
app.use('/api/claims', claimsRouter);
app.use('/api/customers', customersRouter);
app.use('/api/search', searchRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/jobs', jobsRouter);
app.use('/api/reconcile', reconciliationRouter);
app.use('/api/ops', opsRouter);
app.use('/api/audit-log', auditRouter);

app.use(notFoundHandler);
app.use(errorHandler);
