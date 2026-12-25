/**
 * Clock and phases (specification v1.25, section 3.1 and section 3.3 rule 4).
 *
 * Each period has two phases. The phase graph is
 *   (t, planning) --commit--> (t, operating) --step--> (t+1, planning)
 *
 * The phase marker is the "exactly-once guard": after a step the phase is
 * planning(t+1), so a second step for period t is impossible, and a commit is
 * only possible while the phase is planning.
 */

export type Phase = "planning" | "operating";

export interface Clock {
  readonly period: number;
  readonly phase: Phase;
}

/** The first period, in its planning phase. */
export const INITIAL_CLOCK: Clock = { period: 1, phase: "planning" };

export class ClockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ClockError";
  }
}

/** The clock after a plan is committed: planning(t) becomes operating(t). */
export function clockAfterCommit(clock: Clock): Clock {
  if (clock.phase !== "planning") {
    throw new ClockError(
      `cannot commit in period ${clock.period}: the phase is ${clock.phase}, not planning`,
    );
  }
  return { period: clock.period, phase: "operating" };
}

/** The clock after the operating step: operating(t) becomes planning(t+1). */
export function clockAfterStep(clock: Clock): Clock {
  if (clock.phase !== "operating") {
    throw new ClockError(
      `cannot step in period ${clock.period}: the phase is ${clock.phase}, not operating`,
    );
  }
  return { period: clock.period + 1, phase: "planning" };
}
