import { query, getClient } from '../config/database.js';
import { getTripBalances } from './balanceService.js';

/**
 * Minimum Transfer Settlement Algorithm
 *
 * Strategy: Greedy matching of largest debtor with largest creditor.
 * For typical trip groups (< 20 people), this greedy approach produces
 * optimal or near-optimal results. For the PDF example (1 debtor, 3 creditors),
 * it guarantees the minimum 3 transfers.
 *
 * How it works:
 * 1. Compute net balance for each participant (paid - share)
 * 2. Separate into creditors (positive balance) and debtors (negative balance)
 * 3. Sort both lists by absolute amount (largest first)
 * 4. Match largest debtor with largest creditor
 * 5. Transfer the minimum of what the debtor owes and what the creditor is owed
 * 6. Adjust balances and repeat until all settled
 *
 * Complexity: O(n log n) for sorting + O(n) for settlement = O(n log n)
 *
 * Limitation: The greedy approach does not guarantee a globally minimum number
 * of transfers for every possible input. Finding the true minimum is NP-hard
 * in general. However, for small groups typical in trip splitting (4-15 people),
 * the greedy result is optimal in most practical cases.
 */
export function calculateMinimumTransfers(balances) {
  const creditors = [];
  const debtors = [];

  for (const b of balances) {
    if (b.net_balance_paise > 0) {
      creditors.push({ ...b, remaining: b.net_balance_paise });
    } else if (b.net_balance_paise < 0) {
      debtors.push({ ...b, remaining: Math.abs(b.net_balance_paise) });
    }
  }

  creditors.sort((a, b) => b.remaining - a.remaining);
  debtors.sort((a, b) => b.remaining - a.remaining);

  const transfers = [];
  let ci = 0;
  let di = 0;

  while (ci < creditors.length && di < debtors.length) {
    const creditor = creditors[ci];
    const debtor = debtors[di];
    const amount = Math.min(creditor.remaining, debtor.remaining);

    transfers.push({
      from_id: debtor.participant_id,
      from_name: debtor.participant_name,
      to_id: creditor.participant_id,
      to_name: creditor.participant_name,
      amount_paise: amount,
    });

    creditor.remaining -= amount;
    debtor.remaining -= amount;

    if (creditor.remaining === 0) ci++;
    if (debtor.remaining === 0) di++;
  }

  return transfers;
}

export async function getSettlementSuggestions(tripId) {
  const balanceData = await getTripBalances(tripId);
  const transfers = calculateMinimumTransfers(balanceData.balances);

  const totalSettledPaise = transfers.reduce((sum, t) => sum + t.amount_paise, 0);

  return {
    trip_id: parseInt(tripId),
    transfer_count: transfers.length,
    total_settled_paise: totalSettledPaise,
    transfers,
  };
}

export async function getSettlementsByTrip(tripId) {
  const result = await query(
    `SELECT s.*,
       payer.name AS payer_name,
       receiver.name AS receiver_name
     FROM settlements s
     JOIN participants payer ON s.payer_id = payer.id
     JOIN participants receiver ON s.receiver_id = receiver.id
     WHERE s.trip_id = $1
     ORDER BY s.created_at DESC`,
    [tripId]
  );

  const settlements = result.rows;

  for (const settlement of settlements) {
    const payments = await query(
      'SELECT * FROM settlement_payments WHERE settlement_id = $1 ORDER BY created_at DESC',
      [settlement.id]
    );
    settlement.payments = payments.rows;

    const totalPaid = payments.rows.reduce((sum, p) => sum + p.amount_paise, 0);
    settlement.total_paid_paise = totalPaid;
    settlement.remaining_paise = settlement.amount_paise - totalPaid;
  }

  return settlements;
}

export async function recordSettlement(tripId, data) {
  const { payer_id, receiver_id, amount_paise } = data;

  if (!payer_id || !receiver_id) {
    throw Object.assign(new Error('Payer and receiver are required'), { statusCode: 400 });
  }

  if (payer_id === receiver_id) {
    throw Object.assign(new Error('Payer and receiver must be different'), { statusCode: 400 });
  }

  if (!amount_paise || amount_paise <= 0) {
    throw Object.assign(new Error('Amount must be a positive number'), { statusCode: 400 });
  }

  const payerCheck = await query(
    'SELECT id FROM participants WHERE id = $1 AND trip_id = $2',
    [payer_id, tripId]
  );
  if (payerCheck.rows.length === 0) {
    throw Object.assign(new Error('Payer is not a participant in this trip'), { statusCode: 400 });
  }

  const receiverCheck = await query(
    'SELECT id FROM participants WHERE id = $1 AND trip_id = $2',
    [receiver_id, tripId]
  );
  if (receiverCheck.rows.length === 0) {
    throw Object.assign(new Error('Receiver is not a participant in this trip'), { statusCode: 400 });
  }

  const result = await query(
    `INSERT INTO settlements (trip_id, payer_id, receiver_id, amount_paise)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [tripId, payer_id, receiver_id, amount_paise]
  );

  return result.rows[0];
}

export async function recordPayment(settlementId, data) {
  const { amount_paise, note } = data;

  if (!amount_paise || amount_paise <= 0) {
    throw Object.assign(new Error('Payment amount must be a positive number'), { statusCode: 400 });
  }

  const settlement = await query('SELECT * FROM settlements WHERE id = $1', [settlementId]);
  if (settlement.rows.length === 0) {
    throw Object.assign(new Error('Settlement not found'), { statusCode: 404 });
  }

  const existing = settlement.rows[0];

  const paidSoFar = await query(
    'SELECT COALESCE(SUM(amount_paise), 0) AS total FROM settlement_payments WHERE settlement_id = $1',
    [settlementId]
  );
  const totalPaidSoFar = parseInt(paidSoFar.rows[0].total);
  const remaining = existing.amount_paise - totalPaidSoFar;

  if (amount_paise > remaining) {
    throw Object.assign(
      new Error(`Payment of ₹${amount_paise / 100} exceeds remaining balance of ₹${remaining / 100}`),
      { statusCode: 400 }
    );
  }

  const client = await getClient();
  try {
    await client.query('BEGIN');

    const paymentResult = await client.query(
      `INSERT INTO settlement_payments (settlement_id, amount_paise, note)
       VALUES ($1, $2, $3) RETURNING *`,
      [settlementId, amount_paise, note || '']
    );

    const newTotalPaid = totalPaidSoFar + amount_paise;
    const newStatus = newTotalPaid >= existing.amount_paise ? 'paid' : 'partial';

    await client.query(
      `UPDATE settlements SET status = $1, paid_at = $2 WHERE id = $3`,
      [newStatus, newStatus === 'paid' ? new Date() : null, settlementId]
    );

    await client.query('COMMIT');

    return {
      payment: paymentResult.rows[0],
      settlement_status: newStatus,
      total_paid_paise: newTotalPaid,
      remaining_paise: existing.amount_paise - newTotalPaid,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
