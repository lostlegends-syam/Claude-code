// Suggestion engine: snowball method (smallest remaining debt first)
// so the user knocks out loans quickly and stays motivated.

export const generateSuggestions = (balance, loans) => {
  const suggestions = [];
  const activeLoans = loans.filter((l) => l.loan_type === 'borrowed' && !l.is_settled);
  const totalDebt = activeLoans.reduce((s, l) => s + (l.amount - l.paid_amount), 0);

  if (activeLoans.length === 0) {
    if (balance > 0) {
      suggestions.push({
        type: 'positive',
        icon: '🎉',
        title: 'Debt Free!',
        message: `You have no outstanding loans. Consider saving or investing your ৳${fmt(balance)}.`,
      });
    }
    return suggestions;
  }

  const debtRatio = totalDebt / (balance + totalDebt);

  // Overall health indicator
  if (debtRatio >= 0.75) {
    suggestions.push({
      type: 'danger',
      icon: '🚨',
      title: 'High Debt Load',
      message: `${Math.round(debtRatio * 100)}% of your net worth is debt. Focus on repayments before new expenses.`,
    });
  } else if (debtRatio >= 0.40) {
    suggestions.push({
      type: 'warning',
      icon: '⚠️',
      title: 'Moderate Debt',
      message: `Debt is ${Math.round(debtRatio * 100)}% of net worth. Steady repayments will clear this quickly.`,
    });
  } else {
    suggestions.push({
      type: 'info',
      icon: '✅',
      title: 'Healthy Debt Ratio',
      message: `Only ${Math.round(debtRatio * 100)}% of net worth is debt. Keep chipping away!`,
    });
  }

  // Snowball: sort by remaining amount ascending
  const sorted = [...activeLoans].sort(
    (a, b) => (a.amount - a.paid_amount) - (b.amount - b.paid_amount)
  );

  const primary = sorted[0];
  const remaining = primary.amount - primary.paid_amount;

  if (balance >= remaining) {
    suggestions.push({
      type: 'action',
      icon: '💡',
      title: `Clear "${primary.person_name}" loan now`,
      message: `You can fully settle ৳${fmt(remaining)} owed to ${primary.person_name} right now and still have ৳${fmt(balance - remaining)} left.`,
    });
  } else if (balance > 0) {
    const pct = Math.min(Math.round((balance * 0.6) / remaining * 100), 100);
    suggestions.push({
      type: 'action',
      icon: '💡',
      title: `Pay towards "${primary.person_name}" first`,
      message: `Smallest remaining debt is ৳${fmt(remaining)} (${primary.person_name}). Paying ৳${fmt(Math.round(balance * 0.6))} now covers ${pct}% — keep ৳${fmt(Math.round(balance * 0.4))} as a safety buffer.`,
    });
  }

  // If balance is zero or negative
  if (balance <= 0) {
    suggestions.push({
      type: 'danger',
      icon: '🔴',
      title: 'No funds available',
      message: 'Add income before making loan payments. Track every inflow to see opportunities.',
    });
  }

  // Show full repayment roadmap if multiple loans
  if (sorted.length > 1 && balance > 0) {
    let runningBalance = balance;
    const canClear = [];
    for (const loan of sorted) {
      const rem = loan.amount - loan.paid_amount;
      if (runningBalance >= rem) {
        canClear.push(loan.person_name);
        runningBalance -= rem;
      } else {
        break;
      }
    }
    if (canClear.length > 1) {
      suggestions.push({
        type: 'info',
        icon: '🗺️',
        title: 'Payoff Roadmap',
        message: `With your current balance you can clear ${canClear.length} loans in order: ${canClear.join(' → ')}. That leaves ৳${fmt(runningBalance)} as buffer.`,
      });
    }
  }

  // Lent money reminder
  const lentLoans = loans.filter((l) => l.loan_type === 'lent' && !l.is_settled);
  if (lentLoans.length > 0) {
    const lentTotal = lentLoans.reduce((s, l) => s + (l.amount - l.paid_amount), 0);
    suggestions.push({
      type: 'info',
      icon: '📥',
      title: 'Money to Collect',
      message: `You're owed ৳${fmt(lentTotal)} across ${lentLoans.length} loan(s). Collecting this would help pay off your debts faster.`,
    });
  }

  return suggestions;
};

const fmt = (n) => n.toLocaleString('en-BD');
