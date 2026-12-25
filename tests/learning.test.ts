import { describe, expect, it } from "vitest";
import { turnaroundScenario } from "../src/content";
import { createInitialWorld } from "../src/core/world/world";
import {
  DIAGNOSTIC_PROMPTS,
  evaluateLearningSession,
  LEARNING_RUBRIC,
  MODEL_RATIONALE,
} from "../src/learning";
import { createEmptySessionRecord } from "../src/session/sessionRecord";

describe("Learning System & Pedagogical Rubric", () => {
  it("defines the 4 required learning dimensions in the rubric", () => {
    const ids = LEARNING_RUBRIC.map((c) => c.id);
    expect(ids).toEqual([
      "rootCauseDiagnosis",
      "evidenceIntegration",
      "tradeOffManagement",
      "reflectiveAdaptation",
    ]);
  });

  it("model rationale adheres strictly to Rule N17 (no non-modeled categories)", () => {
    const text = JSON.stringify(MODEL_RATIONALE).toLowerCase();
    expect(text).not.toContain("wrong or missing");
    expect(text).not.toContain("damaged item");
    expect(text).toContain("purchasing cost");
    expect(text).toContain("delivery capacity");
  });

  it("diagnostic prompts cover diagnosis, evidence, strategy, and reflection", () => {
    const categories = new Set(DIAGNOSTIC_PROMPTS.map((p) => p.category));
    expect(categories.has("diagnosis")).toBe(true);
    expect(categories.has("evidence")).toBe(true);
    expect(categories.has("strategy")).toBe(true);
    expect(categories.has("reflection")).toBe(true);
  });

  it("evaluates a proficient student session with evidence citations and root cause identification", () => {
    const world = createInitialWorld(turnaroundScenario, { seed: 1 });
    const session = createEmptySessionRecord();

    session.decisionHistory.push({
      period: 1,
      rationale:
        "Analysis of EP1 (Cost Trend) reveals that purchasing unit cost rose from 13.50 to 14.00 CU (+2.00 pp). EP2 (Delivery Logs) shows driver capacity of 1,600 was exceeded by 192 overflow deliveries, triggering $12.50 spot courier fees. Hiring a 5th driver eliminates overflow.",
    });

    session.diagnosisLog.push({
      period: 1,
      reason:
        "Initial diagnosis: High spot courier surcharges and supplier cost inflation are the root causes of profit decline. Consulted EP1, EP2, and EP4 regarding competitor staples.",
    });

    const report = evaluateLearningSession(world, session);

    expect(report.evidencePacksCited).toContain("EP1");
    expect(report.evidencePacksCited).toContain("EP2");
    expect(report.evidencePacksCited).toContain("EP4");
    expect(report.averageScore).toBeGreaterThanOrEqual(2.5);
    expect(report.overallGrade).toMatch(/Proficient|Exemplary/);
    expect(report.keyStrengths.length).toBeGreaterThan(0);
  });

  it("evaluates an ungrounded beginner session accurately", () => {
    const world = createInitialWorld(turnaroundScenario, { seed: 1 });
    const session = createEmptySessionRecord();

    session.decisionHistory.push({
      period: 1,
      rationale: "I felt like raising prices because we need more profit.",
    });

    const report = evaluateLearningSession(world, session);
    expect(report.evidencePacksCited).toHaveLength(0);
    expect(report.overallGrade).toBe("Beginning");
    expect(report.areasForImprovement.length).toBeGreaterThan(0);
  });
});
