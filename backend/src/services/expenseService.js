import { query, getClient } from '../config/database.js';
import { rupeesToPaise, splitEqually, calculateTax } from '../utils/paise.js';

export async function getExpensesByTrip(tripId) {
  const result = await query(
    `SELECT e.*, p.name AS payer_name
     FROM expenses e
     JOIN participants p ON e.payer_id = p.id
     WHERE e.trip_id = $1
     ORDER BY e.expense_date DESC, e.created_at DESC`,
    [tripId]
  );

  const expenses = result.rows;

  for (const expense of expenses) {
    const shares = await query(
      `SELECT es.*, p.name AS participant_name
       FROM expense_shares es
       JOIN participants p ON es.participant_id = p.id
       WHERE es.expense_id = $1
       ORDER BY p.name`,
      [expense.id]
    );
    expense.shares = shares.rows;

    if (expense.split_type === 'itemized') {
      const items = await query(
        `SELECT ei.* FROM expense_items ei
         WHERE ei.expense_id = $1
         ORDER BY ei.id`,
        [expense.id]
      );

      for (const item of items.rows) {
        const itemParticipants = await query(
          `SELECT ip.*, p.name AS participant_name
           FROM item_participants ip
           JOIN participants p ON ip.participant_id = p.id
           WHERE ip.item_id = $1
           ORDER BY p.name`,
          [item.id]
        );
        item.participants = itemParticipants.rows;
      }
      expense.items = items.rows;
    }
  }

  return expenses;
}

export async function getExpenseById(expenseId) {
  const result = await query(
    `SELECT e.*, p.name AS payer_name
     FROM expenses e
     JOIN participants p ON e.payer_id = p.id
     WHERE e.id = $1`,
    [expenseId]
  );

  if (result.rows.length === 0) return null;

  const expense = result.rows[0];

  const shares = await query(
    `SELECT es.*, p.name AS participant_name
     FROM expense_shares es
     JOIN participants p ON es.participant_id = p.id
     WHERE es.expense_id = $1
     ORDER BY p.name`,
    [expenseId]
  );
  expense.shares = shares.rows;

  if (expense.split_type === 'itemized') {
    const items = await query(
      `SELECT ei.* FROM expense_items ei WHERE ei.expense_id = $1 ORDER BY ei.id`,
      [expenseId]
    );
    for (const item of items.rows) {
      const itemParticipants = await query(
        `SELECT ip.*, p.name AS participant_name
         FROM item_participants ip
         JOIN participants p ON ip.participant_id = p.id
         WHERE ip.item_id = $1 ORDER BY p.name`,
        [item.id]
      );
      item.participants = itemParticipants.rows;
    }
    expense.items = items.rows;
  }

  return expense;
}

export async function addExpense(tripId, data) {
  const { description, payer_id, total_amount, split_type, expense_date, participant_ids, items,
          coupon_code, cashback_amount } = data;

  if (!description || !description.trim()) {
    const err = new Error('Expense description is required');
    err.statusCode = 400;
    throw err;
  }

  if (!payer_id) {
    const err = new Error('Payer is required');
    err.statusCode = 400;
    throw err;
  }

  if (!total_amount || total_amount <= 0) {
    const err = new Error('Total amount must be a positive number');
    err.statusCode = 400;
    throw err;
  }

  if (!['equal', 'subset', 'itemized'].includes(split_type)) {
    const err = new Error('Split type must be equal, subset, or itemized');
    err.statusCode = 400;
    throw err;
  }

  const payerCheck = await query(
    'SELECT id FROM participants WHERE id = $1 AND trip_id = $2',
    [payer_id, tripId]
  );
  if (payerCheck.rows.length === 0) {
    const err = new Error('Payer must be a participant in this trip');
    err.statusCode = 400;
    throw err;
  }

  const totalPaise = rupeesToPaise(total_amount);
  const cashbackPaise = cashback_amount ? rupeesToPaise(cashback_amount) : 0;

  if (cashbackPaise < 0) {
    const err = new Error('Cashback amount cannot be negative');
    err.statusCode = 400;
    throw err;
  }
  if (cashbackPaise >= totalPaise) {
    const err = new Error('Cashback cannot be equal to or greater than the total amount');
    err.statusCode = 400;
    throw err;
  }

  const effectivePaise = totalPaise - cashbackPaise;
  const client = await getClient();

  try {
    await client.query('BEGIN');

    const expenseResult = await client.query(
      `INSERT INTO expenses (trip_id, description, payer_id, total_amount_paise, split_type, coupon_code, cashback_paise, expense_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [tripId, description.trim(), payer_id, totalPaise, split_type,
       (coupon_code || '').trim(), cashbackPaise, expense_date || new Date()]
    );
    const expense = expenseResult.rows[0];

    if (split_type === 'equal' || split_type === 'subset') {
      await processSimpleSplit(client, expense, tripId, participant_ids, effectivePaise, split_type);
    } else if (split_type === 'itemized') {
      await processItemizedSplit(client, expense, tripId, items, effectivePaise, cashbackPaise, totalPaise);
    }

    await client.query('COMMIT');
    return await getExpenseById(expense.id);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function processSimpleSplit(client, expense, tripId, participantIds, totalPaise, splitType) {
  let ids = participantIds;

  if (splitType === 'equal') {
    const allParticipants = await client.query(
      'SELECT id FROM participants WHERE trip_id = $1 ORDER BY id',
      [tripId]
    );
    ids = allParticipants.rows.map(p => p.id);
  }

  if (!ids || ids.length === 0) {
    throw Object.assign(new Error('At least one participant must be selected for the expense'), { statusCode: 400 });
  }

  for (const pid of ids) {
    const check = await client.query(
      'SELECT id FROM participants WHERE id = $1 AND trip_id = $2',
      [pid, tripId]
    );
    if (check.rows.length === 0) {
      throw Object.assign(new Error(`Participant ${pid} does not belong to this trip`), { statusCode: 400 });
    }
  }

  const uniqueIds = [...new Set(ids)];
  const shares = splitEqually(totalPaise, uniqueIds.length);

  const allParticipants = await client.query(
    'SELECT id FROM participants WHERE trip_id = $1 ORDER BY id',
    [tripId]
  );

  for (const participant of allParticipants.rows) {
    const idx = uniqueIds.indexOf(participant.id);
    const sharePaise = idx >= 0 ? shares[idx] : 0;

    await client.query(
      `INSERT INTO expense_shares (expense_id, participant_id, share_amount_paise)
       VALUES ($1, $2, $3)`,
      [expense.id, participant.id, sharePaise]
    );
  }
}

async function processItemizedSplit(client, expense, tripId, items, effectivePaise, cashbackPaise = 0, originalTotalPaise = 0) {
  if (!items || items.length === 0) {
    throw Object.assign(new Error('Itemized expenses require at least one item'), { statusCode: 400 });
  }

  const participantSharesMap = {};
  const allParticipants = await client.query(
    'SELECT id FROM participants WHERE trip_id = $1',
    [tripId]
  );
  for (const p of allParticipants.rows) {
    participantSharesMap[p.id] = 0;
  }

  let computedTotal = 0;

  for (const item of items) {
    if (!item.item_name || !item.item_name.trim()) {
      throw Object.assign(new Error('Item name is required'), { statusCode: 400 });
    }
    if (!item.base_amount || item.base_amount <= 0) {
      throw Object.assign(new Error(`Invalid base amount for item "${item.item_name}"`), { statusCode: 400 });
    }
    if (item.tax_rate === undefined || item.tax_rate < 0 || item.tax_rate > 100) {
      throw Object.assign(new Error(`Invalid tax rate for item "${item.item_name}"`), { statusCode: 400 });
    }
    if (!item.participant_ids || item.participant_ids.length === 0) {
      throw Object.assign(new Error(`Item "${item.item_name}" must have at least one participant`), { statusCode: 400 });
    }

    const basePaise = rupeesToPaise(item.base_amount);
    const taxPaise = calculateTax(basePaise, item.tax_rate);
    const finalPaise = basePaise + taxPaise;

    computedTotal += finalPaise;

    const itemResult = await client.query(
      `INSERT INTO expense_items (expense_id, item_name, base_amount_paise, tax_rate, tax_amount_paise, final_amount_paise)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [expense.id, item.item_name.trim(), basePaise, item.tax_rate, taxPaise, finalPaise]
    );
    const savedItem = itemResult.rows[0];

    const uniqueItemPids = [...new Set(item.participant_ids)];

    for (const pid of uniqueItemPids) {
      const check = await client.query(
        'SELECT id FROM participants WHERE id = $1 AND trip_id = $2',
        [pid, tripId]
      );
      if (check.rows.length === 0) {
        throw Object.assign(new Error(`Participant ${pid} does not belong to this trip`), { statusCode: 400 });
      }
    }

    const itemShares = splitEqually(finalPaise, uniqueItemPids.length);

    for (let i = 0; i < uniqueItemPids.length; i++) {
      await client.query(
        `INSERT INTO item_participants (item_id, participant_id, share_amount_paise)
         VALUES ($1, $2, $3)`,
        [savedItem.id, uniqueItemPids[i], itemShares[i]]
      );
      participantSharesMap[uniqueItemPids[i]] += itemShares[i];
    }
  }

  if (computedTotal !== (originalTotalPaise || effectivePaise + cashbackPaise)) {
    await client.query(
      'UPDATE expenses SET total_amount_paise = $1 WHERE id = $2',
      [computedTotal, expense.id]
    );
  }

  if (cashbackPaise > 0 && computedTotal > 0) {
    const discountRatio = (computedTotal - cashbackPaise) / computedTotal;
    let totalAdjusted = 0;
    const pids = Object.keys(participantSharesMap);
    for (let i = 0; i < pids.length; i++) {
      if (i < pids.length - 1) {
        participantSharesMap[pids[i]] = Math.round(participantSharesMap[pids[i]] * discountRatio);
      } else {
        participantSharesMap[pids[i]] = (computedTotal - cashbackPaise) - totalAdjusted;
      }
      totalAdjusted += participantSharesMap[pids[i]];
    }
  }

  for (const [pid, sharePaise] of Object.entries(participantSharesMap)) {
    await client.query(
      `INSERT INTO expense_shares (expense_id, participant_id, share_amount_paise)
       VALUES ($1, $2, $3)`,
      [expense.id, parseInt(pid), sharePaise]
    );
  }
}

export async function updateExpense(tripId, expenseId, data) {
  const existing = await getExpenseById(expenseId);
  if (!existing) {
    throw Object.assign(new Error('Expense not found'), { statusCode: 404 });
  }
  if (existing.trip_id !== parseInt(tripId)) {
    throw Object.assign(new Error('Expense does not belong to this trip'), { statusCode: 400 });
  }

  const client = await getClient();
  try {
    await client.query('BEGIN');

    await client.query('DELETE FROM expense_shares WHERE expense_id = $1', [expenseId]);
    await client.query('DELETE FROM item_participants WHERE item_id IN (SELECT id FROM expense_items WHERE expense_id = $1)', [expenseId]);
    await client.query('DELETE FROM expense_items WHERE expense_id = $1', [expenseId]);

    const { description, payer_id, total_amount, split_type, expense_date, participant_ids, items,
            coupon_code, cashback_amount } = data;
    const totalPaise = rupeesToPaise(total_amount);
    const cashbackPaise = cashback_amount ? rupeesToPaise(cashback_amount) : 0;

    if (cashbackPaise < 0) {
      throw Object.assign(new Error('Cashback amount cannot be negative'), { statusCode: 400 });
    }
    if (cashbackPaise >= totalPaise) {
      throw Object.assign(new Error('Cashback cannot be equal to or greater than the total amount'), { statusCode: 400 });
    }

    const effectivePaise = totalPaise - cashbackPaise;

    await client.query(
      `UPDATE expenses SET description = $1, payer_id = $2, total_amount_paise = $3,
       split_type = $4, coupon_code = $5, cashback_paise = $6, expense_date = $7 WHERE id = $8`,
      [description.trim(), payer_id, totalPaise, split_type,
       (coupon_code || '').trim(), cashbackPaise, expense_date || existing.expense_date, expenseId]
    );

    const expense = { id: expenseId, trip_id: parseInt(tripId) };

    if (split_type === 'equal' || split_type === 'subset') {
      await processSimpleSplit(client, expense, tripId, participant_ids, effectivePaise, split_type);
    } else if (split_type === 'itemized') {
      await processItemizedSplit(client, expense, tripId, items, effectivePaise, cashbackPaise, totalPaise);
    }

    await client.query('COMMIT');
    return await getExpenseById(expenseId);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function deleteExpense(expenseId) {
  const expense = await getExpenseById(expenseId);
  if (!expense) {
    throw Object.assign(new Error('Expense not found'), { statusCode: 404 });
  }

  await query('DELETE FROM expenses WHERE id = $1', [expenseId]);
  return expense;
}
