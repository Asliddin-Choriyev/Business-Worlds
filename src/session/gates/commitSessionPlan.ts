/**
 * Session Plan Commitment Controller.
 *
 * Enforces the Revision Gate and validates student plan submissions at the session layer
 * before calling the core engine.
 */

import { commitDecisions } from "../../core/engine";
import type { DecisionPlan } from "../../rules/retail/decisions";
import { ClockError } from "../../core/clock/clock";
import type { WorldRecord } from "../../core/world/world";
import type { SessionRecord } from "../sessionRecord";
import { deriveRestructureGate } from "./restructureGate";

export class GateBlockedError extends Error {
  readonly eventId: number;
  constructor(eventId: number, message: string) {
    super(message);
    this.name = "GateBlockedError";
    this.eventId = eventId;
  }
}

/**
 * Commits a student decision plan through the session layer.
 * Strictly verifies that no unaddressed restructuring revision gate is pending.
 */
export function commitSessionPlan(
  world: WorldRecord,
  session: SessionRecord,
  plan: DecisionPlan,
  rationale: string,
  citedPacks: string[] = [],
): void {
  // 1. Verify Revision Gate
  const gate = deriveRestructureGate(world, session);
  if (gate.isBlocked && gate.unaddressedEventId !== null) {
    throw new GateBlockedError(gate.unaddressedEventId, gate.message || "Revision gate active");
  }

  // 2. Commit in engine (updates clock: planning -> operating)
  commitDecisions(world, plan);

  // 3. Record in session decision history
  session.decisionHistory.push({
    period: world.clock.period,
    plan: plan as any,
    rationale,
    citedPacks,
    timestamp: new Date().toISOString(),
  });
}
