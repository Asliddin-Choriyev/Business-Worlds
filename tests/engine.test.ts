import { describe, expect, it } from "vitest";
import { turnaroundScenario } from "../src/content";
import { ClockError } from "../src/core/clock/clock";
import { commitDecisions, stepPeriod } from "../src/core/engine";
import { fromCents, toCents } from "../src/core/money";
import { createInitialWorld, type WorldRecord } from "../src/core/world/world";
import {
  createDefaultDecisions,
  validateDecisionPlan,
  type DecisionPlan,
} from "../src/rules/retail/decisions";
import { calculateDemand } from "../src/rules/retail/demand";
import { calculateInventory } from "../src/rules/retail/inventory";
import { calculateOperations } from "../src/rules/retail/operations";
import {
  deriveRestructureGate,
  requestEvidencePack,
  deliverArrivedPaidPacks,
  commitSessionPlan,
  GateBlockedError,
} from "../src/session/gates";
import { createEmptySessionRecord } from "../src/session/sessionRecord";

function freshWorld(): WorldRecord {
  return createInitialWorld(turnaroundScenario, { seed: 42 });
}

describe("Decision Plan Validation", () => {
  it("creates valid default decisions for a fresh world", () => {
    const world = freshWorld();
    const defaults = createDefaultDecisions(world);
    expect(() => validateDecisionPlan(defaults, world)).not.toThrow();
    expect(defaults.price).toBe(2500);
    expect(defaults.drivers).toBe(4);
    expect(defaults.storeStaff).toBe(10);
    expect(defaults.stockOrderUnits).toBe(4480);
    expect(defaults.fundRelease).toBe(0);
  });

  it("rejects prices outside acceptable bounds [15.00, 40.00] CU", () => {
    const world = freshWorld();
    const plan = createDefaultDecisions(world);
    expect(() => validateDecisionPlan({ ...plan, price: 1400 }, world)).toThrow(/Price must be between/);
    expect(() => validateDecisionPlan({ ...plan, price: 4100 }, world)).toThrow(/Price must be between/);
  });

  it("rejects invalid workforce numbers", () => {
    const world = freshWorld();
    const plan = createDefaultDecisions(world);
    expect(() => validateDecisionPlan({ ...plan, drivers: 0 }, world)).toThrow(/Drivers must be between/);
    expect(() => validateDecisionPlan({ ...plan, storeStaff: 0 }, world)).toThrow(/Store staff must be between/);
  });

  it("rejects fund releases exceeding available Investment Fund", () => {
    const world = freshWorld();
    const plan = createDefaultDecisions(world);
    expect(() => validateDecisionPlan({ ...plan, fundRelease: 1300000 }, world)).toThrow(/cannot exceed/);
  });
});

describe("Demand & Market Rules", () => {
  it("baseline decision produces expected baseline demand (~4480 orders)", () => {
    const world = freshWorld();
    const plan = createDefaultDecisions(world);
    const demand = calculateDemand(plan, world);
    expect(demand.orders).toBe(4480);
    expect(demand.priceMultiplier).toBe(1);
    expect(demand.competitorMultiplier).toBe(1);
    expect(demand.marketingMultiplier).toBe(1);
    expect(demand.csatMultiplier).toBe(1);
  });

  it("increasing price reduces demand under nominal elasticity (-1.2)", () => {
    const world = freshWorld();
    const plan = { ...createDefaultDecisions(world), price: 2750 }; // +10% price
    const demand = calculateDemand(plan, world);
    expect(demand.orders).toBeLessThan(4480);
    expect(demand.priceMultiplier).toBeLessThan(1);
  });

  it("increasing marketing budget expands demand with diminishing returns", () => {
    const world = freshWorld();
    const plan = { ...createDefaultDecisions(world), marketing: 768000 }; // Double marketing
    const demand = calculateDemand(plan, world);
    expect(demand.orders).toBeGreaterThan(4480);
    expect(demand.marketingMultiplier).toBeGreaterThan(1);
  });
});

describe("Operations & Delivery Rules", () => {
  it("at baseline 4 drivers, 4480 orders produce 1792 deliveries, 1600 capacity, and 192 overflow", () => {
    const world = freshWorld();
    const plan = createDefaultDecisions(world);
    const ops = calculateOperations(4480, plan, world);

    expect(ops.deliveries).toBe(1792);
    expect(ops.capacity).toBe(1600);
    expect(ops.overflow).toBe(192);
    expect(ops.onTimePercent).toBeCloseTo(89.2857, 4);
    expect(fromCents(ops.fixedFleetCost)).toBe(6400);
    expect(fromCents(ops.overflowCost)).toBe(2400); // 192 * 12.50
    expect(fromCents(ops.totalDeliveryCost)).toBe(8800);
  });

  it("hiring a 5th driver increases capacity to 2000 and eliminates overflow", () => {
    const world = freshWorld();
    const plan = { ...createDefaultDecisions(world), drivers: 5 };
    const ops = calculateOperations(4480, plan, world);

    expect(ops.capacity).toBe(2000);
    expect(ops.overflow).toBe(0);
    expect(ops.onTimePercent).toBe(100);
    expect(fromCents(ops.fixedFleetCost)).toBe(8000); // 5 * 1600
    expect(fromCents(ops.overflowCost)).toBe(0);
    expect(fromCents(ops.totalDeliveryCost)).toBe(8000); // Saves $800 net on overflow!
  });
});

describe("Inventory Rules", () => {
  it("fulfilled orders incur COGS and remaining stock incurs 2.5% carrying cost", () => {
    const world = freshWorld();
    const plan = createDefaultDecisions(world);
    // Demanding 4480 with starting 1120 stock + 4480 replenishment order = 5600 available
    const inv = calculateInventory(4480, plan, world);

    expect(inv.fulfilledOrders).toBe(4480);
    expect(inv.stockoutUnits).toBe(0);
    expect(inv.endingStockUnits).toBe(1120);
    expect(fromCents(inv.cogs)).toBe(62720); // 4480 * 14.00
    expect(fromCents(inv.carryingCost)).toBe(392); // 1120 * 14.00 * 0.025
  });

  it("handles stockouts when orders exceed available stock", () => {
    const world = freshWorld();
    const plan = { ...createDefaultDecisions(world), stockOrderUnits: 2000 };
    // 1120 + 2000 = 3120 available < 4480 demanded
    const inv = calculateInventory(4480, plan, world);

    expect(inv.fulfilledOrders).toBe(3120);
    expect(inv.stockoutUnits).toBe(1360);
    expect(inv.endingStockUnits).toBe(0);
    expect(inv.carryingCost).toBe(0);
  });
});

describe("Period Step & Accounting Integration", () => {
  it("executes period step and satisfies accounting identities", () => {
    const world = freshWorld();
    const plan = createDefaultDecisions(world);

    // Must commit first
    expect(() => stepPeriod(world, plan)).toThrow(ClockError);
    commitDecisions(world, plan);
    expect(world.clock.phase).toBe("operating");

    const result = stepPeriod(world, plan);
    const pr = result.financials.periodResult;

    // Accounting check: Total Costs = COGS + Labour + Delivery + Marketing + OtherFixed + Carrying
    const expectedCosts =
      pr.cogs + pr.labour + pr.delivery + pr.marketing + pr.otherFixed + pr.carrying;
    expect(pr.totalCosts).toBe(expectedCosts);
    expect(pr.profit).toBe(pr.revenue - pr.totalCosts);

    // Clock progressed to period 2 planning
    expect(world.clock.period).toBe(2);
    expect(world.clock.phase).toBe("planning");
    expect(world.history).toHaveLength(2);
    expect(world.history[1]).toEqual(pr);
  });

  it("ARITHMETIC FIXTURE (T36): fund release incurs 10% fee and logs RESTRUCTURED event", () => {
    const world = freshWorld();
    const plan = { ...createDefaultDecisions(world), fundRelease: toCents(2223) }; // 2,223 CU release

    commitDecisions(world, plan);
    const result = stepPeriod(world, plan);

    expect(fromCents(result.financials.fundFee)).toBe(222.3);
    expect(fromCents(result.financials.netFundRelease)).toBe(2000.7);
    expect(fromCents(world.company.fund)).toBe(12000 - 2223);

    // Event log contains RESTRUCTURED
    const restructureEvent = world.events.find((e) => e.type === "RESTRUCTURED");
    expect(restructureEvent).toBeDefined();
    expect(restructureEvent?.data.release).toBe(222300);
  });

  it("Revision Gate blocks commitment until unaddressed restructure event is revised in diagnosis log", () => {
    const world = freshWorld();
    const session = createEmptySessionRecord();
    const plan = { ...createDefaultDecisions(world), fundRelease: toCents(2000) };

    commitDecisions(world, plan);
    stepPeriod(world, plan);

    // Now in period 2, RESTRUCTURED event exists
    const gate = deriveRestructureGate(world, session);
    expect(gate.isBlocked).toBe(true);
    expect(gate.unaddressedEventId).toBe(1);

    // Address the event in the session diagnosis log
    session.diagnosisLog.push({
      period: 2,
      forEvent: 1,
      reason: "Emergency liquidity draw required due to working capital strain.",
    });

    const gateAfter = deriveRestructureGate(world, session);
    expect(gateAfter.isBlocked).toBe(false);
  });

  it("commitSessionPlan strictly throws GateBlockedError if unaddressed restructure exists", () => {
    const world = freshWorld();
    const session = createEmptySessionRecord();
    const plan = { ...createDefaultDecisions(world), fundRelease: toCents(1000) };

    commitSessionPlan(world, session, plan, "Restructuring liquidity need");
    stepPeriod(world, plan);

    // Period 2: RESTRUCTURED event 1 exists without diagnosis revision
    const nextPlan = createDefaultDecisions(world);
    expect(() => commitSessionPlan(world, session, nextPlan, "Next step")).toThrow(GateBlockedError);

    // Provide diagnosis revision
    session.diagnosisLog.push({ period: 2, forEvent: 1, reason: "Restructure rationale revision" });
    expect(() => commitSessionPlan(world, session, nextPlan, "Next step")).not.toThrow();
  });

  it("Evidence ordering and delivery flow", () => {
    const world = freshWorld();
    const order = requestEvidencePack(world, "PAID-SURVEY");
    expect(order.success).toBe(true);
    expect(order.costCents).toBe(80000);
    expect(world.investigation.paidPacksArriving).toEqual([
      { packId: "PAID-SURVEY", arrivesInPeriod: 2 },
    ]);

    // During period 1, pack has not arrived yet
    expect(deliverArrivedPaidPacks(world)).toEqual([]);

    // Step period 1 -> period 2
    const plan = createDefaultDecisions(world);
    commitDecisions(world, plan);
    stepPeriod(world, plan);

    // In period 2, paid pack has arrived and is unlocked
    deliverArrivedPaidPacks(world);
    expect(world.investigation.unlockedPacks).toContain("PAID-SURVEY");
  });
});
