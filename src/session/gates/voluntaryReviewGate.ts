/**
 * Voluntary strategic review gate.
 *
 * Implements Specification section 4.2:
 * Voluntary review becomes available after 6 completed periods (from period 7 onward).
 */

import { recordVoluntaryReview as executeVoluntaryReview } from "../../rules/retail/outcomes";
import type { WorldRecord } from "../../core/world/world";
import type { SessionRecord } from "../sessionRecord";

export interface VoluntaryReviewStatus {
  isAvailable: boolean;
  message: string;
}

export function checkVoluntaryReviewAvailability(world: WorldRecord): VoluntaryReviewStatus {
  if (world.clock.period >= 7) {
    return {
      isAvailable: true,
      message: "Voluntary strategic review is available. Executing a review resets your stagnation counter.",
    };
  }

  return {
    isAvailable: false,
    message: `Voluntary review unlocks in period 7 (currently in period ${world.clock.period}).`,
  };
}

/**
 * Triggers a voluntary review: resets stagnation counter in the world and records reflection in session.
 */
export function triggerVoluntaryReview(
  world: WorldRecord,
  session: SessionRecord,
  reviewNotes: string,
): void {
  executeVoluntaryReview(world);

  session.selfAssessments.push({
    period: world.clock.period,
    type: "voluntaryReview",
    notes: reviewNotes,
    timestamp: new Date().toISOString(),
  });
}
