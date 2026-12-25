/**
 * Outcome evaluation, streak tracking, qualification, and stagnation mechanics.
 *
 * Implements:
 * - Outcome classification: F1 (Insolvency) > F2 (Sustained Loss) > T (Turnaround) > O (Other)
 * - Turnaround target: Margin >= 10.5%, OTD >= 95.0%, CSAT >= 75 for 3 consecutive periods
 * - Stagnation limit: 18 periods (separate from voluntary review)
 * - Voluntary review: accessible from period 7 onward; does NOT reset stagnation counter
 */

import { marginPercent, type Cents } from "../../core/money";
import { appendEvent, type PeriodResult, type RunState, type WorldRecord } from "../../core/world/world";

export const TURNAROUND_MIN_MARGIN_PCT = 10.5;
export const TURNAROUND_MIN_OTD_PCT = 95.0;
export const TURNAROUND_MIN_CSAT = 75.0;
export const TURNAROUND_REQUIRED_STREAK = 3;
export const STAGNATION_THRESHOLD_PERIODS = 18;
export const LOSS_STREAK_WARNING_THRESHOLD = 3;

export type OutcomeClass = "F1" | "F2" | "T" | "O";
export const OUTCOME_CLASSES: readonly OutcomeClass[] = ["F1", "F2", "T", "O"];

export interface OutcomeEvaluation {
  outcomeClass: OutcomeClass;
  isQualifyingPeriod: boolean;
  qualifyingStreak: number;
  lossStreak: number;
  stagnationCounter: number;
  warningActive: boolean;
  runState: RunState;
  turnaroundAchieved: boolean;
  isInsolvent: boolean;
}

/**
 * Checks whether a single period result satisfies the turnaround target criteria.
 */
export function isTurnaroundQualifying(result: PeriodResult): boolean {
  const margin = marginPercent(result.profit, result.revenue);
  if (margin === "n/a") return false;

  return (
    margin >= TURNAROUND_MIN_MARGIN_PCT &&
    result.onTimePercent >= TURNAROUND_MIN_OTD_PCT &&
    result.csat >= TURNAROUND_MIN_CSAT
  );
}

/**
 * Classifies the outcome class according to established precedence:
 * Precedence: F1 (Insolvency) > F2 (Sustained Loss) > T (Turnaround) > O (Other)
 */
export function classifyOutcome(
  world: WorldRecord,
  qualifyingStreak: number,
  lossStreak: number,
): OutcomeClass {
  const totalLiquidity = world.company.cash + world.company.fund;
  const isInsolvent = world.company.cash < 0 && totalLiquidity < 0;
  const isSustainedLoss =
    lossStreak >= LOSS_STREAK_WARNING_THRESHOLD || (world.company.cash < 0 && totalLiquidity >= 0);
  const isTurnaround = qualifyingStreak >= TURNAROUND_REQUIRED_STREAK;

  // Strict Precedence: F1 > F2 > T > O
  if (isInsolvent) {
    return "F1";
  }
  if (isSustainedLoss) {
    return "F2";
  }
  if (isTurnaround) {
    return "T";
  }
  return "O";
}

/**
 * Updates outcome counters and classifies run state after a period result is recorded.
 */
export function evaluateOutcome(
  latestResult: PeriodResult,
  world: WorldRecord,
): OutcomeEvaluation {
  const isQualifying = isTurnaroundQualifying(latestResult);

  // Update streaks
  let qualifyingStreak = isQualifying ? world.outcome.qualifyingStreak + 1 : 0;
  let lossStreak = latestResult.profit < 0 ? world.outcome.lossStreak + 1 : 0;
  let stagnationCounter = world.outcome.stagnationCounter + 1;
  let warningActive = lossStreak >= LOSS_STREAK_WARNING_THRESHOLD;

  // Turnaround achievement
  const turnaroundAchieved = qualifyingStreak >= TURNAROUND_REQUIRED_STREAK;

  // Insolvency check
  const totalLiquidity = world.company.cash + world.company.fund;
  const isInsolvent = world.company.cash < 0 && totalLiquidity < 0;

  // Classify outcome per precedence: F1 > F2 > T > O
  const outcomeClass = classifyOutcome(world, qualifyingStreak, lossStreak);

  // Map outcome class to world runState
  let runState: RunState = world.runState;
  if (outcomeClass === "F1") {
    runState = "closedInsolvent";
  } else if (outcomeClass === "F2") {
    runState = "pendingDistress";
  } else if (outcomeClass === "T") {
    runState = "continuedManagement";
  } else {
    runState = stagnationCounter >= STAGNATION_THRESHOLD_PERIODS ? "continuedManagement" : "active";
  }

  // Update world outcome counters
  world.outcome.qualifyingStreak = qualifyingStreak;
  world.outcome.lossStreak = lossStreak;
  world.outcome.stagnationCounter = stagnationCounter;
  world.outcome.warningActive = warningActive;
  world.runState = runState;

  return {
    outcomeClass,
    isQualifyingPeriod: isQualifying,
    qualifyingStreak,
    lossStreak,
    stagnationCounter,
    warningActive,
    runState,
    turnaroundAchieved,
    isInsolvent,
  };
}

/**
 * Executes a voluntary strategic review (accessible from period 7 onward).
 * The optional six-period reflection/review mechanism is separate from stagnation;
 * it does NOT reset the 18-period stagnation counter.
 */
export function recordVoluntaryReview(world: WorldRecord): void {
  if (world.clock.period < 7) {
    throw new RangeError(
      `Voluntary review is only available after 6 completed periods (from period 7), current period is ${world.clock.period}`,
    );
  }
  appendEvent(world, {
    type: "VOLUNTARY_REVIEW",
    data: { period: world.clock.period },
  });
}
