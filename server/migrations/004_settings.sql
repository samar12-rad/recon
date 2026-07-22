CREATE TABLE settings (
    key VARCHAR(100) PRIMARY KEY,
    value JSONB NOT NULL,
    label VARCHAR(200) NOT NULL,
    description TEXT,
    updated_at TIMESTAMP DEFAULT now()
);

INSERT INTO settings (key, value, label, description) VALUES
    ('date_tolerance_days', '7', 'Date tolerance (days)', 'Max days between invoice date and statement date to still count as an amount/date match'),
    ('small_diff_auto_resolve_threshold', '500', 'Auto-resolve threshold (₹)', 'Price mismatches smaller than this are auto-resolved instead of escalated'),
    ('medium_severity_threshold', '1000', 'Medium severity threshold (₹)', 'Mismatches with an absolute difference above this are flagged medium severity'),
    ('high_severity_threshold', '10000', 'High severity threshold (₹)', 'Mismatches with an absolute difference above this are flagged high severity'),
    ('classification_small_pct', '2', 'Small price-diff cutoff (%)', 'Price mismatches within this percentage of the invoice amount are classified as a small difference'),
    ('classification_medium_pct', '10', 'Medium price-diff cutoff (%)', 'Price mismatches within this percentage are classified medium; above it, large')
ON CONFLICT (key) DO NOTHING;
