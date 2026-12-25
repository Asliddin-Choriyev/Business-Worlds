/**
 * Event generation and scripted disruptions.
 *
 * Implements deterministic scripted events for GreenBasket Turnaround Challenge.
 */

import { appendEvent, type EventLogEntry, type WorldRecord } from "../../core/world/world";

export interface ScriptedEventDef {
  period: number;
  type: string;
  data: Record<string, string | number | boolean>;
  message: string;
}

export const SCRIPTED_EVENTS: readonly ScriptedEventDef[] = [
  {
    period: 2,
    type: "E1-NOTICE",
    data: { factor: 1.05 },
    message: "Competitor Notice: Discount rival launches staple price promotion across regional stores.",
  },
  {
    period: 4,
    type: "SUPPLY-DISRUPTION",
    data: { surchargePercent: 3.5 },
    message: "Supplier Advisory: Regional transportation strike increases wholesale purchasing costs temporarily.",
  },
  {
    period: 6,
    type: "VOLUNTARY-REVIEW-NOTICE",
    data: { eligiblePeriod: 7 },
    message: "Board Advisory: GreenBasket Board of Directors opens voluntary strategic review from period 7.",
  },
  {
    period: 8,
    type: "MARKET-EXPANSION",
    data: { competitorStores: 4 },
    message: "Market Intelligence: Discount competitor opens a 4th retail store in the northern district.",
  },
];

/**
 * Checks for and applies any scripted events for the current operating period.
 */
export function processScriptedEvents(world: WorldRecord, eventsEnabled: boolean = true): EventLogEntry[] {
  if (!eventsEnabled) {
    return [];
  }
  const triggered: EventLogEntry[] = [];
  const currentPeriod = world.clock.period;

  for (const def of SCRIPTED_EVENTS) {
    if (def.period === currentPeriod) {
      // Check if this event was already appended
      const exists = world.events.some((e) => e.period === currentPeriod && e.type === def.type);
      if (!exists) {
        const entry = appendEvent(world, {
          type: def.type,
          data: { ...def.data, message: def.message },
        });
        triggered.push(entry);

        // Apply domain state consequence
        if (def.type === "E1-NOTICE") {
          world.competition.driftIndex = Number((world.competition.driftIndex * 0.95).toFixed(4));
        } else if (def.type === "MARKET-EXPANSION") {
          world.competition.driftIndex = Number((world.competition.driftIndex * 0.92).toFixed(4));
        }
      }
    }
  }

  return triggered;
}
