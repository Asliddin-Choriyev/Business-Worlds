import { describe, expect, it } from "vitest";
import { turnaroundScenario } from "../src/content";
import { commitDecisions, stepPeriod } from "../src/core/engine";
import { fromCents, marginPercent } from "../src/core/money";
import { createInitialWorld } from "../src/core/world/world";
import { evaluateLearningSession } from "../src/learning";
import { deserializeSnapshot, serializeSnapshot } from "../src/persistence/snapshot";
import { createDefaultDecisions, type DecisionPlan } from "../src/rules/retail";
import { deliverArrivedPaidPacks, requestEvidencePack } from "../src/session/gates";
import { createEmptySessionRecord } from "../src/session/sessionRecord";

describe("Milestone 12 — End-to-End Player Journey & Game Loop", () => {
  it("plays a complete multi-period turnaround journey from diagnosis to victory", () => {
    // 1. Initialise player session and world
    const world = createInitialWorld(turnaroundScenario, { seed: 100 });
    const session = createEmptySessionRecord();

    expect(world.clock.period).toBe(1);
    expect(world.clock.phase).toBe("planning");

    // 2. Investigation Phase: Player unlocks evidence and orders Customer Survey
    requestEvidencePack(world, "EP1");
    requestEvidencePack(world, "EP2");
    const surveyOrder = requestEvidencePack(world, "PAID-SURVEY");
    expect(surveyOrder.success).toBe(true);

    // 3. Player records strategic diagnosis
    session.diagnosisLog.push({
      period: 1,
      reason:
        "Analysis of EP1 and EP2 reveals that delivery overflow (192 units) is costing $2,400 in outsourced spot couriers, and supplier purchasing costs increased to 14.00 CU. The strategic plan is to hire 1 driver to restore 100% on-time delivery and modestly adjust price to restore 10.5% margin.",
    });

    // 4. Period 1 Decisions: Hire 5th driver, price 26.60 CU, marketing 3,400 CU
    const p1Plan: DecisionPlan = {
      price: 2660, // 26.60 CU
      drivers: 5, // 5 drivers = 2,000 capacity > 1,792 deliveries
      storeStaff: 10,
      marketing: 340000,
      stockOrderUnits: 4480,
      fundRelease: 0,
      requestedPacks: ["EP1", "EP2", "PAID-SURVEY"],
    };

    commitDecisions(world, p1Plan);
    session.decisionHistory.push({
      period: 1,
      plan: p1Plan as any,
      rationale: "Hired driver 5 to eliminate 192 overflow. Raised price to 26.60 CU.",
      citedPacks: ["EP1", "EP2"],
    });

    const r1 = stepPeriod(world, p1Plan);
    expect(r1.period).toBe(1);
    expect(r1.operations.overflow).toBe(0);
    expect(r1.operations.onTimePercent).toBe(100);
    expect(world.clock.period).toBe(2);

    // Arriving survey delivers in period 2
    deliverArrivedPaidPacks(world);
    expect(world.investigation.unlockedPacks).toContain("PAID-SURVEY");

    // 5. Periods 2, 3, 4: Maintain disciplined turnaround execution
    for (let p = 2; p <= 5; p++) {
      const plan: DecisionPlan = {
        price: 2680,
        drivers: 5,
        storeStaff: 10,
        marketing: 320000,
        stockOrderUnits: world.demand.lastDemand,
        fundRelease: 0,
        requestedPacks: [],
      };

      commitDecisions(world, plan);
      session.decisionHistory.push({
        period: p,
        plan: plan as any,
        rationale: `Period ${p}: Maintained 100% on-time delivery and disciplined overhead to build turnaround qualification streak.`,
        citedPacks: ["EP1", "EP2", "PAID-SURVEY"],
      });

      stepPeriod(world, plan);
    }

    expect(world.clock.period).toBe(6);
    expect(world.history).toHaveLength(6); // Period 0, 1, 2, 3, 4, 5

    // Inspect final period result
    const finalResult = world.history[5]!;
    const margin = (finalResult.profit / finalResult.revenue) * 100;

    expect(margin).toBeGreaterThanOrEqual(10.5);
    expect(finalResult.onTimePercent).toBeGreaterThanOrEqual(95.0);
    expect(finalResult.csat).toBeGreaterThanOrEqual(75.0);

    // Turnaround qualification streak should be at least 3
    expect(world.outcome.qualifyingStreak).toBeGreaterThanOrEqual(3);
    expect(world.runState).toBe("continuedManagement");

    // 6. Educational Evaluation Assessment
    const report = evaluateLearningSession(world, session);
    expect(report.overallGrade).toMatch(/Proficient|Exemplary/);
    expect(report.evidencePacksCited).toContain("EP1");
    expect(report.evidencePacksCited).toContain("EP2");
    expect(report.evidencePacksCited).toContain("PAID-SURVEY");
    expect(report.keyStrengths.length).toBeGreaterThan(0);

    // 7. Persistence and Save Verification
    const snapshotText = serializeSnapshot(world, session);
    expect(snapshotText).toContain('"format":"business-worlds-save"');

    const restored = deserializeSnapshot(snapshotText);
    expect(restored.world.clock.period).toBe(6);
    expect(restored.world.outcome.qualifyingStreak).toBe(world.outcome.qualifyingStreak);
    expect(restored.session.decisionHistory).toHaveLength(5);
    expect(restored.session.diagnosisLog).toHaveLength(1);
  });
});
