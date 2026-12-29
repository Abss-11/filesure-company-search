const LAKH = 100_000;
const CRORE = 100 * LAKH;

const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

/** "Rs 1.42 crore", "Rs 15 lakh", "Rs 45,000". At most two decimals. */
export function formatInr(amount: number): string {
  if (!Number.isFinite(amount) || amount < 0) throw new RangeError(`Invalid amount: ${amount}`);
  // Compare after rounding, so 99,99,999 reads "1 crore" and not "100 lakh".
  if (Math.round((amount / LAKH) * 100) / 100 >= 100) return `Rs ${number.format(amount / CRORE)} crore`;
  if (amount >= LAKH) return `Rs ${number.format(amount / LAKH)} lakh`;
  return `Rs ${number.format(amount)}`;
}
