/**
 * Inventory management, replenishment, stockouts, and carrying costs.
 *
 * Implements:
 * - Line-level rounded COGS calculation (T29 fixture)
 * - 2.5% carrying cost on stock value (T03, T16 fixtures)
 * - Stockout detection and unfulfilled order tracking
 */

import { centsTimesRate, roundHalfUp, type Cents } from "../../core/money";
import type { WorldRecord } from "../../core/world/world";
import type { DecisionPlan } from "./decisions";

export const BASELINE_UNIT_COST_CENTS: Cents = 1400; // 14.00 CU
export const CARRYING_RATE = 0.025; // 2.5% per period

export interface InventoryResult {
  unitCost: Cents;
  fulfilledOrders: number;
  stockoutUnits: number;
  endingStockUnits: number;
  cogs: Cents;
  carryingCost: Cents;
}

/**
 * Calculates inventory flow, purchasing costs, stockouts, and carrying costs.
 */
export function calculateInventory(
  demandedOrders: number,
  plan: DecisionPlan,
  world: WorldRecord,
  currentUnitCost: Cents = BASELINE_UNIT_COST_CENTS,
): InventoryResult {
  const startingStock = world.company.stockUnits;
  const arrivingStock = plan.stockOrderUnits;
  const availableStock = startingStock + arrivingStock;

  // Orders fulfilled vs stockout
  const fulfilledOrders = Math.min(demandedOrders, availableStock);
  const stockoutUnits = Math.max(0, demandedOrders - availableStock);
  const endingStockUnits = availableStock - fulfilledOrders;

  // COGS: Line-level rounded once to whole cents
  const cogs = roundHalfUp(fulfilledOrders * currentUnitCost);

  // Carrying cost: 2.5% of ending inventory value, rounded half-up
  const endingStockValue = endingStockUnits * currentUnitCost;
  const carryingCost = centsTimesRate(endingStockValue, CARRYING_RATE);

  return {
    unitCost: currentUnitCost,
    fulfilledOrders,
    stockoutUnits,
    endingStockUnits,
    cogs,
    carryingCost,
  };
}
