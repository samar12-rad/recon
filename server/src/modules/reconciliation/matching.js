const DAY_MS = 24 * 60 * 60 * 1000;

export function analyzeMatch(invoice, stmt, settings) {
  const amountDiff = invoice.amount - Math.abs(stmt.amount);
  const mismatches = [];

  if (amountDiff !== 0) {
    mismatches.push({ type: 'price_mismatch', difference: amountDiff });
  }

  if (invoice.quantity && stmt.amount) {
    const estimatedQty = Math.abs(stmt.amount) / (invoice.amount / invoice.quantity);
    if (Math.abs(estimatedQty - invoice.quantity) > 1) {
      mismatches.push({ type: 'quantity_mismatch', difference: invoice.quantity - estimatedQty });
    }
  }

  let matchStatus, severity, autoResolvable;
  if (mismatches.length === 0) {
    matchStatus = 'exact';
    severity = 'low';
    autoResolvable = 1;
  } else {
    matchStatus = 'partial';
    if (Math.abs(amountDiff) > settings.high_severity_threshold) {
      severity = 'high';
      autoResolvable = 0;
    } else if (Math.abs(amountDiff) > settings.medium_severity_threshold) {
      severity = 'medium';
      autoResolvable = 0;
    } else {
      severity = 'low';
      autoResolvable = 1;
    }
  }

  return {
    match_status: matchStatus,
    customer_reference: stmt.reference_number,
    marico_amount: invoice.amount,
    customer_amount: Math.abs(stmt.amount),
    amount_difference: amountDiff,
    quantity_difference: mismatches[0]?.difference && mismatches[0].type === 'quantity_mismatch' ? mismatches[0].difference : 0,
    mismatch_type: mismatches[0]?.type ?? null,
    severity,
    auto_resolvable: autoResolvable,
    resolution_status: 'open',
  };
}

export function unmatchedResult(invoice) {
  return {
    match_status: 'unmatched',
    customer_reference: null,
    marico_amount: invoice.amount,
    customer_amount: 0,
    amount_difference: invoice.amount,
    quantity_difference: 0,
    mismatch_type: 'missing_in_customer_book',
    severity: 'high',
    auto_resolvable: 0,
    resolution_status: 'escalated',
  };
}

export function matchInvoice(invoice, statements, settings) {
  let bestMatch = null;

  for (const stmt of statements) {
    if (stmt.reference_number === invoice.invoice_number) {
      bestMatch = stmt;
      break;
    }
    const dateDiffDays = Math.abs(new Date(stmt.transaction_date) - new Date(invoice.invoice_date)) / DAY_MS;
    if (Math.abs(stmt.amount) === invoice.amount && dateDiffDays <= settings.date_tolerance_days) {
      bestMatch = stmt;
      break;
    }
    if (invoice.invoice_number.includes(stmt.reference_number) || stmt.reference_number.includes(invoice.invoice_number)) {
      bestMatch = stmt;
      break;
    }
  }

  return bestMatch ? analyzeMatch(invoice, bestMatch, settings) : unmatchedResult(invoice);
}
