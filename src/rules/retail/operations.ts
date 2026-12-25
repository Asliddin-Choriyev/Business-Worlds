/**
 * Retail operations, delivery capacity, overflow logistics, and CSAT evolution.
 *
 * Reuses the specification's exact on-time delivery formula (section 6.2).
 */

import { roundHalfUp, safeDivide, type Cents } from "../../core/money";
import type { WorldRecord } from "../../core/world/world";
import type { DecisionPlan } from "./decisions";

export const DELIVERY_SHARE = 0.4; // 40% of orders require home delivery
export const CAPACITY_PER_DRIVER = 400; // Deliveries per driver per period
export const FIXED_FLEET_COST_PER_DRIVER: Cents = 160000; // 1,600 CU per vehicle/driver
export const COST_PER_OVERFLOW_DELIVERY: Cents = 1250; // 12.50 CU spot courier surcharge
export const LABOUR_PER_HEAD_CENTS: Cents = 140000; // 1,400 CU per period

export interface OperationsResult {
  deliveries: number;
  capacity: number;
  overflow: number;
  onTimePercent: number;
  fixedFleetCost: Cents;
  overflowCost: Cents;
  totalDeliveryCost: Cents;
  storeStaffLabour: Cents;
  driversLabour: Cents;
  totalLabourCost: Cents;
  newCsat: number;
}

/**
 * Specification section 6.2 on-time percentage:
 * On-time % = 100 - (overflow / deliveries) * 100.
 */
export function calculateOnTimePercent(deliveries: number, overflow: number): number {
  return deliveries === 0 ? 100 : 100 - (overflow / deliveries) * 100;
}

export interface OperationsConfig {
  overflowCostCents?: Cents;
}

/**
 * Calculates operational logistics, workforce costs, and resulting customer satisfaction.
 */
export function calculateOperations(
  orders: number,
  plan: DecisionPlan,
  world: WorldRecord,
  config?: OperationsConfig,
): OperationsResult {
  // 1. Deliveries and capacity
  const deliveries = roundHalfUp(orders * DELIVERY_SHARE);
  const capacity = plan.drivers * CAPACITY_PER_DRIVER;
  const overflow = Math.max(0, deliveries - capacity);
  const onTimePercent = calculateOnTimePercent(deliveries, overflow);

  // 2. Delivery costs
  const fixedFleetCost = plan.drivers * FIXED_FLEET_COST_PER_DRIVER;
  const overflowRate = config?.overflowCostCents ?? COST_PER_OVERFLOW_DELIVERY;
  const overflowCost = overflow * overflowRate;
  const totalDeliveryCost = fixedFleetCost + overflowCost;

  // 3. Workforce labour costs
  const storeStaffLabour = plan.storeStaff * LABOUR_PER_HEAD_CENTS;
  const driversLabour = plan.drivers * LABOUR_PER_HEAD_CENTS;
  const totalLabourCost = storeStaffLabour + driversLabour;

  // 4. CSAT Evolution
  // Performance factors:
  // - Delivery reliability: 95% OTD is turnaround target; 89.29% was baseline (CSAT 68)
  const otdDelta = onTimePercent - 89.2857;
  const otdScore = otdDelta >= 0 ? otdDelta * 0.9 : otdDelta * 1.4;

  // - Price perception: 25.00 CU baseline
  const priceDeltaCu = (plan.price - 2500) / 100;
  const priceScore = -priceDeltaCu * 1.2;

  // - Store service level: store orders / staff
  const storeOrders = Math.max(0, orders - deliveries);
  const storeOrdersPerStaff = safeDivide(storeOrders, plan.storeStaff);
  const staffingPenalty = storeOrdersPerStaff > 320 ? -Math.min(10, (storeOrdersPerStaff - 320) * 0.1) : 0;

  // Current period raw experience rating
  const targetCsat = Math.max(
    10,
    Math.min(100, world.customers.csat + otdScore + priceScore + staffingPenalty),
  );

  // Exponential smoothing (inertia): 60% historical, 40% current experience
  const rawCsat = 0.6 * world.customers.csat + 0.4 * targetCsat;
  const newCsat = Math.max(0, Math.min(100, Number(rawCsat.toFixed(2))));

  return {
    deliveries,
    capacity,
    overflow,
    onTimePercent,
    fixedFleetCost,
    overflowCost,
    totalDeliveryCost,
    storeStaffLabour,
    driversLabour,
    totalLabourCost,
    newCsat,
  };
}
