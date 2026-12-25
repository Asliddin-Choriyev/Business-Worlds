/**
 * Scenario content loader (specification v1.25, sections 4.1 and 5).
 *
 * The scenario file holds the starting data of The Turnaround Challenge. Money is
 * written in currency units (CU) with at most 2 decimals and is converted here
 * to integer cents. The loader validates the shape strictly and checks that the
 * starting data reconcile with each other (for example labour = headcount x pay).
 * These are consistency checks on the DATA, not the simulation rules; the
 * simulation rules live in the engine (later increments).
 *
 * All values are provisional design assumptions (PDA), not real-world research.
 */
import {
  ValidationError,
  expectExactObject,
  expectInteger,
  expectNumber,
  expectOneOf,
  expectString,
} from "../core/guards";
import { centsTimesRate, roundHalfUp, toCents, type Cents } from "../core/money";

export interface Scenario {
  readonly formatVersion: 1;
  readonly id: string;
  readonly title: string;
  readonly companyName: string;
  readonly currency: "CU";
  readonly brief: string;
  /** Display-only history (specification section 5: previous-month figures). */
  readonly previousMonth: {
    readonly orders: number;
    readonly price: Cents;
    readonly cogs: Cents;
    readonly unitCost: Cents;
    readonly labour: Cents;
    readonly delivery: Cents;
    readonly marketing: Cents;
    readonly other: Cents;
  };
  /** The starting state, t = 0 (specification section 5). */
  readonly start: {
    readonly orders: number;
    readonly price: Cents;
    readonly unitCost: Cents;
    readonly costs: {
      readonly cogs: Cents;
      readonly labour: Cents;
      readonly delivery: Cents;
      readonly marketing: Cents;
      readonly otherFixed: Cents;
      readonly carrying: Cents;
    };
    readonly operations: {
      readonly deliveryShare: number;
      readonly deliveries: number;
      readonly capacity: number;
      readonly overflow: number;
      readonly fixedFleetCost: Cents;
      readonly costPerOverflowDelivery: Cents;
    };
    readonly workforce: {
      readonly storeStaff: number;
      readonly drivers: number;
      readonly labourPerHead: Cents;
    };
    readonly stockUnits: number;
    readonly carryingRate: number;
    readonly cash: Cents;
    readonly fund: Cents;
    readonly csat: number;
    readonly previousCsat: number;
    readonly competitor: { readonly stores: number; readonly stapleIndex: number };
    readonly ourStapleIndex: number;
    readonly stapleShareOfRevenue: number;
    readonly driftIndex: number;
  };
}

/** Currency units -> integer cents; rejects more than 2 decimal places. */
export function cuToCents(value: unknown, path: string): Cents {
  const n = expectNumber(value, path);
  const cents = toCents(n);
  if (Math.abs(n * 100 - cents) > 1e-6) {
    throw new ValidationError(path, `has more than 2 decimal places (${n})`);
  }
  return cents;
}

function share(value: unknown, path: string): number {
  const n = expectNumber(value, path);
  if (n < 0 || n > 1) throw new ValidationError(path, `must be between 0 and 1, got ${n}`);
  return n;
}

function positive(value: unknown, path: string): number {
  const n = expectNumber(value, path);
  if (n <= 0) throw new ValidationError(path, `must be above 0, got ${n}`);
  return n;
}

function mustEqual(actual: number, expected: number, path: string, what: string): void {
  if (actual !== expected) {
    throw new ValidationError(path, `${what}: expected ${expected} cents/units but found ${actual}`);
  }
}

export function loadScenario(raw: unknown): Scenario {
  const root = expectExactObject(raw, "scenario", [
    "formatVersion", "id", "title", "companyName", "currency", "brief", "previousMonth", "start",
  ]);
  if (root["formatVersion"] !== 1) {
    throw new ValidationError("scenario.formatVersion", "must be 1");
  }

  const pmRaw = expectExactObject(root["previousMonth"], "scenario.previousMonth", [
    "orders", "price", "cogs", "unitCost", "labour", "delivery", "marketing", "other",
  ]);
  const previousMonth = {
    orders: expectInteger(pmRaw["orders"], "scenario.previousMonth.orders", 1),
    price: cuToCents(pmRaw["price"], "scenario.previousMonth.price"),
    cogs: cuToCents(pmRaw["cogs"], "scenario.previousMonth.cogs"),
    unitCost: cuToCents(pmRaw["unitCost"], "scenario.previousMonth.unitCost"),
    labour: cuToCents(pmRaw["labour"], "scenario.previousMonth.labour"),
    delivery: cuToCents(pmRaw["delivery"], "scenario.previousMonth.delivery"),
    marketing: cuToCents(pmRaw["marketing"], "scenario.previousMonth.marketing"),
    other: cuToCents(pmRaw["other"], "scenario.previousMonth.other"),
  };
  mustEqual(
    previousMonth.cogs,
    previousMonth.orders * previousMonth.unitCost,
    "scenario.previousMonth.cogs",
    "previous cost of goods must equal orders x unit cost",
  );

  const s = expectExactObject(root["start"], "scenario.start", [
    "orders", "price", "unitCost", "costs", "operations", "workforce", "stockUnits",
    "carryingRate", "cash", "fund", "csat", "previousCsat", "competitor", "ourStapleIndex",
    "stapleShareOfRevenue", "driftIndex",
  ]);
  const c = expectExactObject(s["costs"], "scenario.start.costs", [
    "cogs", "labour", "delivery", "marketing", "otherFixed", "carrying",
  ]);
  const o = expectExactObject(s["operations"], "scenario.start.operations", [
    "deliveryShare", "deliveries", "capacity", "overflow", "fixedFleetCost",
    "costPerOverflowDelivery",
  ]);
  const w = expectExactObject(s["workforce"], "scenario.start.workforce", [
    "storeStaff", "drivers", "labourPerHead",
  ]);
  const comp = expectExactObject(s["competitor"], "scenario.start.competitor", [
    "stores", "stapleIndex",
  ]);

  const start = {
    orders: expectInteger(s["orders"], "scenario.start.orders", 1),
    price: cuToCents(s["price"], "scenario.start.price"),
    unitCost: cuToCents(s["unitCost"], "scenario.start.unitCost"),
    costs: {
      cogs: cuToCents(c["cogs"], "scenario.start.costs.cogs"),
      labour: cuToCents(c["labour"], "scenario.start.costs.labour"),
      delivery: cuToCents(c["delivery"], "scenario.start.costs.delivery"),
      marketing: cuToCents(c["marketing"], "scenario.start.costs.marketing"),
      otherFixed: cuToCents(c["otherFixed"], "scenario.start.costs.otherFixed"),
      carrying: cuToCents(c["carrying"], "scenario.start.costs.carrying"),
    },
    operations: {
      deliveryShare: share(o["deliveryShare"], "scenario.start.operations.deliveryShare"),
      deliveries: expectInteger(o["deliveries"], "scenario.start.operations.deliveries", 0),
      capacity: expectInteger(o["capacity"], "scenario.start.operations.capacity", 0),
      overflow: expectInteger(o["overflow"], "scenario.start.operations.overflow", 0),
      fixedFleetCost: cuToCents(o["fixedFleetCost"], "scenario.start.operations.fixedFleetCost"),
      costPerOverflowDelivery: cuToCents(
        o["costPerOverflowDelivery"],
        "scenario.start.operations.costPerOverflowDelivery",
      ),
    },
    workforce: {
      storeStaff: expectInteger(w["storeStaff"], "scenario.start.workforce.storeStaff", 0),
      drivers: expectInteger(w["drivers"], "scenario.start.workforce.drivers", 0),
      labourPerHead: cuToCents(w["labourPerHead"], "scenario.start.workforce.labourPerHead"),
    },
    stockUnits: expectInteger(s["stockUnits"], "scenario.start.stockUnits", 0),
    carryingRate: share(s["carryingRate"], "scenario.start.carryingRate"),
    cash: cuToCents(s["cash"], "scenario.start.cash"),
    fund: cuToCents(s["fund"], "scenario.start.fund"),
    csat: expectNumber(s["csat"], "scenario.start.csat"),
    previousCsat: expectNumber(s["previousCsat"], "scenario.start.previousCsat"),
    competitor: {
      stores: expectInteger(comp["stores"], "scenario.start.competitor.stores", 0),
      stapleIndex: positive(comp["stapleIndex"], "scenario.start.competitor.stapleIndex"),
    },
    ourStapleIndex: positive(s["ourStapleIndex"], "scenario.start.ourStapleIndex"),
    stapleShareOfRevenue: share(s["stapleShareOfRevenue"], "scenario.start.stapleShareOfRevenue"),
    driftIndex: positive(s["driftIndex"], "scenario.start.driftIndex"),
  };

  for (const [name, v] of [["csat", start.csat], ["previousCsat", start.previousCsat]] as const) {
    if (v < 0 || v > 100) throw new ValidationError(`scenario.start.${name}`, "must be 0 to 100");
  }

  // Reconciliation of the starting data (data consistency, not simulation rules).
  mustEqual(start.costs.cogs, start.orders * start.unitCost, "scenario.start.costs.cogs",
    "cost of goods must equal orders x unit cost");
  mustEqual(start.costs.labour,
    (start.workforce.storeStaff + start.workforce.drivers) * start.workforce.labourPerHead,
    "scenario.start.costs.labour", "labour must equal headcount x pay per head");
  mustEqual(start.costs.delivery,
    start.operations.fixedFleetCost + start.operations.overflow * start.operations.costPerOverflowDelivery,
    "scenario.start.costs.delivery", "delivery cost must equal fixed fleet + overflow x rate");
  mustEqual(start.costs.carrying,
    centsTimesRate(start.stockUnits * start.unitCost, start.carryingRate),
    "scenario.start.costs.carrying", "carrying cost must equal stock value x carrying rate");
  mustEqual(start.operations.deliveries,
    roundHalfUp(start.operations.deliveryShare * start.orders),
    "scenario.start.operations.deliveries", "deliveries must equal delivery share x orders");
  mustEqual(start.operations.overflow,
    Math.max(0, start.operations.deliveries - start.operations.capacity),
    "scenario.start.operations.overflow", "overflow must equal deliveries above capacity");

  return {
    formatVersion: 1,
    id: expectString(root["id"], "scenario.id", true),
    title: expectString(root["title"], "scenario.title", true),
    companyName: expectString(root["companyName"], "scenario.companyName", true),
    currency: expectOneOf(root["currency"], "scenario.currency", ["CU"] as const),
    brief: expectString(root["brief"], "scenario.brief", true),
    previousMonth,
    start,
  };
}
