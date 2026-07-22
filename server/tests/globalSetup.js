// Jest globalSetup: runs once, in its own process, before any test file/worker
// starts. We set the same env vars here (this process is separate from the
// worker processes that setupEnv.js patches) and run migrations + admin seed
// once so the schema/admin user exist before any test hits the API.
export default async function globalSetup() {
  process.env.DATABASE_URL =
    process.env.TEST_DATABASE_URL || 'postgresql://postgres:password@localhost:5433/reconciliation_test';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
  process.env.NODE_ENV = 'test';

  const { runMigrations } = await import('../src/db/migrate.js');
  const { ensureAdminUser } = await import('../src/modules/auth/seedAdmin.js');
  const { pool } = await import('../src/db/pool.js');

  await runMigrations();
  await ensureAdminUser();
  await pool.end();
}
