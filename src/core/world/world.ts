/**
 * The world record (specification v1.25, section 3.2) and the initial state
 * (section 5), for Increment 1.
 *
 * The world record is everything the engine reads or writes. It is plain
 * JSON-serialisable data. It deliberately contains NO diagnosis data and NO
 * stored "revision gate" field: the gate is derived from the event log and the
 * session record (section 4.4).
 *
 * Fields added LATER, in the increment that needs them (section 18):
 *   commitments and lead times (increment 2), competition counters for R-C2
 *   (increment 3), inventory policy and operations effects (increment 4),
 *   freeze state, "turnaround achieved" label and restructuring flags
 *   (increment 7), run and branch metadata (increment 8).
 *
 * Money is in integer cents (src/core/money.ts).
 */
import type { Scenario } from "../../content/scenario";
import { INITIAL_CLOCK, type Clock } from "../clock/clock";
import type { JsonObject } from "../json";
import type { Cents } from "../money";
import { Rng } from "../rng";

export const SCHEMA_VERSION = 1;

/**
 * PLACEHOLDER rules version. The real rules-version identifier, which must embody
 * the decided N19 and N20 values, is defined with the calibration harness in
 * increment 9 (T60 part 8). A save with a different rules version is refused
 * unless a migration exists (section 3.4, increment 8).
 */
export const RULES_VERSION = "0.1.0-increment-1";

export type RunState = "active" | "pendingDistress" | "continuedManagement" | "closedInsolvent";
export const RUN_STATES: readonly RunState[] = [
  "active",
  "pendingDistress",
  "continuedManagement",
  "closedInsolvent",
];

/** One entry of the event log. The id is assigned by the engine (appendEvent). */
export interface EventLogEntry {
  /** Deterministic sequence number: 1 for the first entry, then 2, 3, ... */
  id: number;
  /** For example "RESTRUCTURED" (section 4.4) or a scripted event. */
  type: string;
  /** The period in which the event was recorded. */
  period: number;
  data: JsonObject;
}

/** Reported results of one period. Period 0 is the starting state (section 5). */
export interface PeriodResult {
  period: number;
  orders: number;
  revenue: Cents;
  cogs: Cents;
  labour: Cents;
  delivery: Cents;
  marketing: Cents;
  otherFixed: Cents;
  carrying: Cents;
  totalCosts: Cents;
  profit: Cents;
  deliveries: number;
  capacity: number;
  overflow: number;
  /** Unrounded percentage; the UI rounds it for display. */
  onTimePercent: number;
  csat: number;
}

export interface WorldRecord {
  schemaVersion: number;
  rulesVersion: string;
  scenarioId: string;
  clock: Clock;
  runState: RunState;
  /** The complete state of the seeded random number generator (src/core/rng.ts). */
  rngState: number;
  company: { cash: Cents; fund: Cents; stockUnits: number };
  workforce: { storeStaff: number; drivers: number };
  customers: { csat: number };
  competition: { competitorStapleIndex: number; driftIndex: number };
  /** Last period's demand, used as the next forecast ("4,480 at period 1"). */
  demand: { lastDemand: number };
  history: PeriodResult[];
  /** Outcome counters and the warning state (section 4.2). */
  outcome: {
    lossStreak: number;
    qualifyingStreak: number;
    stagnationCounter: number;
    warningActive: boolean;
  };
  /** Investigation state (section 3.2). */
  investigation: {
    freeRequestsUsed: number;
    unlockedPacks: string[];
    paidPacksArriving: { packId: string; arrivesInPeriod: number }[];
  };
  events: EventLogEntry[];
}

/**
 * On-time percentage = 100 - late %, where late % = overflow / deliveries x 100
 * (section 6.2). NOTE: the operations system (increment 4) must reuse this one
 * definition rather than add a second one (section 8 of the project rules).
 */
function onTimePercent(deliveries: number, overflow: number): number {
  return deliveries === 0 ? 100 : 100 - (overflow / deliveries) * 100;
}

/** The reported results at t = 0, built from the scenario's starting data. */
export function startingResult(scenario: Scenario): PeriodResult {
  const s = scenario.start;
  const revenue = s.orders * s.price;
  const totalCosts =
    s.costs.cogs + s.costs.labour + s.costs.delivery + s.costs.marketing + s.costs.otherFixed + s.costs.carrying;
  return {
    period: 0,
    orders: s.orders,
    revenue,
    cogs: s.costs.cogs,
    labour: s.costs.labour,
    delivery: s.costs.delivery,
    marketing: s.costs.marketing,
    otherFixed: s.costs.otherFixed,
    carrying: s.costs.carrying,
    totalCosts,
    profit: revenue - totalCosts,
    deliveries: s.operations.deliveries,
    capacity: s.operations.capacity,
    overflow: s.operations.overflow,
    onTimePercent: onTimePercent(s.operations.deliveries, s.operations.overflow),
    csat: s.csat,
  };
}

/** A fresh world in its starting state: planning phase of period 1. */
export function createInitialWorld(scenario: Scenario, options: { seed: number }): WorldRecord {
  const s = scenario.start;
  return {
    schemaVersion: SCHEMA_VERSION,
    rulesVersion: RULES_VERSION,
    scenarioId: scenario.id,
    clock: { ...INITIAL_CLOCK },
    runState: "active",
    rngState: new Rng(options.seed).getState(),
    company: { cash: s.cash, fund: s.fund, stockUnits: s.stockUnits },
    workforce: { storeStaff: s.workforce.storeStaff, drivers: s.workforce.drivers },
    customers: { csat: s.csat },
    competition: { competitorStapleIndex: s.competitor.stapleIndex, driftIndex: s.driftIndex },
    demand: { lastDemand: s.orders },
    history: [startingResult(scenario)],
    outcome: { lossStreak: 0, qualifyingStreak: 0, stagnationCounter: 0, warningActive: false },
    investigation: { freeRequestsUsed: 0, unlockedPacks: [], paidPacksArriving: [] },
    events: [],
  };
}

/**
 * Append an entry to the event log. The ENGINE assigns the id: the next
 * sequence number (1, 2, 3, ...). Callers cannot choose an id. Like the engine
 * commands of section 6.6, this changes the world in place.
 */
export function appendEvent(
  world: WorldRecord,
  input: { type: string; data?: JsonObject },
): EventLogEntry {
  if (typeof input.type !== "string" || input.type.trim() === "") {
    throw new RangeError("an event needs a non-empty type");
  }
  const last = world.events[world.events.length - 1];
  const entry: EventLogEntry = {
    id: last === undefined ? 1 : last.id + 1,
    type: input.type,
    period: world.clock.period,
    data: input.data ?? {},
  };
  world.events.push(entry);
  return entry;
}
