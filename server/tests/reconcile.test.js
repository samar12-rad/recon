import { describe, test, expect } from '@jest/globals';
import { matchInvoice, analyzeMatch, unmatchedResult } from '../src/modules/reconciliation/matching.js';
import { classifyMismatch } from '../src/modules/reconciliation/classifier.js';
import { decideResolution } from '../src/modules/reconciliation/autoResolver.js';
import { VALID_TRANSITIONS } from '../src/modules/claims/claims.service.js';

const settings = {
  date_tolerance_days: 7,
  medium_severity_threshold: 1000,
  high_severity_threshold: 10000,
};

const baseInvoice = {
  invoice_number: 'INV-100',
  customer_code: 'CUST1',
  invoice_date: '2026-01-01',
  amount: 5000,
  quantity: null,
};

describe('matching.js', () => {
  test('exact match: same reference_number, same amount', () => {
    const statements = [{ reference_number: 'INV-100', transaction_date: '2026-01-01', amount: 5000, customer_code: 'CUST1' }];
    const result = matchInvoice(baseInvoice, statements, settings);
    expect(result.match_status).toBe('exact');
    expect(result.severity).toBe('low');
    expect(result.auto_resolvable).toBe(1);
    expect(result.amount_difference).toBe(0);
  });

  test('price mismatch: small difference stays low severity', () => {
    const statements = [{ reference_number: 'INV-100', transaction_date: '2026-01-01', amount: 4990, customer_code: 'CUST1' }];
    const result = matchInvoice(baseInvoice, statements, settings);
    expect(result.match_status).toBe('partial');
    expect(result.mismatch_type).toBe('price_mismatch');
    expect(result.severity).toBe('low');
    expect(result.auto_resolvable).toBe(1);
  });

  test('price mismatch: medium severity above medium threshold', () => {
    const statements = [{ reference_number: 'INV-100', transaction_date: '2026-01-01', amount: 3500, customer_code: 'CUST1' }];
    const result = analyzeMatch(baseInvoice, statements[0], settings);
    expect(Math.abs(result.amount_difference)).toBeGreaterThan(settings.medium_severity_threshold);
    expect(result.severity).toBe('medium');
    expect(result.auto_resolvable).toBe(0);
  });

  test('price mismatch: high severity above high threshold', () => {
    const invoice = { ...baseInvoice, amount: 20000 };
    const statements = [{ reference_number: 'INV-100', transaction_date: '2026-01-01', amount: 5000, customer_code: 'CUST1' }];
    const result = analyzeMatch(invoice, statements[0], settings);
    expect(Math.abs(result.amount_difference)).toBeGreaterThan(settings.high_severity_threshold);
    expect(result.severity).toBe('high');
    expect(result.auto_resolvable).toBe(0);
  });

  test('date-tolerance matching: matches by amount within tolerance window despite different reference', () => {
    const statements = [{ reference_number: 'UNRELATED-REF', transaction_date: '2026-01-05', amount: 5000, customer_code: 'CUST1' }];
    const result = matchInvoice(baseInvoice, statements, settings);
    expect(result.match_status).toBe('exact');
    expect(result.customer_reference).toBe('UNRELATED-REF');
  });

  test('date-tolerance matching: does not match when outside the tolerance window and amount differs from reference-only match', () => {
    const statements = [{ reference_number: 'UNRELATED-REF', transaction_date: '2026-02-01', amount: 5000, customer_code: 'CUST1' }];
    const result = matchInvoice(baseInvoice, statements, settings);
    // Outside date tolerance and no reference overlap -> falls through to unmatched
    expect(result.match_status).toBe('unmatched');
  });

  test('fuzzy reference matching: statement reference contained in invoice number', () => {
    const invoice = { ...baseInvoice, invoice_number: 'PFX-INV-100-SFX', amount: 5000 };
    const statements = [{ reference_number: 'INV-100', transaction_date: '2026-06-01', amount: 5000, customer_code: 'CUST1' }];
    const result = matchInvoice(invoice, statements, settings);
    expect(result.match_status).toBe('exact');
  });

  test('fuzzy reference matching: invoice number contained in statement reference', () => {
    const statements = [{ reference_number: 'PFX-INV-100-SFX', transaction_date: '2026-06-01', amount: 5000, customer_code: 'CUST1' }];
    const result = matchInvoice(baseInvoice, statements, settings);
    expect(result.match_status).toBe('exact');
  });

  test('unmatched: no statements at all', () => {
    const result = matchInvoice(baseInvoice, [], settings);
    expect(result.match_status).toBe('unmatched');
    expect(result.mismatch_type).toBe('missing_in_customer_book');
    expect(result.resolution_status).toBe('escalated');
  });

  test('unmatchedResult() directly', () => {
    const result = unmatchedResult(baseInvoice);
    expect(result.match_status).toBe('unmatched');
    expect(result.marico_amount).toBe(baseInvoice.amount);
    expect(result.customer_amount).toBe(0);
  });
});

describe('classifier.js', () => {
  const classifySettings = { classification_small_pct: 2, classification_medium_pct: 10 };

  test('small price-diff percentage classification', () => {
    const result = { mismatch_type: 'price_mismatch', amount_difference: 50, marico_amount: 5000, customer_reference: 'REF-1' };
    const classified = classifyMismatch(result, classifySettings);
    expect(classified.sub_type).toBe('small_price_diff');
    expect(classified.resolution_suggestion).toBe('auto_approve');
    expect(classified.direction).toBe('marico_higher');
  });

  test('medium price-diff percentage classification', () => {
    const result = { mismatch_type: 'price_mismatch', amount_difference: 300, marico_amount: 5000, customer_reference: 'REF-1' };
    const classified = classifyMismatch(result, classifySettings);
    expect(classified.sub_type).toBe('medium_price_diff');
    expect(classified.resolution_suggestion).toBe('review_pricing_agreement');
  });

  test('large price-diff percentage classification', () => {
    const result = { mismatch_type: 'price_mismatch', amount_difference: -1000, marico_amount: 5000, customer_reference: 'REF-1' };
    const classified = classifyMismatch(result, classifySettings);
    expect(classified.sub_type).toBe('large_price_diff');
    expect(classified.resolution_suggestion).toBe('escalate_to_sales');
    expect(classified.direction).toBe('customer_higher');
  });

  test('customer_reference containing CLM forces claim_dispute', () => {
    const result = { mismatch_type: 'price_mismatch', amount_difference: 50, marico_amount: 5000, customer_reference: 'CLM-2026-01' };
    const classified = classifyMismatch(result, classifySettings);
    expect(classified.mismatch_type).toBe('claim_dispute');
    expect(classified.sub_type).toBe('customer_claim');
    expect(classified.resolution_suggestion).toBe('verify_claim_documentation');
  });
});

describe('autoResolver.js', () => {
  const resolverSettings = { small_diff_auto_resolve_threshold: 100 };
  const now = new Date('2026-07-22T00:00:00Z');

  test('small diff auto-resolves', () => {
    const mismatch = { mismatch_type: 'price_mismatch', amount_difference: 50 };
    const result = decideResolution(mismatch, resolverSettings, now);
    expect(result.resolution_status).toBe('resolved');
    expect(result.claim).toBeNull();
    expect(result.resolved_at).toBe(now);
  });

  test('positive amount_difference price_mismatch creates a price_protection claim', () => {
    const mismatch = { mismatch_type: 'price_mismatch', amount_difference: 500 };
    const result = decideResolution(mismatch, resolverSettings, now);
    expect(result.resolution_status).toBe('in_progress');
    expect(result.claim).toMatchObject({ claim_type: 'price_protection' });
  });

  test('negative amount_difference price_mismatch creates an overpayment claim', () => {
    const mismatch = { mismatch_type: 'price_mismatch', amount_difference: -500 };
    const result = decideResolution(mismatch, resolverSettings, now);
    expect(result.resolution_status).toBe('in_progress');
    expect(result.claim).toMatchObject({ claim_type: 'overpayment' });
  });

  test('missing_in_customer_book escalates', () => {
    const mismatch = { mismatch_type: 'missing_in_customer_book', amount_difference: 5000 };
    const result = decideResolution(mismatch, resolverSettings, now);
    expect(result.resolution_status).toBe('escalated');
    expect(result.claim).toBeNull();
  });
});

describe('claims.service.js VALID_TRANSITIONS', () => {
  test('terminal states have no outgoing transitions', () => {
    expect(VALID_TRANSITIONS.rejected).toEqual([]);
    expect(VALID_TRANSITIONS.paid).toEqual([]);
  });

  test('submitted can move to under_review, approved, rejected, or adjustment_created', () => {
    expect(VALID_TRANSITIONS.submitted).toEqual(
      expect.arrayContaining(['under_review', 'approved', 'rejected', 'adjustment_created'])
    );
  });

  test('approved and adjustment_created only lead to paid', () => {
    expect(VALID_TRANSITIONS.approved).toEqual(['paid']);
    expect(VALID_TRANSITIONS.adjustment_created).toEqual(['paid']);
  });
});
