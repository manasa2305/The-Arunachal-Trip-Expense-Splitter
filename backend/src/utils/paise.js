/**
 * All monetary values are stored and computed as integers in paise (1 rupee = 100 paise).
 * This avoids JavaScript floating-point errors in financial calculations.
 */

export function rupeesToPaise(rupees) {
  return Math.round(Number(rupees) * 100);
}

export function paiseToRupees(paise) {
  return Number(paise) / 100;
}

export function formatRupees(paise) {
  const rupees = paiseToRupees(paise);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(rupees);
}

export function splitEqually(totalPaise, participantCount) {
  if (participantCount <= 0) throw new Error('Participant count must be positive');

  const baseShare = Math.floor(totalPaise / participantCount);
  const remainder = totalPaise - baseShare * participantCount;

  const shares = Array(participantCount).fill(baseShare);
  for (let i = 0; i < remainder; i++) {
    shares[i] += 1;
  }

  return shares;
}

export function calculateTax(basePaise, taxRatePercent) {
  return Math.round(basePaise * taxRatePercent / 100);
}
