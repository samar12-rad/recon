import { pool } from '../../db/pool.js';

export async function addComment(entityType, entityId, body, author) {
  const { rows: [comment] } = await pool.query(
    `INSERT INTO comments (entity_type, entity_id, body, author) VALUES ($1, $2, $3, $4) RETURNING *`,
    [entityType, entityId, body, author]
  );
  return comment;
}

export async function listComments(entityType, entityId) {
  const { rows } = await pool.query(
    'SELECT * FROM comments WHERE entity_type = $1 AND entity_id = $2 ORDER BY created_at ASC',
    [entityType, entityId]
  );
  return rows;
}
