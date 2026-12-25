/**
 * Core period step orchestrator.
 *
 * Runs the deterministic simulation step for one operating period:
 * 1. Checks clock phase is "operating" (exactly-once guard)
 * 2. Unlocks arriving evidence packs
 * 3. Processes scripted and restructuring events
 * 4. Executes demand, operations, inventory, and financial rules
 * 5. Appends PeriodResult to world history
 * 6. Evaluates turnaround, distress, and insolvency outcomes
 * 7. Advances clock to (period + 1, "planning")
 *
 * PURE ENGINE RULE: This file does NOT import evidence, session, or learning code.
 */

import { clockAfterCommit, clockAfterStep, ClockError } from "../clock/clock";
import type { Cents } from "../money";
import { appendEvent, type PeriodResult, type WorldRecord } from "../world/world";
import {
  calculateDemand,
  calculateFinancials,
  calculateInventory,
  calculateOperations,
  evaluateOutcome,
  processScriptedEvents,
  validateDecisionPlan,
  type DecisionPlan,
  type DemandConfig,
  type FinancialSummary,
  type InventoryResult,
  type OperationsResult,
  type OutcomeEvaluation,
} from "../../rules/retail";

export interface SimulationConfig extends DemandConfig {
  unitCostCents?: Cents;
  overflowCostCents?: Cents;
  eventsEnabled?: boolean;
}

export interface StepResult {
  period: number;
  financials: FinancialSummary;
  operations: OperationsResult;
  inventory: InventoryResult;
  outcome: OutcomeEvaluation;
}

/**
 * Commits a decision plan for the current planning period, transitioning to "operating".
 */
export function commitDecisions(world: WorldRecord, plan: DecisionPlan): void {
  validateDecisionPlan(plan, world);
  world.clock = clockAfterCommit(world.clock);
}

/**
 * Steps the simulation forward by one operating period.
 */
export function stepPeriod(
  world: WorldRecord,
  plan: DecisionPlan,
  config?: SimulationConfig,
): StepResult {
  if (world.clock.phase !== "operating") {
    throw new ClockError(
      `Cannot step simulation in period ${world.clock.period}: current phase is "${world.clock.phase}", expected "operating". You must commit a plan first.`,
    );
  }

  const currentPeriod = world.clock.period;

  // 1. Process arriving paid evidence packs
  const arriving = world.investigation.paidPacksArriving.filter((p) => p.arrivesInPeriod <= currentPeriod);
  if (arriving.length > 0) {
    for (const item of arriving) {
      if (!world.investigation.unlockedPacks.includes(item.packId)) {
        world.investigation.unlockedPacks.push(item.packId);
      }
    }
    world.investigation.paidPacksArriving = world.investigation.paidPacksArriving.filter(
      (p) => p.arrivesInPeriod > currentPeriod,
    );
  }

  // 2. Process scripted events for this period
  processScriptedEvents(world, config?.eventsEnabled ?? true);

  // 3. If fund release was requested, record the RESTRUCTURED event in the world event log
  if (plan.fundRelease > 0) {
    const fee = Math.round(plan.fundRelease * 0.1);
    appendEvent(world, {
      type: "RESTRUCTURED",
      data: { release: plan.fundRelease, fee },
    });
  }

  // 4. Calculate Demand
  const demand = calculateDemand(plan, world, config);

  // 5. Calculate Operations & Logistics
  const operations = calculateOperations(demand.orders, plan, world, config);

  // 6. Calculate Inventory & Stock Replenishment
  const inventory = calculateInventory(demand.orders, plan, world, config?.unitCostCents);

  // 7. Calculate Financials
  const financials = calculateFinancials(currentPeriod, plan, inventory, operations, world);

  // 8. Update World State
  world.company.cash = financials.newCash;
  world.company.fund = financials.newFund;
  world.company.stockUnits = inventory.endingStockUnits;
  world.workforce.drivers = plan.drivers;
  world.workforce.storeStaff = plan.storeStaff;
  world.customers.csat = operations.newCsat;
  world.demand.lastDemand = inventory.fulfilledOrders;
  world.history.push(financials.periodResult);

  // 9. Evaluate Outcomes & Streaks
  const outcome = evaluateOutcome(financials.periodResult, world);

  // 10. Advance Clock: operating(t) -> planning(t+1)
  world.clock = clockAfterStep(world.clock);

  return {
    period: currentPeriod,
    financials,
    operations,
    inventory,
    outcome,
  };
}
