/**
 * Money and rounding utilities.
 *
 * Specification v1.25, section 6.2 "Rounding":
 *   - money is held in integer cents, rounded half-up at the line level;
 *   - demand, deliveries and purchases are rounded once;
 *   - percentages are NOT rounded (the UI shows them to 1 decimal place);
 *   - division by zero returns 0, and a margin at zero revenue is "n/a".
 *
 * This file is pure: no state, no I/O, no randomness.
 */

/** An amount of money in integer cents (1 CU = 100 cents). */
export type Cents = number;

/**
 * MONETARY ROUNDING POLICY (explicit; approved by the user on 2026-10-24).
 * This policy must not be changed without the user's approval.
 *
 *   1. Money is held as integer cents.
 *   2. A line item is rounded ONCE, half-up, to whole cents.
 *   3. "Half-up" means a tie goes toward +infinity: 0.5 -> 1, 2.5 -> 3, and for
 *      negative ties -2.5 -> -2. (v1.25 does not state the negative-tie rule;
 *      this is the documented choice. As far as I can tell no v1.25 calculation
 *      rounds a negative tie, because rounding is applied to non-negative line
 *      items before they are subtracted.)
 *   4. Floating-point guard: before rounding, the value is reduced to 15
 *      significant digits. Binary floating point cannot store values such as
 *      1.005 exactly (1.005 * 100 is 100.49999999999999), and without the guard
 *      toCents(1.005) would be 100 instead of the intended 101. The guard leaves
 *      every value with 15 or fewer significant digits unchanged.
 *   5. KNOWN CONSEQUENCE of the guard: a value that differs from an exact tie by
 *      less than about 1e-15 (relative) is treated AS the tie, so the largest
 *      double below 0.5 (0.49999999999999994) rounds to 1, not 0. No calculation
 *      in v1.25 can produce such a value on purpose.
 *   6. Percentages are never rounded here (v1.25 section 6.2); the UI rounds
 *      them for display only.
 */
const SIGNIFICANT_DIGITS = 15;

/**
 * Round half-up under the policy above (ties toward +infinity, with the
 * 15-significant-digit floating-point guard).
 */
export function roundHalfUp(x: number): number {
  if (!Number.isFinite(x)) {
    throw new RangeError(`roundHalfUp needs a finite number, got ${x}`);
  }
  const clean = Number(x.toPrecision(SIGNIFICANT_DIGITS));
  return Math.floor(clean + 0.5);
}

/** True if x is a whole number of cents. */
export function isCents(x: number): x is Cents {
  return Number.isInteger(x);
}

/** Throws if x is not a whole number of cents. */
export function assertCents(x: number, label = "amount"): asserts x is Cents {
  if (!isCents(x)) {
    throw new RangeError(`${label} must be a whole number of cents, got ${x}`);
  }
}

/** Convert currency units (CU) to integer cents, rounding half-up. */
export function toCents(cu: number): Cents {
  return roundHalfUp(cu * 100);
}

/** Convert integer cents to currency units (for display and tests). */
export function fromCents(cents: Cents): number {
  assertCents(cents, "cents");
  return cents / 100;
}

/**
 * Line-level rounding: multiply an amount in cents by any factor (a rate, a
 * quantity, a unit price in cents) and round the result once, half-up, to cents.
 * Example: a 10% fee on 222,300 cents is centsTimesRate(222300, 0.1) = 22,230.
 */
export function centsTimesRate(cents: Cents, factor: number): Cents {
  assertCents(cents, "cents");
  return roundHalfUp(cents * factor);
}

/** Division that returns 0 when the divisor is 0 (v1.25 section 6.2). */
export function safeDivide(numerator: number, denominator: number): number {
  return denominator === 0 ? 0 : numerator / denominator;
}

/**
 * Margin as a percentage, NOT rounded: profit / revenue * 100.
 * Returns "n/a" when revenue is 0 (v1.25: 'margin "n/a"').
 */
export function marginPercent(profit: Cents, revenue: Cents): number | "n/a" {
  assertCents(profit, "profit");
  assertCents(revenue, "revenue");
  return revenue === 0 ? "n/a" : (profit / revenue) * 100;
}
