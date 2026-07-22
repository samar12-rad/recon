// Runs before the test framework loads any test file, in the same process the
// tests execute in. Must set env vars BEFORE any test file imports app code,
// since src/config/index.js reads process.env at import time. dotenv (loaded
// inside config/index.js via 'dotenv/config') never overrides vars that are
// already set, so setting these here wins over server/.env.
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL || 'postgresql://postgres:password@localhost:5433/reconciliation_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.NODE_ENV = 'test';
