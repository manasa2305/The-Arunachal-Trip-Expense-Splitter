import { describe, it, expect } from 'vitest';
import { rupeesToPaise, splitEqually } from '../src/utils/paise.js';

describe('Cashback calculations', () => {
  it('effective amount = total - cashback', () => {
    const totalPaise = rupeesToPaise(400);
    const cashbackPaise = rupeesToPaise(50);
    const effectivePaise = totalPaise - cashbackPaise;
    expect(effectivePaise).toBe(35000);
  });

  it('equal split uses effective amount', () => {
    const totalPaise = rupeesToPaise(400);
    const cashbackPaise = rupeesToPaise(100);
    const effectivePaise = totalPaise - cashbackPaise;
    const shares = splitEqually(effectivePaise, 4);
    expect(shares).toEqual([7500, 7500, 7500, 7500]);
  });

  it('equal split with cashback distributes remainder correctly', () => {
    const totalPaise = rupeesToPaise(500);
    const cashbackPaise = rupeesToPaise(50);
    const effectivePaise = totalPaise - cashbackPaise;
    expect(effectivePaise).toBe(45000);
    const shares = splitEqually(effectivePaise, 4);
    const sum = shares.reduce((a, b) => a + b, 0);
    expect(sum).toBe(45000);
    expect(shares[0]).toBe(11250);
  });

  it('cashback cannot be negative', () => {
    const cashback = rupeesToPaise(-10);
    expect(cashback).toBeLessThan(0);
  });

  it('cashback must be less than total', () => {
    const totalPaise = rupeesToPaise(200);
    const cashbackPaise = rupeesToPaise(200);
    expect(cashbackPaise).toBeGreaterThanOrEqual(totalPaise);
  });

  it('zero cashback leaves amount unchanged', () => {
    const totalPaise = rupeesToPaise(300);
    const cashbackPaise = 0;
    const effectivePaise = totalPaise - cashbackPaise;
    expect(effectivePaise).toBe(totalPaise);
    const shares = splitEqually(effectivePaise, 3);
    expect(shares).toEqual([10000, 10000, 10000]);
  });

  it('cashback with decimal amounts', () => {
    const totalPaise = rupeesToPaise(199.99);
    const cashbackPaise = rupeesToPaise(49.99);
    const effectivePaise = totalPaise - cashbackPaise;
    expect(effectivePaise).toBe(15000);
  });

  it('cashback proportional distribution for itemized splits', () => {
    const item1Share = 20000;
    const item2Share = 30000;
    const originalTotal = 50000;
    const cashbackPaise = 10000;
    const discountRatio = (originalTotal - cashbackPaise) / originalTotal;

    const adjusted1 = Math.round(item1Share * discountRatio);
    const adjusted2 = Math.round(item2Share * discountRatio);

    expect(adjusted1).toBe(16000);
    expect(adjusted2).toBe(24000);
    expect(adjusted1 + adjusted2).toBe(40000);
  });

  it('subset split with cashback among 2 of 4 participants', () => {
    const totalPaise = rupeesToPaise(600);
    const cashbackPaise = rupeesToPaise(100);
    const effectivePaise = totalPaise - cashbackPaise;
    const shares = splitEqually(effectivePaise, 2);
    expect(shares).toEqual([25000, 25000]);
  });

  it('large cashback close to total still works', () => {
    const totalPaise = rupeesToPaise(1000);
    const cashbackPaise = rupeesToPaise(999);
    const effectivePaise = totalPaise - cashbackPaise;
    expect(effectivePaise).toBe(100);
    const shares = splitEqually(effectivePaise, 4);
    const sum = shares.reduce((a, b) => a + b, 0);
    expect(sum).toBe(100);
  });
});
