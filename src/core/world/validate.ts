/**
 * Validation of an untrusted world record (for example one read from a save).
 *
 * Checks the exact set of fields (so an unexpected field, such as a stored
 * "gate" flag, is an error), the type and range of every value, and the
 * record's internal consistency:
 *   - event ids are the sequence 1, 2, 3, ... in order;
 *   - the history covers periods 0 to (current period - 1) without gaps;
 *   - each period result satisfies the accounting identities.
 */
import {
  ValidationError,
  expectArray,
  expectBoolean,
  expectExactObject,
  expectInteger,
  expectJsonObject,
  expectNumber,
  expectOneOf,
  expectString,
} from "../guards";
import {
  RUN_STATES,
  SCHEMA_VERSION,
  type EventLogEntry,
  type PeriodResult,
  type WorldRecord,
} from "./world";

const UINT32_MAX = 0xffffffff;

function percent(value: unknown, path: string): number {
  const n = expectNumber(value, path);
  if (n < 0 || n > 100) throw new ValidationError(path, `must be between 0 and 100, got ${n}`);
  return n;
}

function parsePeriodResult(value: unknown, path: string): PeriodResult {
  const o = expectExactObject(value, path, [
    "period", "orders", "revenue", "cogs", "labour", "delivery", "marketing", "otherFixed",
    "carrying", "totalCosts", "profit", "deliveries", "capacity", "overflow", "onTimePercent", "csat",
  ]);
  const r: PeriodResult = {
    period: expectInteger(o["period"], `${path}.period`, 0),
    orders: expectInteger(o["orders"], `${path}.orders`, 0),
    revenue: expectInteger(o["revenue"], `${path}.revenue`),
    cogs: expectInteger(o["cogs"], `${path}.cogs`),
    labour: expectInteger(o["labour"], `${path}.labour`),
    delivery: expectInteger(o["delivery"], `${path}.delivery`),
    marketing: expectInteger(o["marketing"], `${path}.marketing`),
    otherFixed: expectInteger(o["otherFixed"], `${path}.otherFixed`),
    carrying: expectInteger(o["carrying"], `${path}.carrying`),
    totalCosts: expectInteger(o["totalCosts"], `${path}.totalCosts`),
    profit: expectInteger(o["profit"], `${path}.profit`),
    deliveries: expectInteger(o["deliveries"], `${path}.deliveries`, 0),
    capacity: expectInteger(o["capacity"], `${path}.capacity`, 0),
    overflow: expectInteger(o["overflow"], `${path}.overflow`, 0),
    onTimePercent: percent(o["onTimePercent"], `${path}.onTimePercent`),
    csat: percent(o["csat"], `${path}.csat`),
  };
  const costs = r.cogs + r.labour + r.delivery + r.marketing + r.otherFixed + r.carrying;
  if (r.totalCosts !== costs) {
    throw new ValidationError(`${path}.totalCosts`, `must equal the sum of the cost lines (${costs}), got ${r.totalCosts}`);
  }
  if (r.profit !== r.revenue - r.totalCosts) {
    throw new ValidationError(`${path}.profit`, `must equal revenue minus total costs (${r.revenue - r.totalCosts}), got ${r.profit}`);
  }
  return r;
}

function parseEvent(value: unknown, path: string): EventLogEntry {
  const o = expectExactObject(value, path, ["id", "type", "period", "data"]);
  return {
    id: expectInteger(o["id"], `${path}.id`, 1),
    type: expectString(o["type"], `${path}.type`, true),
    period: expectInteger(o["period"], `${path}.period`, 1),
    data: expectJsonObject(o["data"], `${path}.data`),
  };
}

export function parseWorldRecord(value: unknown, path = "world"): WorldRecord {
  const w = expectExactObject(value, path, [
    "schemaVersion", "rulesVersion", "scenarioId", "clock", "runState", "rngState", "company",
    "workforce", "customers", "competition", "demand", "history", "outcome", "investigation", "events",
  ]);

  const schemaVersion = expectInteger(w["schemaVersion"], `${path}.schemaVersion`);
  if (schemaVersion !== SCHEMA_VERSION) {
    throw new ValidationError(`${path}.schemaVersion`, `this build supports version ${SCHEMA_VERSION} only, got ${schemaVersion}`);
  }

  const clock = expectExactObject(w["clock"], `${path}.clock`, ["period", "phase"]);
  const company = expectExactObject(w["company"], `${path}.company`, ["cash", "fund", "stockUnits"]);
  const workforce = expectExactObject(w["workforce"], `${path}.workforce`, ["storeStaff", "drivers"]);
  const customers = expectExactObject(w["customers"], `${path}.customers`, ["csat"]);
  const competition = expectExactObject(w["competition"], `${path}.competition`, ["competitorStapleIndex", "driftIndex"]);
  const demand = expectExactObject(w["demand"], `${path}.demand`, ["lastDemand"]);
  const outcome = expectExactObject(w["outcome"], `${path}.outcome`, ["lossStreak", "qualifyingStreak", "stagnationCounter", "warningActive"]);
  const inv = expectExactObject(w["investigation"], `${path}.investigation`, ["freeRequestsUsed", "unlockedPacks", "paidPacksArriving"]);

  const period = expectInteger(clock["period"], `${path}.clock.period`, 1);
  const phase = expectOneOf(clock["phase"], `${path}.clock.phase`, ["planning", "operating"] as const);

  const competitorStapleIndex = expectNumber(competition["competitorStapleIndex"], `${path}.competition.competitorStapleIndex`);
  const driftIndex = expectNumber(competition["driftIndex"], `${path}.competition.driftIndex`);
  if (competitorStapleIndex <= 0) throw new ValidationError(`${path}.competition.competitorStapleIndex`, "must be above 0");
  if (driftIndex <= 0) throw new ValidationError(`${path}.competition.driftIndex`, "must be above 0");

  const history = expectArray(w["history"], `${path}.history`).map((r, i) => parsePeriodResult(r, `${path}.history[${i}]`));
  if (history.length === 0) throw new ValidationError(`${path}.history`, "must contain at least the starting result (period 0)");
  history.forEach((r, i) => {
    if (r.period !== i) throw new ValidationError(`${path}.history[${i}].period`, `must be ${i}, got ${r.period}`);
  });
  if (history.length !== period) {
    throw new ValidationError(`${path}.history`, `at clock period ${period} the history must cover periods 0 to ${period - 1}, found ${history.length} entries`);
  }

  const unlockedPacks = expectArray(inv["unlockedPacks"], `${path}.investigation.unlockedPacks`).map((p, i) =>
    expectString(p, `${path}.investigation.unlockedPacks[${i}]`, true),
  );
  if (new Set(unlockedPacks).size !== unlockedPacks.length) {
    throw new ValidationError(`${path}.investigation.unlockedPacks`, "must not contain duplicates");
  }
  const paidPacksArriving = expectArray(inv["paidPacksArriving"], `${path}.investigation.paidPacksArriving`).map((p, i) => {
    const pp = `${path}.investigation.paidPacksArriving[${i}]`;
    const o = expectExactObject(p, pp, ["packId", "arrivesInPeriod"]);
    return { packId: expectString(o["packId"], `${pp}.packId`, true), arrivesInPeriod: expectInteger(o["arrivesInPeriod"], `${pp}.arrivesInPeriod`, 1) };
  });

  const events = expectArray(w["events"], `${path}.events`).map((e, i) => parseEvent(e, `${path}.events[${i}]`));
  events.forEach((e, i) => {
    if (e.id !== i + 1) throw new ValidationError(`${path}.events[${i}].id`, `event ids must be 1, 2, 3, ... in order; expected ${i + 1}, got ${e.id}`);
    if (e.period > period) throw new ValidationError(`${path}.events[${i}].period`, `an event cannot be from a future period (${e.period} > ${period})`);
    const prev = events[i - 1];
    if (prev !== undefined && e.period < prev.period) {
      throw new ValidationError(`${path}.events[${i}].period`, "event periods must not go backwards");
    }
  });

  return {
    schemaVersion,
    rulesVersion: expectString(w["rulesVersion"], `${path}.rulesVersion`, true),
    scenarioId: expectString(w["scenarioId"], `${path}.scenarioId`, true),
    clock: { period, phase },
    runState: expectOneOf(w["runState"], `${path}.runState`, RUN_STATES),
    rngState: expectInteger(w["rngState"], `${path}.rngState`, 0, UINT32_MAX),
    company: {
      cash: expectInteger(company["cash"], `${path}.company.cash`),
      fund: expectInteger(company["fund"], `${path}.company.fund`, 0),
      stockUnits: expectInteger(company["stockUnits"], `${path}.company.stockUnits`, 0),
    },
    workforce: {
      storeStaff: expectInteger(workforce["storeStaff"], `${path}.workforce.storeStaff`, 0),
      drivers: expectInteger(workforce["drivers"], `${path}.workforce.drivers`, 0),
    },
    customers: { csat: percent(customers["csat"], `${path}.customers.csat`) },
    competition: { competitorStapleIndex, driftIndex },
    demand: { lastDemand: expectInteger(demand["lastDemand"], `${path}.demand.lastDemand`, 0) },
    history,
    outcome: {
      lossStreak: expectInteger(outcome["lossStreak"], `${path}.outcome.lossStreak`, 0),
      qualifyingStreak: expectInteger(outcome["qualifyingStreak"], `${path}.outcome.qualifyingStreak`, 0),
      stagnationCounter: expectInteger(outcome["stagnationCounter"], `${path}.outcome.stagnationCounter`, 0),
      warningActive: expectBoolean(outcome["warningActive"], `${path}.outcome.warningActive`),
    },
    investigation: {
      freeRequestsUsed: expectInteger(inv["freeRequestsUsed"], `${path}.investigation.freeRequestsUsed`, 0),
      unlockedPacks,
      paidPacksArriving,
    },
    events,
  };
}
