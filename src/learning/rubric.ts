/**
 * Pedagogical Rubric and Learning Dimensions.
 *
 * Business Worlds assesses the quality of student analysis, decision reasoning,
 * and reflective learning, rather than optimizing raw monetary profit alone.
 */

export type RubricLevel = 1 | 2 | 3 | 4;

export interface RubricCriterion {
  id: string;
  name: string;
  description: string;
  levels: Record<RubricLevel, { label: string; description: string }>;
}

export const LEARNING_RUBRIC: readonly RubricCriterion[] = [
  {
    id: "rootCauseDiagnosis",
    name: "Problem Diagnosis & Root Cause Analysis",
    description: "Ability to distinguish surface symptoms from underlying operational and financial drivers.",
    levels: {
      1: {
        label: "Surface-Level",
        description: "Focuses only on high-level symptom (profit fell) without identifying cost line drivers.",
      },
      2: {
        label: "Developing",
        description: "Identifies that delivery or purchasing costs rose, but confuses symptoms with causes.",
      },
      3: {
        label: "Proficient",
        description: "Correctly identifies both purchasing cost inflation (+2.00 pp) and delivery overflow surcharges (+1.36 pp).",
      },
      4: {
        label: "Exemplary",
        description: "Comprehensive diagnosis integrating supplier unit cost increase, driver capacity constraints, and competitor discount threat.",
      },
    },
  },
  {
    id: "evidenceIntegration",
    name: "Evidence-Based Decision Making",
    description: "Rigorous citation and quantitative interpretation of evidence packs.",
    levels: {
      1: {
        label: "Intuitive / Ungrounded",
        description: "Makes decisions based on intuition without citing evidence packs.",
      },
      2: {
        label: "Partial Citation",
        description: "References evidence packs informally without reconciling quantitative details.",
      },
      3: {
        label: "Evidence-Grounded",
        description: "Explicitly cites relevant evidence packs (EP1, EP2, EP4, EP5) to justify specific operational choices.",
      },
      4: {
        label: "Rigorous Synthesis",
        description: "Synthesizes multi-source evidence (e.g. combining EP2 delivery logs with EP5 elasticity and customer surveys).",
      },
    },
  },
  {
    id: "tradeOffManagement",
    name: "Trade-off & Risk Management",
    description: "Awareness of balance sheet constraints, operational capacity limits, and competitive risks.",
    levels: {
      1: {
        label: "Unaware",
        description: "Ignores cash burn, over-hires, or triggers insolvency through uncalibrated investments.",
      },
      2: {
        label: "Reactive",
        description: "Recognizes cash or capacity constraints only after bottlenecks or losses occur.",
      },
      3: {
        label: "Balanced",
        description: "Proactively manages fleet capacity against driver fixed costs and respects liquidity buffers.",
      },
      4: {
        label: "Strategic Mastery",
        description: "Optimizes working capital, balances price elasticity with margin expansion, and times capital releases strategically.",
      },
    },
  },
  {
    id: "reflectiveAdaptation",
    name: "Reflective Learning & Adaptation",
    description: "Ability to evaluate period results, recognize errors, and adapt strategies.",
    levels: {
      1: {
        label: "Rigid",
        description: "Persists with failing policies without adjusting to period feedback or scripted disruptions.",
      },
      2: {
        label: "Minimal",
        description: "Conducts superficial reviews without revising strategic diagnosis.",
      },
      3: {
        label: "Adaptive",
        description: "Updates diagnoses after unexpected events or restructures, adjusting levers accordingly.",
      },
      4: {
        label: "Metacognitive",
        description: "Conducts deep self-assessments, articulates lessons learned, and systematically refines hypotheses.",
      },
    },
  },
];
