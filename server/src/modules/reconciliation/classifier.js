export function classifyMismatch(result, settings) {
  let subType = result.sub_type;
  let suggestion = result.resolution_suggestion;
  let mismatchType = result.mismatch_type;

  if (mismatchType === 'price_mismatch') {
    const diffPct = Math.abs((result.amount_difference / result.marico_amount) * 100);
    if (diffPct <= settings.classification_small_pct) {
      subType = 'small_price_diff';
      suggestion = 'auto_approve';
    } else if (diffPct <= settings.classification_medium_pct) {
      subType = 'medium_price_diff';
      suggestion = 'review_pricing_agreement';
    } else {
      subType = 'large_price_diff';
      suggestion = 'escalate_to_sales';
    }
  }

  if (result.customer_reference?.includes('CLM')) {
    mismatchType = 'claim_dispute';
    subType = 'customer_claim';
    suggestion = 'verify_claim_documentation';
  }

  const direction = result.amount_difference > 0 ? 'marico_higher' : 'customer_higher';

  return { mismatch_type: mismatchType, sub_type: subType, resolution_suggestion: suggestion, direction };
}
