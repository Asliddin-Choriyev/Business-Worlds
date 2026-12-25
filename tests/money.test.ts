import { describe, expect, it } from "vitest";
import {
  assertCents,
  centsTimesRate,
  fromCents,
  isCents,
  marginPercent,
  roundHalfUp,
  safeDivide,
  toCents,
} from "../src/core/money";

/**
 * T01 (specification v1.25, section 13.1): "Rounding and money".
 * Expected: roundHalfUp(0.5) = 1; cents arithmetic; division by zero -> 0;
 * margin "n/a" at zero revenue.
 *
 * Tests marked IMPLEMENTATION CHOICE check behaviour the specification does not
 * state; they document choices the user approved on 2026-10-24 (see the
 * MONETARY ROUNDING POLICY in src/core/money.ts). Changing them needs approval.
 * Tests marked ARITHMETIC FIXTURE reuse numbers from the specification only to
 * check cents arithmetic; the engine behaviour they come from is tested in later
 * increments.
 */

describe("T01 roundHalfUp", () => {
  it("rounds 0.5 up to 1 (the specified expectation)", () => {
    expect(roundHalfUp(0.5)).toBe(1);
  });

  it("rounds ties up and non-ties to the nearest whole number", () => {
    expect(roundHalfUp(0)).toBe(0);
    expect(roundHalfUp(0.4)).toBe(0);
    expect(roundHalfUp(1.5)).toBe(2);
    expect(roundHalfUp(2.5)).toBe(3); // half-up, not banker's rounding (which gives 2)
    expect(roundHalfUp(2.4999)).toBe(2);
    expect(roundHalfUp(2.5001)).toBe(3);
  });

  it("IMPLEMENTATION CHOICE: removes binary floating-point noise before rounding", () => {
    // 1.005 * 100 is 100.49999999999999 in binary floating point.
    expect(1.005 * 100).toBeLessThan(100.5);
    expect(roundHalfUp(1.005 * 100)).toBe(101);
    expect(toCents(1.005)).toBe(101);
  });

  it("IMPLEMENTATION CHOICE: negative ties go toward +infinity", () => {
    expect(roundHalfUp(-0.5)).toBe(0);
    expect(roundHalfUp(-2.5)).toBe(-2);
    expect(roundHalfUp(-2.6)).toBe(-3);
  });

  it("IMPLEMENTATION CHOICE: rejects NaN and infinity instead of returning a wrong number", () => {
    expect(() => roundHalfUp(Number.NaN)).toThrow(RangeError);
    expect(() => roundHalfUp(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe("T01 cents arithmetic", () => {
  it("converts currency units to integer cents and back", () => {
    expect(toCents(25)).toBe(2500);
    expect(toCents(14)).toBe(1400);
    expect(toCents(222.3)).toBe(22230);
    expect(fromCents(22230)).toBe(222.3);
    expect(fromCents(-43470)).toBe(-434.7);
  });

  it("recognises whole cents and rejects fractions", () => {
    expect(isCents(12500)).toBe(true);
    expect(isCents(12.5)).toBe(false);
    expect(() => assertCents(12.5, "delivery")).toThrow(RangeError);
    expect(() => assertCents(Number.NaN)).toThrow(RangeError);
    expect(() => centsTimesRate(12.5, 2)).toThrow(RangeError);
  });

  it("rounds a line item once, half-up, to cents", () => {
    expect(centsTimesRate(1, 0.5)).toBe(1); // 0.5 cent rounds up to 1 cent
    expect(centsTimesRate(3, 0.5)).toBe(2); // 1.5 cents rounds up to 2 cents
    expect(centsTimesRate(1000, 0.1)).toBe(100);
  });

  it("ARITHMETIC FIXTURE (T36 values): a 10% fee rounded to cents", () => {
    const fee = (releaseCu: number) => centsTimesRate(toCents(releaseCu), 0.1);
    expect(fee(2223)).toBe(22230); // 222.30
    expect(fee(2222)).toBe(22220); // 222.20
    // cash -2,000.00 + release - fee
    const cashAfter = (releaseCu: number) => -200000 + toCents(releaseCu) - fee(releaseCu);
    expect(cashAfter(2223)).toBe(70); // 0.70, the T36 expectation
    expect(cashAfter(2222)).toBe(-20); // 1,999.80 net is 0.20 short
    expect(toCents(2222) - fee(2222)).toBe(199980); // 1,999.80
  });

  it("ARITHMETIC FIXTURE (T03, T16 values): carrying cost 2.5% of stock value", () => {
    const unitCost = toCents(14);
    expect(centsTimesRate(1120 * unitCost, 0.025)).toBe(39200); // 392.00
    expect(centsTimesRate(1210 * unitCost, 0.025)).toBe(42350); // 423.50
  });

  it("ARITHMETIC FIXTURE (T29 value): COGS for 4,269 units at 14.406, rounded once to cents", () => {
    // 14.00 x 0.98 x 1.05 = 14.406 per unit = 1,440.6 cents per unit.
    // 4,269 x 1,440.6 = 6,149,921.4 cents, which rounds to 6,149,921 cents = 61,499.21.
    expect(roundHalfUp(4269 * 1440.6)).toBe(6149921);
    expect(fromCents(roundHalfUp(4269 * 1440.6))).toBe(61499.21);
  });
});

describe("T01 division by zero and margin", () => {
  it("division by zero returns 0", () => {
    expect(safeDivide(5, 0)).toBe(0);
    expect(safeDivide(0, 0)).toBe(0);
    expect(safeDivide(-3, 0)).toBe(0);
    expect(safeDivide(10, 4)).toBe(2.5);
  });

  it('margin is "n/a" at zero revenue', () => {
    expect(marginPercent(1000, 0)).toBe("n/a");
    expect(marginPercent(0, 0)).toBe("n/a");
    expect(marginPercent(-500, 0)).toBe("n/a");
  });

  it("margin is profit / revenue x 100 and is NOT rounded", () => {
    expect(marginPercent(50, 200)).toBe(25);
    expect(marginPercent(-100, 1000)).toBe(-10);
    // ARITHMETIC FIXTURE (section 5): profit 11,040 on revenue 112,000 = 9.857...%
    const initial = marginPercent(toCents(11040), toCents(112000));
    expect(initial).toBeCloseTo(9.857142857, 8);
    expect(initial).not.toBe(9.9);
    expect(initial).not.toBe(9.857);
    expect(marginPercent(1, 3)).toBeCloseTo((1 / 3) * 100, 12);
  });
});

describe("T01 decimal edge cases of the monetary rounding policy", () => {
  // Each value below is a decimal TIE (or a value that binary floating point
  // stores just below or above a tie). The policy says: 15-significant-digit
  // guard, then half-up. Expected cents are worked out by hand in decimal.
  it.each([
    // [currency units, expected cents, why]
    [1.005, 101, "1.005 CU = 100.5 cents is a tie; binary gives 100.49999999999999"],
    [1.015, 102, "101.5 cents tie; binary gives 101.49999999999999"],
    [1.255, 126, "125.5 cents tie; binary gives 125.49999999999999"],
    [2.675, 268, "267.5 cents tie"],
    [0.285, 29, "28.5 cents tie"],
    [8.345, 835, "834.5 cents tie"],
    [62720.005, 6272001, "a large amount with a half-cent tie"],
    [4.35, 435, "exact value that binary stores as 434.99999999999994 cents"],
    [0.07, 7, "exact value that binary stores as 7.000000000000001 cents"],
    [0.57, 57, "exact value that binary stores as 56.99999999999999 cents"],
    [0.1 + 0.2, 30, "the classic 0.30000000000000004"],
    [1.0049, 100, "not a tie, just below: rounds down"],
    [1.0051, 101, "not a tie, just above: rounds up"],
    [1.00499999, 100, "not a tie, just below: rounds down"],
  ])("toCents(%s) = %s cents (%s)", (cu, expectedCents) => {
    expect(toCents(cu)).toBe(expectedCents);
  });

  it("1.005 -> 1.01 CU (the decision-2 example, end to end)", () => {
    expect(fromCents(toCents(1.005))).toBe(1.01);
  });

  it.each([
    // [cents, rate, expected cents, why]
    [5, 0.1, 1, "0.5 cent tie rounds up"],
    [15, 0.1, 2, "1.5 cent tie"],
    [25, 0.1, 3, "2.5 cent tie rounds up (not banker's rounding)"],
    [35, 0.1, 4, "3.5 cent tie"],
    [45, 0.1, 5, "4.5 cent tie"],
    [1015, 0.1, 102, "101.5 cent tie"],
    [1010, 0.15, 152, "151.5 cent tie; the rate 0.15 is stored just below 0.15"],
    [20, 0.025, 1, "0.5 cent tie at the 2.5% carrying rate"],
    [60, 0.025, 2, "1.5 cent tie at the 2.5% carrying rate"],
    [1, 0.025, 0, "0.025 cent rounds down"],
  ])("centsTimesRate(%s, %s) = %s cents (%s)", (cents, rate, expected) => {
    expect(centsTimesRate(cents, rate)).toBe(expected);
  });

  it("the guard leaves values with 15 or fewer significant digits unchanged", () => {
    expect(roundHalfUp(123456.4)).toBe(123456);
    expect(roundHalfUp(123456.6)).toBe(123457);
    expect(roundHalfUp(0.4999999)).toBe(0);
    expect(roundHalfUp(0.5000001)).toBe(1);
  });

  it("IMPLEMENTATION CHOICE (documented consequence #5): the largest double below 0.5 is treated as the tie 0.5", () => {
    expect(0.49999999999999994).toBeLessThan(0.5);
    expect(roundHalfUp(0.49999999999999994)).toBe(1);
  });
});
