import { describe, expect, it } from "vitest";
import { turnaroundScenario } from "../src/content/index";
import { commitDecisions, stepPeriod } from "../src/core/engine/index";
import { createInitialWorld, type WorldRecord } from "../src/core/world/world";
import {
  executeStrategyRun,
  runT45CalibrationPackage,
  STRATEGY_DEFINITIONS,
} from "../src/rules/retail/calibration";

describe("T45 Calibration Package — Strategy Archetypes ST1 to ST12", () => {
  it("defines all twelve required strategic scripts without omissions", () => {
    const expectedKeys = [
      "ST1", "ST2", "ST3", "ST4", "ST5", "ST6", "ST7", "ST8", "ST9", "ST10", "ST11", "ST12",
    ];
    expect(Object.keys(STRATEGY_DEFINITIONS)).toEqual(expectedKeys);
  });

  it.each([
    ["ST1", "Do nothing"],
    ["ST2", "Service first"],
    ["ST3", "Capacity heavy"],
    ["ST4", "Cost first"],
    ["ST5", "Price war"],
    ["ST6", "Marketing led"],
    ["ST7", "Balanced"],
    ["ST8", "Lean cash"],
    ["ST9", "Over-investor"],
    ["ST10", "Staged investor"],
    ["ST11", "Late adopter"],
    ["ST12", "Restructure path"],
  ])("executes %s (%s) cleanly without runtime errors", (strategyId) => {
    const run = executeStrategyRun(strategyId, 6);
    expect(run.periodsCompleted).toBe(6);
    expect(run.finalWorld.history).toHaveLength(7); // period 0 starting + 6 periods
    expect(run.finalWorld.clock.period).toBe(7);
  });

  it("ST2 Service first eliminates delivery overflow and boosts CSAT", () => {
    const run = executeStrategyRun("ST2", 4);
    const lastResult = run.finalWorld.history[4]!;
    expect(lastResult.overflow).toBe(0);
    expect(lastResult.onTimePercent).toBe(100);
    expect(lastResult.csat).toBeGreaterThan(68); // CSAT improved from baseline 68
  });

  it("ST5 Price war surges order volume but compresses profit margin", () => {
    const run = executeStrategyRun("ST5", 3);
    const lastResult = run.finalWorld.history[3]!;
    expect(lastResult.orders).toBeGreaterThan(4480);
    const margin = (lastResult.profit / lastResult.revenue) * 100;
    expect(margin).toBeLessThan(9.857); // Margin lower than starting baseline
  });

  it("Optimal turnaround strategy achieves margin >= 10.5%, OTD >= 95%, CSAT >= 75 and turnaround qualification", () => {
    // Custom optimal turnaround strategy:
    // Drivers: 5 (OTD 100%)
    // Price: 26.80 CU (margin expansion)
    // Marketing: 3,200 CU (efficient customer acquisition)
    const runStrategy = (world: WorldRecord) => ({
      price: 2680,
      drivers: 5,
      storeStaff: 10,
      marketing: 320000,
      stockOrderUnits: world.demand.lastDemand,
      fundRelease: 0,
      requestedPacks: [],
    });

    const world = createInitialWorld(turnaroundScenario, { seed: 42 });

    for (let p = 1; p <= 4; p++) {
      const plan = runStrategy(world);
      commitDecisions(world, plan);
      stepPeriod(world, plan);
    }

    const last = world.history[world.history.length - 1]!;
    const margin = (last.profit / last.revenue) * 100;
    expect(margin).toBeGreaterThanOrEqual(10.5);
    expect(last.onTimePercent).toBeGreaterThanOrEqual(95.0);
    expect(last.csat).toBeGreaterThanOrEqual(75.0);
    expect(world.outcome.qualifyingStreak).toBeGreaterThanOrEqual(1);
  });

  it("ST12 Restructure path records voluntary review and RESTRUCTURED event at period 7 without resetting stagnation counter", () => {
    const run = executeStrategyRun("ST12", 7);
    expect(run.finalWorld.outcome.stagnationCounter).toBe(7); // Established requirement: does NOT reset stagnation
    const reviewEvent = run.finalWorld.events.find((e) => e.type === "VOLUNTARY_REVIEW");
    expect(reviewEvent).toBeDefined();
    const restructureEvent = run.finalWorld.events.find((e) => e.type === "RESTRUCTURED");
    expect(restructureEvent).toBeDefined();
    expect(restructureEvent?.data.release).toBe(222300);
  });

  it("DETERMINISTIC REPRODUCIBILITY (T60): same seed produces identical state trajectories", () => {
    const run1 = executeStrategyRun("ST7", 5, 12345);
    const run2 = executeStrategyRun("ST7", 5, 12345);

    expect(run1.finalWorld.company.cash).toBe(run2.finalWorld.company.cash);
    expect(run1.finalWorld.company.fund).toBe(run2.finalWorld.company.fund);
    expect(run1.finalWorld.customers.csat).toBe(run2.finalWorld.customers.csat);
    expect(run1.finalWorld.history).toEqual(run2.finalWorld.history);
  });

  it("FULL 18-PERIOD LIFECYCLE: all 12 strategy scripts execute without error through stagnation horizon", () => {
    const keys = ["ST1", "ST2", "ST3", "ST4", "ST5", "ST6", "ST7", "ST8", "ST9", "ST10", "ST11", "ST12"];
    for (const key of keys) {
      const run = executeStrategyRun(key, 18);
      expect(run.periodsCompleted).toBeGreaterThanOrEqual(1);
      expect(["active", "pendingDistress", "continuedManagement", "closedInsolvent"]).toContain(
        run.finalWorld.runState,
      );
      // Ensure all numbers are finite
      for (const h of run.finalWorld.history) {
        expect(Number.isFinite(h.revenue)).toBe(true);
        expect(Number.isFinite(h.totalCosts)).toBe(true);
        expect(Number.isFinite(h.profit)).toBe(true);
        expect(Number.isFinite(h.csat)).toBe(true);
        expect(Number.isFinite(h.onTimePercent)).toBe(true);
      }
    }
  });

  it("T45 COMPLETE CALIBRATION PACKAGE: executes all 336 runs (2 passes x 168 configs) over 36 periods and evaluates approved gates", () => {
    const report = runT45CalibrationPackage(36);
    expect(report.totalExecutions).toBe(336);
    expect(report.pass1Count).toBe(168);
    expect(report.pass2Count).toBe(168);
    expect(report.periodsPerRun).toBe(36);

    // Verify all 6 approved calibration gates are systematically evaluated
    expect(report.gates.gate_strategyDistinctness).toBeDefined();
    expect(report.gates.gate_outcomeDistribution).toBeDefined();
    expect(report.gates.gate_optionIntersection).toBeDefined();
    expect(report.gates.gate_instability).toBeDefined();
    expect(report.gates.gate_matchedEventComparison).toBeDefined();
    expect(report.gates.gate_reproducibility).toBeDefined();

    // Verify deterministic reproducibility gate always passes
    expect(report.gates.gate_reproducibility.passed).toBe(true);

    // Verify outcome classes exist in outcomeCounts
    expect(report.outcomeCounts.F1 + report.outcomeCounts.F2 + report.outcomeCounts.T + report.outcomeCounts.O).toBe(336);

    console.log("=== T45 RESTORED CALIBRATION REPORT ===");
    console.log("Total Executions:", report.totalExecutions, `(Pass 1: ${report.pass1Count}, Pass 2: ${report.pass2Count})`);
    console.log("Overall Passed:", report.overallPassed);
    console.log("Outcome Distribution across 336 runs:", report.outcomeCounts);
    console.log("Gate Distinctness:", JSON.stringify(report.gates.gate_strategyDistinctness));
    console.log("Gate Outcome Distribution:", JSON.stringify(report.gates.gate_outcomeDistribution));
    console.log("Gate Option Intersection:", JSON.stringify(report.gates.gate_optionIntersection));
    console.log("Gate Instability (U1/U2):", JSON.stringify(report.gates.gate_instability));
    console.log("Gate Matched Event:", JSON.stringify(report.gates.gate_matchedEventComparison));
    console.log("Gate Reproducibility:", JSON.stringify(report.gates.gate_reproducibility));

    const baselineRuns = report.executions.filter((e) => e.pass === 1 && e.configType === "BASELINE");
    console.log("=== BASELINE PASS 1 STRATEGY RESULTS (36 PERIODS) ===");
    for (const r of baselineRuns) {
      console.log(
        `${r.strategyId.padEnd(5)} | ${r.strategyName.padEnd(18)} | Outcome: ${r.outcomeClass} | Cash: ${(r.finalCash / 100).toFixed(0).padStart(8)} CU | CSAT: ${r.finalCsat.toFixed(1)} | OTD: ${r.finalOtd.toFixed(1)}% | Periods: ${r.periodsCompleted}`
      );
    }
  });
});
