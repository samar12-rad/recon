import { pool } from '../../db/pool.js';

export async function createJob(type, createdBy) {
  const { rows: [job] } = await pool.query(
    `INSERT INTO jobs (type, created_by) VALUES ($1, $2) RETURNING *`,
    [type, createdBy ?? null]
  );
  return job;
}

export async function startJob(id, total) {
  await pool.query(`UPDATE jobs SET status = 'running', total = $1, started_at = now() WHERE id = $2`, [total, id]);
}

export async function updateProgress(id, processed) {
  await pool.query(`UPDATE jobs SET processed = $1 WHERE id = $2`, [processed, id]);
}

export async function completeJob(id, result) {
  await pool.query(
    `UPDATE jobs SET status = 'completed', result = $1, finished_at = now() WHERE id = $2`,
    [JSON.stringify(result ?? {}), id]
  );
}

export async function failJob(id, error) {
  await pool.query(
    `UPDATE jobs SET status = 'failed', error = $1, finished_at = now() WHERE id = $2`,
    [String(error?.message ?? error), id]
  );
}

export async function getJob(id) {
  const { rows: [job] } = await pool.query('SELECT * FROM jobs WHERE id = $1', [id]);
  return job;
}

export async function listJobs(limit = 20) {
  const { rows } = await pool.query('SELECT * FROM jobs ORDER BY created_at DESC LIMIT $1', [limit]);
  return rows;
}

// Creates a job row and immediately returns it, then runs `worker(jobId)` in the background.
// `worker` is responsible for calling startJob/updateProgress itself and returning the result
// object to store on completion. The caller (an HTTP handler) responds 202 with the job row
// and the frontend polls GET /api/jobs/:id for progress.
//
// ponytail: in-process background execution, no queue/worker infra. Fine at this scale
// (single instance, jobs finish in seconds-to-minutes); swap for BullMQ+Redis if this needs
// to survive process restarts or run across multiple server instances.
export async function runJob(type, createdBy, worker) {
  const job = await createJob(type, createdBy);

  worker(job.id)
    .then((result) => completeJob(job.id, result))
    .catch((err) => failJob(job.id, err));

  return job;
}
