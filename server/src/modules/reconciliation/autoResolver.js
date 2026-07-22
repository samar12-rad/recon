// Decides what should happen to an open, partially-matched mismatch. Pure function —
// callers perform the actual DB writes so this stays easy to unit test.
export function decideResolution(mismatch, settings, now = new Date()) {
  if (mismatch.mismatch_type === 'price_mismatch' && Math.abs(mismatch.amount_difference) < settings.small_diff_auto_resolve_threshold) {
    return {
      resolution_status: 'resolved',
      resolution_notes: `Auto-resolved: Small price difference of ₹${Math.abs(mismatch.amount_difference)}`,
      resolved_at: now,
      claim: null,
    };
  }

  if (mismatch.amount_difference > 0 && mismatch.mismatch_type === 'price_mismatch') {
    return {
      resolution_status: 'in_progress',
      claim: { claim_type: 'price_protection', description: `Customer paid ₹${Math.abs(mismatch.amount_difference)} less than invoice` },
    };
  }

  if (mismatch.amount_difference < 0 && mismatch.mismatch_type === 'price_mismatch') {
    return {
      resolution_status: 'in_progress',
      claim: { claim_type: 'overpayment', description: `Customer overpaid by ₹${Math.abs(mismatch.amount_difference)}` },
    };
  }

  if (mismatch.mismatch_type === 'missing_in_customer_book') {
    return {
      resolution_status: 'escalated',
      resolution_notes: 'Invoice not found in customer records - requires follow-up',
      claim: null,
    };
  }

  return { resolution_status: 'escalated', claim: null };
}
