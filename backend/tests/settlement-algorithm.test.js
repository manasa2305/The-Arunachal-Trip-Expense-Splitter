import { describe, it, expect } from 'vitest';
import { calculateMinimumTransfers } from '../src/services/settlementService.js';

describe('calculateMinimumTransfers', () => {
  it('PDF example: Diya owes 874 to 3 creditors', () => {
    const balances = [
      { participant_id: 1, participant_name: 'Aarav', net_balance_paise: 8800 },
      { participant_id: 2, participant_name: 'Bhavya', net_balance_paise: 28800 },
      { participant_id: 3, participant_name: 'Charan', net_balance_paise: 49800 },
      { participant_id: 4, participant_name: 'Diya', net_balance_paise: -87400 },
    ];

    const transfers = calculateMinimumTransfers(balances);

    expect(transfers).toHaveLength(3);

    const totalTransferred = transfers.reduce((sum, t) => sum + t.amount_paise, 0);
    expect(totalTransferred).toBe(87400);

    expect(transfers.every(t => t.from_id === 4)).toBe(true);
    expect(transfers.every(t => t.from_name === 'Diya')).toBe(true);

    const toCharan = transfers.find(t => t.to_name === 'Charan');
    const toBhavya = transfers.find(t => t.to_name === 'Bhavya');
    const toAarav = transfers.find(t => t.to_name === 'Aarav');

    expect(toCharan.amount_paise).toBe(49800);
    expect(toBhavya.amount_paise).toBe(28800);
    expect(toAarav.amount_paise).toBe(8800);
  });

  it('handles all settled (no transfers needed)', () => {
    const balances = [
      { participant_id: 1, participant_name: 'A', net_balance_paise: 0 },
      { participant_id: 2, participant_name: 'B', net_balance_paise: 0 },
    ];

    const transfers = calculateMinimumTransfers(balances);
    expect(transfers).toHaveLength(0);
  });

  it('handles two-person settlement', () => {
    const balances = [
      { participant_id: 1, participant_name: 'Alice', net_balance_paise: 5000 },
      { participant_id: 2, participant_name: 'Bob', net_balance_paise: -5000 },
    ];

    const transfers = calculateMinimumTransfers(balances);
    expect(transfers).toHaveLength(1);
    expect(transfers[0].from_name).toBe('Bob');
    expect(transfers[0].to_name).toBe('Alice');
    expect(transfers[0].amount_paise).toBe(5000);
  });

  it('handles multiple debtors and creditors', () => {
    const balances = [
      { participant_id: 1, participant_name: 'A', net_balance_paise: 3000 },
      { participant_id: 2, participant_name: 'B', net_balance_paise: 2000 },
      { participant_id: 3, participant_name: 'C', net_balance_paise: -1000 },
      { participant_id: 4, participant_name: 'D', net_balance_paise: -4000 },
    ];

    const transfers = calculateMinimumTransfers(balances);

    const totalIn = transfers.reduce((sum, t) => sum + t.amount_paise, 0);
    expect(totalIn).toBe(5000);

    for (const t of transfers) {
      expect(t.amount_paise).toBeGreaterThan(0);
    }
  });

  it('handles single person (no transfers)', () => {
    const balances = [
      { participant_id: 1, participant_name: 'Solo', net_balance_paise: 0 },
    ];

    expect(calculateMinimumTransfers(balances)).toHaveLength(0);
  });

  it('handles empty balances', () => {
    expect(calculateMinimumTransfers([])).toHaveLength(0);
  });

  it('total debts equal total credits', () => {
    const balances = [
      { participant_id: 1, participant_name: 'A', net_balance_paise: 10000 },
      { participant_id: 2, participant_name: 'B', net_balance_paise: -3000 },
      { participant_id: 3, participant_name: 'C', net_balance_paise: -7000 },
    ];

    const transfers = calculateMinimumTransfers(balances);
    const totalTransferred = transfers.reduce((sum, t) => sum + t.amount_paise, 0);
    expect(totalTransferred).toBe(10000);
  });
});
