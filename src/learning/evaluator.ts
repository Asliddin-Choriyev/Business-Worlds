/**
 * Student Performance and Learning Assessment Evaluator.
 *
 * Analyzes session rationales, evidence pack citations, diagnostic entries,
 * and operational outcomes against the pedagogical rubric.
 */

import type { WorldRecord } from "../core/world/world";
import type { SessionRecord } from "../session/sessionRecord";
import { LEARNING_RUBRIC, type RubricLevel } from "./rubric";

export interface ScoreAssessment {
  criterionId: string;
  criterionName: string;
  level: RubricLevel;
  levelLabel: string;
  feedback: string;
}

export interface LearningEvaluationReport {
  overallGrade: "Beginning" | "Developing" | "Proficient" | "Exemplary";
  averageScore: number;
  criteriaScores: ScoreAssessment[];
  evidencePacksCited: string[];
  keyStrengths: string[];
  areasForImprovement: string[];
}

/**
 * Evaluates the student's learning and analytical performance across a simulation run.
 */
export function evaluateLearningSession(
  world: WorldRecord,
  session: SessionRecord,
): LearningEvaluationReport {
  // 1. Analyze cited evidence packs from decision history and diagnosis logs
  const citedPacks = new Set<string>();
  const textCorpus: string[] = [];

  for (const entry of session.decisionHistory) {
    if (typeof entry === "object" && entry !== null) {
      const rationale = (entry as { rationale?: unknown }).rationale;
      if (typeof rationale === "string") {
        textCorpus.push(rationale);
        const matches = rationale.match(/EP\d|PAID-[A-Z]+/gi);
        if (matches) matches.forEach((m) => citedPacks.add(m.toUpperCase()));
      }
      const packs = (entry as { citedPacks?: unknown }).citedPacks;
      if (Array.isArray(packs)) {
        packs.forEach((p) => {
          if (typeof p === "string") citedPacks.add(p.toUpperCase());
        });
      }
    }
  }

  for (const entry of session.diagnosisLog) {
    if (typeof entry === "object" && entry !== null) {
      const reason = (entry as { reason?: unknown }).reason;
      if (typeof reason === "string") {
        textCorpus.push(reason);
        const matches = reason.match(/EP\d|PAID-[A-Z]+/gi);
        if (matches) matches.forEach((m) => citedPacks.add(m.toUpperCase()));
      }
    }
  }

  const fullText = textCorpus.join(" ").toLowerCase();

  // 2. Assess Root Cause Diagnosis
  const mentionsPurchasing = /purchas|cogs|supplier|unit cost/i.test(fullText);
  const mentionsDeliveryOverflow = /overflow|courier|driver|capacity|late|spot/i.test(fullText);
  const mentionsCompetitor = /competitor|staple|discount/i.test(fullText);

  let rootCauseLevel: RubricLevel = 1;
  if (mentionsPurchasing && mentionsDeliveryOverflow && mentionsCompetitor) {
    rootCauseLevel = 4;
  } else if (mentionsPurchasing && mentionsDeliveryOverflow) {
    rootCauseLevel = 3;
  } else if (mentionsPurchasing || mentionsDeliveryOverflow) {
    rootCauseLevel = 2;
  }

  // 3. Assess Evidence Integration
  const evidenceCount = citedPacks.size;
  let evidenceLevel: RubricLevel = 1;
  if (evidenceCount >= 4) {
    evidenceLevel = 4;
  } else if (evidenceCount >= 2) {
    evidenceLevel = 3;
  } else if (evidenceCount >= 1) {
    evidenceLevel = 2;
  }

  // 4. Assess Trade-off Management
  const stayedSolvent = world.runState !== "closedInsolvent";
  const maintainedCSAT = world.customers.csat >= 70;
  const controlledCash = world.company.cash > 0;

  let tradeOffLevel: RubricLevel = 1;
  if (stayedSolvent && maintainedCSAT && controlledCash) {
    tradeOffLevel = world.outcome.qualifyingStreak >= 1 ? 4 : 3;
  } else if (stayedSolvent) {
    tradeOffLevel = 2;
  }

  // 5. Assess Reflective Adaptation
  const revisionsCount = session.diagnosisLog.length;
  const selfAssessmentsCount = session.selfAssessments.length;

  let reflectiveLevel: RubricLevel = 1;
  if (revisionsCount >= 2 && selfAssessmentsCount >= 1) {
    reflectiveLevel = 4;
  } else if (revisionsCount >= 1) {
    reflectiveLevel = 3;
  } else if (selfAssessmentsCount >= 1) {
    reflectiveLevel = 2;
  }

  // Compile Scores
  const levels: Record<string, RubricLevel> = {
    rootCauseDiagnosis: rootCauseLevel,
    evidenceIntegration: evidenceLevel,
    tradeOffManagement: tradeOffLevel,
    reflectiveAdaptation: reflectiveLevel,
  };

  const criteriaScores: ScoreAssessment[] = LEARNING_RUBRIC.map((crit) => {
    const level = levels[crit.id] || 2;
    const info = crit.levels[level];
    return {
      criterionId: crit.id,
      criterionName: crit.name,
      level,
      levelLabel: info.label,
      feedback: info.description,
    };
  });

  const avgScore =
    Object.values(levels).reduce((a, b) => a + b, 0) / Object.values(levels).length;

  let overallGrade: LearningEvaluationReport["overallGrade"] = "Developing";
  if (avgScore >= 3.5) overallGrade = "Exemplary";
  else if (avgScore >= 2.7) overallGrade = "Proficient";
  else if (avgScore >= 1.8) overallGrade = "Developing";
  else overallGrade = "Beginning";

  const keyStrengths: string[] = [];
  const areasForImprovement: string[] = [];

  if (rootCauseLevel >= 3) {
    keyStrengths.push("Successfully identified operational and supplier cost drivers behind margin erosion.");
  } else {
    areasForImprovement.push("Deepen analysis of individual cost lines in Evidence Pack 1 (Cost Trend).");
  }

  if (evidenceLevel >= 3) {
    keyStrengths.push("Consistently grounded decisions in quantitative evidence packs.");
  } else {
    areasForImprovement.push("Cite specific evidence packs (e.g. EP2 delivery logs) when submitting decisions.");
  }

  if (tradeOffLevel >= 3) {
    keyStrengths.push("Effectively balanced customer satisfaction against driver fleet fixed costs.");
  } else {
    areasForImprovement.push("Watch cash reserves and delivery capacity limits to avoid overflow surcharges.");
  }

  if (reflectiveLevel >= 3) {
    keyStrengths.push("Routinely recorded hypotheses and adapted diagnoses to period outcomes.");
  } else {
    areasForImprovement.push("Record diagnostic revisions and self-assessments in the notebook to track learning.");
  }

  return {
    overallGrade,
    averageScore: Number(avgScore.toFixed(2)),
    criteriaScores,
    evidencePacksCited: [...citedPacks],
    keyStrengths,
    areasForImprovement,
  };
}
