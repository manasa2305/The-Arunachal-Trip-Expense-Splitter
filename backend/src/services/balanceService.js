import { query } from '../config/database.js';

export async function getTripBalances(tripId) {
  const participants = await query(
    'SELECT * FROM participants WHERE trip_id = $1 ORDER BY id',
    [tripId]
  );

  const expenses = await query(
    'SELECT * FROM expenses WHERE trip_id = $1',
    [tripId]
  );

  const totalExpensePaise = expenses.rows.reduce((sum, e) => sum + (e.total_amount_paise - (e.cashback_paise || 0)), 0);

  const balances = [];

  for (const participant of participants.rows) {
    const paidResult = await query(
      'SELECT COALESCE(SUM(total_amount_paise - cashback_paise), 0) AS total_paid FROM expenses WHERE payer_id = $1 AND trip_id = $2',
      [participant.id, tripId]
    );
    const totalPaidPaise = parseInt(paidResult.rows[0].total_paid);

    const shareResult = await query(
      `SELECT COALESCE(SUM(es.share_amount_paise), 0) AS total_share
       FROM expense_shares es
       JOIN expenses e ON es.expense_id = e.id
       WHERE es.participant_id = $1 AND e.trip_id = $2`,
      [participant.id, tripId]
    );
    const totalSharePaise = parseInt(shareResult.rows[0].total_share);

    const settledOutResult = await query(
      `SELECT COALESCE(SUM(sp.amount_paise), 0) AS total
       FROM settlement_payments sp
       JOIN settlements s ON sp.settlement_id = s.id
       WHERE s.payer_id = $1 AND s.trip_id = $2`,
      [participant.id, tripId]
    );
    const settledOutPaise = parseInt(settledOutResult.rows[0].total);

    const settledInResult = await query(
      `SELECT COALESCE(SUM(sp.amount_paise), 0) AS total
       FROM settlement_payments sp
       JOIN settlements s ON sp.settlement_id = s.id
       WHERE s.receiver_id = $1 AND s.trip_id = $2`,
      [participant.id, tripId]
    );
    const settledInPaise = parseInt(settledInResult.rows[0].total);

    const netBalancePaise = totalPaidPaise - totalSharePaise + settledOutPaise - settledInPaise;

    balances.push({
      participant_id: participant.id,
      participant_name: participant.name,
      total_paid_paise: totalPaidPaise,
      total_share_paise: totalSharePaise,
      settled_out_paise: settledOutPaise,
      settled_in_paise: settledInPaise,
      net_balance_paise: netBalancePaise,
      status: netBalancePaise > 0 ? 'gets_back' : netBalancePaise < 0 ? 'owes' : 'settled',
    });
  }

  return {
    trip_id: parseInt(tripId),
    total_expense_paise: totalExpensePaise,
    expense_count: expenses.rows.length,
    balances,
  };
}
