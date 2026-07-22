import { describe, test, expect, afterAll } from '@jest/globals';
import request from 'supertest';
import { app } from '../src/app.js';
import { config } from '../src/config/index.js';
import { pool } from '../src/db/pool.js';

afterAll(async () => {
  await pool.end();
});

describe('auth', () => {
  test('POST /api/auth/login with correct admin credentials returns 200, user, and Set-Cookie', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: config.admin.email, password: config.admin.password });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ email: config.admin.email });
    expect(res.headers['set-cookie']).toBeDefined();
    expect(res.headers['set-cookie'].some((c) => c.startsWith(`${config.cookieName}=`))).toBe(true);
  });

  test('POST /api/auth/login with wrong password returns 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: config.admin.email, password: 'definitely-wrong-password' });

    expect(res.status).toBe(401);
  });

  test('GET /api/auth/me without cookie returns 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error).toBeDefined();
  });

  test('GET /api/dashboard/summary without cookie returns 401 (global requireAuth gate)', async () => {
    const res = await request(app).get('/api/dashboard/summary');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Login required' });
  });

  test('POST /api/auth/logout returns 200 and clears the session cookie', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(200);
    const setCookie = res.headers['set-cookie'];
    expect(setCookie).toBeDefined();
    expect(setCookie.some((c) => c.startsWith(`${config.cookieName}=;`) || c.includes(`${config.cookieName}=;`))).toBe(true);
  });
});
