CREATE TABLE invoices (
    id SERIAL PRIMARY KEY,
    invoice_number VARCHAR(50) NOT NULL UNIQUE,
    customer_code VARCHAR(50) NOT NULL,
    customer_name VARCHAR(200),
    invoice_date DATE NOT NULL,
    amount DOUBLE PRECISION NOT NULL,
    quantity DOUBLE PRECISION,
    product_code VARCHAR(50),
    pod_status VARCHAR(20) DEFAULT 'pending',
    pod_url TEXT,
    status VARCHAR(30) DEFAULT 'pending_reconciliation',
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);
CREATE INDEX idx_inv_customer ON invoices (customer_code);
CREATE INDEX idx_inv_status ON invoices (status);

CREATE TABLE customer_statements (
    id SERIAL PRIMARY KEY,
    customer_code VARCHAR(50) NOT NULL,
    customer_name VARCHAR(200),
    reference_number VARCHAR(50) NOT NULL,
    transaction_date DATE NOT NULL,
    amount DOUBLE PRECISION NOT NULL,
    transaction_type VARCHAR(30),
    description TEXT,
    supporting_doc_url TEXT,
    ingested_at TIMESTAMP DEFAULT now()
);
CREATE INDEX idx_cust_ref ON customer_statements (customer_code, reference_number);
CREATE INDEX idx_cust_date ON customer_statements (transaction_date);

CREATE TABLE reconciliation_results (
    id SERIAL PRIMARY KEY,
    invoice_id INTEGER NOT NULL REFERENCES invoices(id),
    invoice_number VARCHAR(50) NOT NULL,
    customer_code VARCHAR(50) NOT NULL,
    match_status VARCHAR(20),
    customer_reference VARCHAR(50),
    marico_amount DOUBLE PRECISION,
    customer_amount DOUBLE PRECISION,
    amount_difference DOUBLE PRECISION,
    quantity_difference DOUBLE PRECISION,
    mismatch_type VARCHAR(50),
    sub_type VARCHAR(50),
    resolution_suggestion VARCHAR(50),
    direction VARCHAR(20),
    severity VARCHAR(20),
    auto_resolvable INTEGER DEFAULT 0,
    resolution_status VARCHAR(20) DEFAULT 'open',
    resolution_notes TEXT,
    resolved_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT now(),
    updated_at TIMESTAMP DEFAULT now()
);
CREATE INDEX idx_rec_match ON reconciliation_results (match_status);
CREATE INDEX idx_rec_resolution ON reconciliation_results (resolution_status);
CREATE INDEX idx_rec_customer ON reconciliation_results (customer_code);
CREATE UNIQUE INDEX idx_rec_invoice ON reconciliation_results (invoice_id);

CREATE TABLE claims (
    id SERIAL PRIMARY KEY,
    claim_number VARCHAR(50) NOT NULL UNIQUE,
    customer_code VARCHAR(50) NOT NULL,
    customer_name VARCHAR(200),
    invoice_reference VARCHAR(50),
    reconciliation_result_id INTEGER REFERENCES reconciliation_results(id),
    claim_type VARCHAR(30),
    claimed_amount DOUBLE PRECISION NOT NULL,
    approved_amount DOUBLE PRECISION,
    status VARCHAR(20) NOT NULL DEFAULT 'submitted'
        CHECK (status IN ('submitted', 'under_review', 'approved', 'rejected', 'adjustment_created', 'paid')),
    evidence_notes TEXT,
    evidence_urls TEXT,
    submitted_at TIMESTAMP DEFAULT now(),
    assigned_to VARCHAR(100),
    reviewed_at TIMESTAMP,
    resolved_at TIMESTAMP
);
CREATE INDEX idx_claim_status ON claims (status);
CREATE INDEX idx_claim_customer ON claims (customer_code);
