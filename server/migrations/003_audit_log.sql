CREATE TABLE audit_log (
    id SERIAL PRIMARY KEY,
    user_email VARCHAR(200),
    method VARCHAR(10) NOT NULL,
    path VARCHAR(300) NOT NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id VARCHAR(50),
    details JSONB,
    ip VARCHAR(64),
    created_at TIMESTAMP DEFAULT now()
);
CREATE INDEX idx_audit_created ON audit_log (created_at DESC);
CREATE INDEX idx_audit_entity ON audit_log (entity_type, entity_id);
