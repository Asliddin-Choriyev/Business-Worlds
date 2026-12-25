/**
 * Decision structures, validation, and pro-forma preview.
 *
 * Decisions represent the levers available to the General Manager of GreenBasket Market
 * during the planning phase of each period.
 */

import { ValidationError } from "../../core/guards";
import { fromCents, isCents, toCents, type Cents } from "../../core/money";
import type { WorldRecord } from "../../core/world/world";

export interface DecisionPlan {
  /** Selling price per order in integer cents. Default is 2,500 cents (25.00 CU). */
  price: Cents;
  /** Number of delivery drivers employed. Default is 4. */
  drivers: number;
  /** Number of store staff employed. Default is 10. */
  storeStaff: number;
  /** Marketing budget for the period in integer cents. Default is 384,000 cents (3,840 CU). */
  marketing: Cents;
  /** Number of stock units ordered from suppliers for delivery. Default is 4,480 units. */
  stockOrderUnits: number;
  /** Amount to release from the restricted Investment Fund to operating cash (in integer cents). Default 0. */
  fundRelease: Cents;
  /** Optional requested evidence packs (free EP1-EP6 or paid packs). */
  requestedPacks: string[];
}

export interface PlanRationale {
  /** Strategic diagnosis and justification written by the student. */
  text: string;
  /** IDs of evidence packs cited in support of this decision (e.g. "EP1", "EP2"). */
  evidenceCited: string[];
}

export interface CommittedPlan {
  period: number;
  decisions: DecisionPlan;
  rationale: PlanRationale;
  timestamp: string;
}

export const MIN_PRICE_CENTS: Cents = 1500; // 15.00 CU
export const MAX_PRICE_CENTS: Cents = 4000; // 40.00 CU
export const MIN_STAFF = 1;
export const MAX_STAFF = 50;
export const MIN_DRIVERS = 1;
export const MAX_DRIVERS = 25;
export const MAX_MARKETING_CENTS: Cents = 2000000; // 20,000 CU

/**
 * Creates default decisions matching current world state.
 */
export function createDefaultDecisions(world: WorldRecord): DecisionPlan {
  const lastResult = world.history[world.history.length - 1];
  const lastPrice = lastResult ? Math.round(lastResult.revenue / (lastResult.orders || 1)) : 2500;

  return {
    price: isCents(lastPrice) ? lastPrice : 2500,
    drivers: world.workforce.drivers,
    storeStaff: world.workforce.storeStaff,
    marketing: 384000, // 3,840 CU
    stockOrderUnits: world.demand.lastDemand,
    fundRelease: 0,
    requestedPacks: [],
  };
}

/**
 * Validates a decision plan against business rules and liquidity constraints.
 */
export function validateDecisionPlan(plan: DecisionPlan, world: WorldRecord): void {
  if (!Number.isInteger(plan.price) || plan.price < MIN_PRICE_CENTS || plan.price > MAX_PRICE_CENTS) {
    throw new ValidationError(
      "plan.price",
      `Price must be between ${fromCents(MIN_PRICE_CENTS)} and ${fromCents(MAX_PRICE_CENTS)} CU, got ${fromCents(plan.price)}`,
    );
  }

  if (!Number.isInteger(plan.drivers) || plan.drivers < MIN_DRIVERS || plan.drivers > MAX_DRIVERS) {
    throw new ValidationError(
      "plan.drivers",
      `Drivers must be between ${MIN_DRIVERS} and ${MAX_DRIVERS}, got ${plan.drivers}`,
    );
  }

  if (!Number.isInteger(plan.storeStaff) || plan.storeStaff < MIN_STAFF || plan.storeStaff > MAX_STAFF) {
    throw new ValidationError(
      "plan.storeStaff",
      `Store staff must be between ${MIN_STAFF} and ${MAX_STAFF}, got ${plan.storeStaff}`,
    );
  }

  if (!Number.isInteger(plan.marketing) || plan.marketing < 0 || plan.marketing > MAX_MARKETING_CENTS) {
    throw new ValidationError(
      "plan.marketing",
      `Marketing spend must be between 0 and ${fromCents(MAX_MARKETING_CENTS)} CU, got ${fromCents(plan.marketing)}`,
    );
  }

  if (!Number.isInteger(plan.stockOrderUnits) || plan.stockOrderUnits < 0) {
    throw new ValidationError(
      "plan.stockOrderUnits",
      `Stock order units must be a non-negative integer, got ${plan.stockOrderUnits}`,
    );
  }

  if (!Number.isInteger(plan.fundRelease) || plan.fundRelease < 0) {
    throw new ValidationError(
      "plan.fundRelease",
      `Investment fund release must be non-negative, got ${fromCents(plan.fundRelease)}`,
    );
  }

  if (plan.fundRelease > world.company.fund) {
    throw new ValidationError(
      "plan.fundRelease",
      `Fund release (${fromCents(plan.fundRelease)} CU) cannot exceed available fund balance (${fromCents(world.company.fund)} CU)`,
    );
  }
}
