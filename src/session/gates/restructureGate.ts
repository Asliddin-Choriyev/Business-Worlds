/**
 * Revision Gate derivation and validation.
 *
 * Implements Specification section 4.4:
 * "A restructure requires a corresponding revision marker before the next commitment or simulation step."
 * The gate is strictly DERIVED from world.events and session.diagnosisLog (never stored in world state).
 */

import type { WorldRecord } from "../../core/world/world";
import type { SessionRecord } from "../sessionRecord";

export interface RestructureGateStatus {
  isBlocked: boolean;
  unaddressedEventId: number | null;
  message: string | null;
}

/**
 * Checks whether any RESTRUCTURED event in the world remains unaddressed in the diagnosis log.
 */
export function deriveRestructureGate(
  world: WorldRecord,
  session: SessionRecord,
): RestructureGateStatus {
  const restructureEvents = world.events.filter((e) => e.type === "RESTRUCTURED");

  for (const event of restructureEvents) {
    const addressed = session.diagnosisLog.some((d) => {
      if (typeof d === "object" && d !== null) {
        return (d as { forEvent?: unknown }).forEvent === event.id;
      }
      return false;
    });

    if (!addressed) {
      return {
        isBlocked: true,
        unaddressedEventId: event.id,
        message: `A strategic restructuring took place in period ${event.period} (Event #${event.id}). You must submit a revised diagnosis before committing further plans.`,
      };
    }
  }

  return {
    isBlocked: false,
    unaddressedEventId: null,
    message: null,
  };
}
