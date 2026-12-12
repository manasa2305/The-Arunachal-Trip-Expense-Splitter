import { describe, it, expect } from 'vitest';
import {
  rupeesToPaise,
  paiseToRupees,
  formatRupees,
  splitEqually,
  calculateTax,
} from '../src/utils/paise.js';

describe('rupeesToPaise', () => {
  it('converts whole rupees to paise', () => {
    expect(rupeesToPaise(400)).toBe(40000);
  });

  it('converts decimal rupees to paise', () => {
    expect(rupeesToPaise(10.50)).toBe(1050);
  });

  it('rounds to nearest paise for floating-point edge cases', () => {
    expect(rupeesToPaise(0.1 + 0.2)).toBe(30);
  });

  it('handles string input', () => {
    expect(rupeesToPaise('900')).toBe(90000);
  });

  it('handles zero', () => {
    expect(rupeesToPaise(0)).toBe(0);
  });
});

describe('paiseToRupees', () => {
  it('converts paise to rupees', () => {
    expect(paiseToRupees(40000)).toBe(400);
  });

  it('converts paise with decimal result', () => {
    expect(paiseToRupees(1050)).toBe(10.5);
  });

  it('handles zero', () => {
    expect(paiseToRupees(0)).toBe(0);
  });
});

describe('formatRupees', () => {
  it('formats paise as INR currency string', () => {
    const result = formatRupees(241000);
    expect(result).toContain('2,410.00');
  });

  it('formats zero paise', () => {
    const result = formatRupees(0);
    expect(result).toContain('0.00');
  });
});

describe('splitEqually', () => {
  it('splits evenly with no remainder', () => {
    const shares = splitEqually(40000, 4);
    expect(shares).toEqual([10000, 10000, 10000, 10000]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(40000);
  });

  it('distributes remainder one paise at a time', () => {
    const shares = splitEqually(10001, 4);
    expect(shares).toEqual([2501, 2500, 2500, 2500]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(10001);
  });

  it('handles 1 participant', () => {
    expect(splitEqually(5000, 1)).toEqual([5000]);
  });

  it('handles amount smaller than participant count', () => {
    const shares = splitEqually(3, 5);
    expect(shares).toEqual([1, 1, 1, 0, 0]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(3);
  });

  it('throws for zero participants', () => {
    expect(() => splitEqually(1000, 0)).toThrow('Participant count must be positive');
  });

  it('throws for negative participants', () => {
    expect(() => splitEqually(1000, -1)).toThrow('Participant count must be positive');
  });

  it('PDF example: 400 rupees among 4', () => {
    const shares = splitEqually(40000, 4);
    expect(shares).toEqual([10000, 10000, 10000, 10000]);
  });

  it('PDF example: 900 rupees among 3', () => {
    const shares = splitEqually(90000, 3);
    expect(shares).toEqual([30000, 30000, 30000]);
  });
});

describe('calculateTax', () => {
  it('calculates GST correctly', () => {
    expect(calculateTax(60000, 5)).toBe(3000);
  });

  it('handles 0% tax', () => {
    expect(calculateTax(10000, 0)).toBe(0);
  });

  it('rounds to nearest paise', () => {
    expect(calculateTax(333, 5)).toBe(17);
  });

  it('handles 100% tax', () => {
    expect(calculateTax(5000, 100)).toBe(5000);
  });
});
