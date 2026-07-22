CREATE TABLE jobs (
    id SERIAL PRIMARY KEY,
    type VARCHAR(30) NOT NULL CHECK (type IN ('reconciliation', 'csv_import', 'dataset_generation')),
    status VARCHAR(20) NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'failed')),
    total INTEGER DEFAULT 0,
    processed INTEGER DEFAULT 0,
    result JSONB,
    error TEXT,
    created_by VARCHAR(200),
    created_at TIMESTAMP DEFAULT now(),
    started_at TIMESTAMP,
    finished_at TIMESTAMP
);
CREATE INDEX idx_jobs_status ON jobs (status);
