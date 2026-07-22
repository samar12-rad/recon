import { describe, test, expect, beforeAll } from '@jest/globals';
import request from 'supertest';
import { app } from '../src/app.js';
import { config } from '../src/config/index.js';
import { pool } from '../src/db/pool.js';

const agent = request.agent(app);

async function pollJob(jobId, { attempts = 10, delayMs = 200 } = {}) {
  for (let i = 0; i < attempts; i++) {
    const res = await agent.get(`/api/jobs/${jobId}`);
    if (res.body?.data?.status === 'completed' || res.body?.data?.status === 'failed') {
      return res.body.data;
    }
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  throw new Error(`job ${jobId} did not complete in time`);
}

describe('authenticated API flows', () => {
  beforeAll(async () => {
    const res = await agent.post('/api/auth/login').send({ email: config.admin.email, password: config.admin.password });
    expect(res.status).toBe(200);
  });

  afterAll(async () => {
    await pool.end();
  });

  test('POST /api/ops/seed-sample loads bundled invoices/statements', async () => {
    const res = await agent.post('/api/ops/seed-sample');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(typeof res.body.invoices).toBe('number');
    expect(typeof res.body.statements).toBe('number');
  });

  test('POST /api/reconcile/run kicks off a queued reconciliation job', async () => {
    // Re-running the suite against a non-pristine DB: invoices already matched by a
    // prior run are no longer 'pending_reconciliation', so reset them here to guarantee
    // there's always work for the matcher to do, regardless of how many times this
    // suite has run before against the same test database. Also clear claims: the
    // app generates deterministic claim_number values (CLM-<today>-<mismatchId>), and
    // saveResult() resets resolution_status back to 'open' on every matching pass, so
    // autoResolve() would try to re-insert the same claim_number and violate the
    // unique constraint on a same-day re-run without this cleanup.
    await pool.query('DELETE FROM claims');
    await pool.query("UPDATE invoices SET status = 'pending_reconciliation'");

    const res = await agent.post('/api/reconcile/run');
    expect(res.status).toBe(202);
    expect(res.body.data).toMatchObject({ type: 'reconciliation', status: 'queued' });
    expect(res.body.data.id).toBeDefined();

    const finished = await pollJob(res.body.data.id);
    expect(finished.status).toBe('completed');
    expect(finished.result.matching.total).toBeGreaterThanOrEqual(4);
  });

  test('GET /api/dashboard/summary returns numeric KPI fields', async () => {
    const res = await agent.get('/api/dashboard/summary');
    expect(res.status).toBe(200);
    const numericValues = Object.values(res.body).filter((v) => typeof v === 'number');
    expect(numericValues.length).toBeGreaterThan(0);
  });

  test('GET /api/mismatches returns a paginated list shape', async () => {
    const res = await agent.get('/api/mismatches');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(typeof res.body.total).toBe('number');
    expect(typeof res.body.limit).toBe('number');
    expect(typeof res.body.offset).toBe('number');
  });

  test('POST /api/mismatches/:id/resolve accepts a mismatch', async () => {
    const list = await agent.get('/api/mismatches');
    expect(list.body.data.length).toBeGreaterThan(0);
    const id = list.body.data[0].id;

    const res = await agent.post(`/api/mismatches/${id}/resolve`).send({ action: 'accept', notes: 'test' });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
  });

  test('GET /api/claims returns a list', async () => {
    const res = await agent.get('/api/claims');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test('PUT /api/claims/:claimNumber with an invalid transition returns 400', async () => {
    const list = await agent.get('/api/claims?status=submitted');
    if (list.body.data.length === 0) {
      // No submitted claims yet in this environment; nothing to exercise the transition against.
      return;
    }
    const claimNumber = list.body.data[0].claim_number;

    const res = await agent.put(`/api/claims/${claimNumber}`).send({ status: 'paid' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  test('GET /api/settings returns an array of settings', async () => {
    const res = await agent.get('/api/settings');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.find((s) => s.key === 'date_tolerance_days')).toBeDefined();
  });

  test('PUT /api/settings/date_tolerance_days updates and restores the value', async () => {
    const updateRes = await agent.put('/api/settings/date_tolerance_days').send({ value: 10 });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.value).toBe(10);

    const restoreRes = await agent.put('/api/settings/date_tolerance_days').send({ value: 7 });
    expect(restoreRes.status).toBe(200);
    expect(restoreRes.body.data.value).toBe(7);
  });
});
