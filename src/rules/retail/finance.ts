/**
 * Financial statement aggregation, cash flow reconciliation, and restricted fund mechanics.
 *
 * Implements:
 * - Strict accounting identities: Total Costs = COGS + Labour + Delivery + Marketing + OtherFixed + Carrying
 * - Profit = Revenue - Total Costs
 * - Margin = marginPercent(profit, revenue)
 * - Fund release with 10% penalty fee (T36 fixture)
 */

import { centsTimesRate, marginPercent, type Cents } from "../../core/money";
import type { PeriodResult, WorldRecord } from "../../core/world/world";
import type { DecisionPlan } from "./decisions";
import type { InventoryResult } from "./inventory";
import type { OperationsResult } from "./operations";

export const FIXED_OVERHEAD_CENTS: Cents = 560800; // 5,608 CU per period
export const FUND_RELEASE_FEE_RATE = 0.1; // 10% restructuring/liquidation fee (T36)

export interface FinancialSummary {
  periodResult: PeriodResult;
  newCash: Cents;
  newFund: Cents;
  fundFee: Cents;
  netFundRelease: Cents;
}

/**
 * Builds the completed PeriodResult and reconciles cash and fund balances.
 */
export function calculateFinancials(
  period: number,
  plan: DecisionPlan,
  inventory: InventoryResult,
  operations: OperationsResult,
  world: WorldRecord,
  evidenceCostsCents: Cents = 0,
): FinancialSummary {
  const revenue = inventory.fulfilledOrders * plan.price;
  const cogs = inventory.cogs;
  const labour = operations.totalLabourCost;
  const delivery = operations.totalDeliveryCost;
  const marketing = plan.marketing;
  const otherFixed = FIXED_OVERHEAD_CENTS;
  const carrying = inventory.carryingCost;

  const totalCosts = cogs + labour + delivery + marketing + otherFixed + carrying;
  const profit = revenue - totalCosts;

  const periodResult: PeriodResult = {
    period,
    orders: inventory.fulfilledOrders,
    revenue,
    cogs,
    labour,
    delivery,
    marketing,
    otherFixed,
    carrying,
    totalCosts,
    profit,
    deliveries: operations.deliveries,
    capacity: operations.capacity,
    overflow: operations.overflow,
    onTimePercent: operations.onTimePercent,
    csat: operations.newCsat,
  };

  // Fund release with 10% fee (T36)
  const fundRelease = Math.min(plan.fundRelease, world.company.fund);
  const fundFee = centsTimesRate(fundRelease, FUND_RELEASE_FEE_RATE);
  const netFundRelease = fundRelease - fundFee;
  const newFund = world.company.fund - fundRelease;

  // Working capital adjustment: cash spent on newly purchased inventory vs inventory consumed in COGS
  const inventoryCashOutflow = (plan.stockOrderUnits - inventory.fulfilledOrders) * inventory.unitCost;

  // Cash flow reconciliation
  const newCash =
    world.company.cash + profit - inventoryCashOutflow - evidenceCostsCents + netFundRelease;

  return {
    periodResult,
    newCash,
    newFund,
    fundFee,
    netFundRelease,
  };
}
