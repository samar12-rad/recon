CREATE TABLE comments (
    id SERIAL PRIMARY KEY,
    entity_type VARCHAR(20) NOT NULL CHECK (entity_type IN ('mismatch', 'claim')),
    entity_id INTEGER NOT NULL,
    body TEXT NOT NULL,
    author VARCHAR(200) NOT NULL,
    created_at TIMESTAMP DEFAULT now()
);
CREATE INDEX idx_comments_entity ON comments (entity_type, entity_id);
