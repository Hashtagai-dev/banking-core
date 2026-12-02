/**
 * Money in minor units. bigint avoids floating point and the 2^53 limit.
 * Example: 1 500,00 AOA → { amount: 150000n, currency: 'AOA' }
 */
export interface Money {
  readonly amount: bigint;
  readonly currency: string; // ISO 4217
}

const MINOR_UNITS: Record<string, number> = { AOA: 2, EUR: 2, USD: 2, JPY: 0, KWD: 3 };

export function minorUnits(currency: string): number {
  const digits = MINOR_UNITS[currency];
  if (digits === undefined) throw new Error(`Unsupported currency ${currency}`);
  return digits;
}

export function money(amount: bigint, currency: string): Money {
  minorUnits(currency);
  return { amount, currency };
}

export function add(a: Money, b: Money): Money {
  sameCurrency(a, b);
  return { amount: a.amount + b.amount, currency: a.currency };
}

export function subtract(a: Money, b: Money): Money {
  sameCurrency(a, b);
  return { amount: a.amount - b.amount, currency: a.currency };
}

/**
 * Percentage in basis points (1% = 100 bp), rounded half-to-even, the one rounding rule.
 */
export function percentage(base: Money, basisPoints: bigint): Money {
  const numerator = base.amount * basisPoints;
  const denominator = 10_000n;
  let quotient = numerator / denominator;
  const remainder = numerator % denominator;
  const twice = 2n * (remainder < 0n ? -remainder : remainder);
  if (twice > denominator || (twice === denominator && quotient % 2n !== 0n)) {
    quotient += numerator < 0n ? -1n : 1n;
  }
  return { amount: quotient, currency: base.currency };
}

/** For APIs: amounts travel as strings so JSON clients do not lose precision. */
export function toJson(value: Money): { amount: string; currency: string } {
  return { amount: value.amount.toString(), currency: value.currency };
}

export function fromJson(value: { amount: string; currency: string }): Money {
  if (!/^-?\d{1,18}$/.test(value.amount)) throw new Error('amount must be an integer string');
  return money(BigInt(value.amount), value.currency);
}

function sameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) throw new Error(`Currency mismatch: ${a.currency} / ${b.currency}`);
}
