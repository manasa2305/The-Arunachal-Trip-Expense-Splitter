import { paiseToRupees } from './format';

function escapeField(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTripCsv(trip, expenses, balanceData) {
  const rows = [];

  rows.push(['Trip Summary']);
  rows.push(['Name', escapeField(trip.name)]);
  if (trip.destination) rows.push(['Destination', escapeField(trip.destination)]);
  rows.push([]);

  rows.push(['Expenses']);
  rows.push(['Description', 'Paid By', 'Amount (Rs)', 'Coupon Code', 'Cashback (Rs)', 'Effective (Rs)', 'Split Type', 'Date']);
  for (const exp of expenses) {
    const cashback = exp.cashback_paise || 0;
    rows.push([
      escapeField(exp.description),
      escapeField(exp.payer_name),
      paiseToRupees(exp.total_amount_paise),
      escapeField(exp.coupon_code || ''),
      cashback > 0 ? paiseToRupees(cashback) : '',
      cashback > 0 ? paiseToRupees(exp.total_amount_paise - cashback) : paiseToRupees(exp.total_amount_paise),
      exp.split_type,
      exp.expense_date?.split('T')[0] || '',
    ]);
  }
  rows.push([]);

  if (balanceData?.balances) {
    rows.push(['Balances']);
    rows.push(['Participant', 'Total Paid (Rs)', 'Total Share (Rs)', 'Net Balance (Rs)']);
    for (const b of balanceData.balances) {
      rows.push([
        escapeField(b.name),
        paiseToRupees(b.total_paid_paise),
        paiseToRupees(b.total_share_paise),
        paiseToRupees(b.balance_paise),
      ]);
    }
  }

  const csvContent = rows.map(row => row.join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${trip.name.replace(/[^a-zA-Z0-9]/g, '_')}_expenses.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
