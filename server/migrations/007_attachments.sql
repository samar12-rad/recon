CREATE TABLE attachments (
    id SERIAL PRIMARY KEY,
    claim_id INTEGER NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
    filename VARCHAR(300) NOT NULL,
    original_name VARCHAR(300) NOT NULL,
    mime_type VARCHAR(100),
    size INTEGER,
    uploaded_by VARCHAR(200),
    uploaded_at TIMESTAMP DEFAULT now()
);
CREATE INDEX idx_attachments_claim ON attachments (claim_id);
