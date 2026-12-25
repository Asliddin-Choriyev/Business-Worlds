/**
 * Evidence content loader (specification v1.25, section 8; test T52).
 *
 * Evidence packs are what the student can investigate: six free packs (EP1 to
 * EP6) and three paid packs. This loader validates the content file strictly and
 * RECONCILES every evidence number with the scenario data (the "source"), so a
 * wrong figure, a wrong total or a missing required note fails at load time.
 *
 * Evidence is LEARNING CONTENT. The simulation engine (src/core) never imports
 * it and never reads it (checked by a test).
 */
import {
  ValidationError,
  expectArray,
  expectBoolean,
  expectExactObject,
  expectInteger,
  expectNumber,
  expectOneOf,
  expectString,
} from "../core/guards";
import { roundHalfUp, type Cents } from "../core/money";
import { cuToCents, type Scenario } from "./scenario";

/** EP3 must carry this label and this note (specification section 8). */
export const EP3_LABEL = "Historical snapshot at t=0";
export const EP3_NOTE =
  "These categories are historical. The simulation models only lateness-related complaints, as a total, using a simplified formula. It does not model the other categories, so you cannot test a recommendation about them here.";

/** EP1 must carry a note saying that the displayed components are rounded. */
export const EP1_ROUNDING_PHRASE = "rounded and may not add exactly";

export type CostLineKey = "purchasing" | "labour" | "delivery" | "marketing" | "other";

export interface CostTrendLine {
  readonly key: CostLineKey;
  readonly label: string;
  readonly previous: Cents;
  readonly current: Cents;
  readonly previousPct: number;
  readonly currentPct: number;
  readonly shiftPpDisplayed: number;
}

interface PackBase {
  readonly id: string;
  readonly kind: "free" | "paid";
  readonly title: string;
  readonly summary: string;
}

export interface CostTrendPack extends PackBase {
  readonly type: "costTrend";
  readonly data: {
    readonly lines: readonly CostTrendLine[];
    readonly total: {
      readonly previous: Cents;
      readonly current: Cents;
      readonly previousPct: number;
      readonly currentPct: number;
      readonly shiftPpDisplayed: number;
    };
    readonly otherSplit: { readonly fixed: Cents; readonly carrying: Cents };
    readonly roundingNote: string;
  };
}

export interface DeliveryLogsPack extends PackBase {
  readonly type: "deliveryLogs";
  readonly data: {
    readonly deliveries: number;
    readonly capacity: number;
    readonly overflow: number;
    readonly onTimePercentDisplayed: number;
    readonly deliveryCost: { readonly previous: Cents; readonly current: Cents };
    readonly fixedFleetCost: Cents;
    readonly costPerOverflowDelivery: Cents;
  };
}

export interface ComplaintLogPack extends PackBase {
  readonly type: "complaintLog";
  readonly data: {
    readonly label: string;
    readonly categories: readonly { readonly key: string; readonly label: string; readonly count: number }[];
    readonly total: number;
    readonly previousTotal: number;
    readonly note: string;
  };
}

export interface CompetitorInfoPack extends PackBase {
  readonly type: "competitorInfo";
  readonly data: {
    readonly stores: number;
    readonly stapleIndex: number;
    readonly staplesCheaperAboutPct: number;
    readonly range: string;
    readonly offersDelivery: boolean;
  };
}

export interface SalesMixPack extends PackBase {
  readonly type: "salesMix";
  readonly data: {
    readonly staplesShareOfRevenue: number;
    readonly elasticity: {
      readonly estimate: number;
      readonly low: number;
      readonly high: number;
      readonly uncertain: true;
    };
  };
}

export interface StaffingPack extends PackBase {
  readonly type: "staffing";
  readonly data: { readonly labourPerOrder: { readonly previous: number; readonly current: number } };
}

export interface CustomerSurveyPack extends PackBase {
  readonly type: "customerSurvey";
  readonly data: {
    readonly cost: Cents;
    readonly leadTimePeriods: number;
    readonly shares: { readonly reliability: number; readonly price: number; readonly range: number };
  };
}

export interface MysteryShoppingPack extends PackBase {
  readonly type: "mysteryShopping";
  readonly data: { readonly cost: Cents; readonly leadTimePeriods: number; readonly finding: string };
}

export interface PriceTestPack extends PackBase {
  readonly type: "priceTest";
  readonly data: {
    readonly cost: Cents;
    readonly leadTimePeriods: number;
    readonly elasticity: { readonly estimate: number; readonly plusMinus: number };
  };
}

export type EvidencePack =
  | CostTrendPack
  | DeliveryLogsPack
  | ComplaintLogPack
  | CompetitorInfoPack
  | SalesMixPack
  | StaffingPack
  | CustomerSurveyPack
  | MysteryShoppingPack
  | PriceTestPack;

export interface EvidenceCatalogue {
  readonly packs: readonly EvidencePack[];
}

/** The packs every catalogue must contain, with their required kind. */
export const REQUIRED_PACKS: readonly { id: string; kind: "free" | "paid" }[] = [
  { id: "EP1", kind: "free" },
  { id: "EP2", kind: "free" },
  { id: "EP3", kind: "free" },
  { id: "EP4", kind: "free" },
  { id: "EP5", kind: "free" },
  { id: "EP6", kind: "free" },
  { id: "PAID-SURVEY", kind: "paid" },
  { id: "PAID-MYSTERY", kind: "paid" },
  { id: "PAID-PRICE", kind: "paid" },
];

const EPS = 1e-9;

function round2(x: number): number {
  return roundHalfUp(x * 100) / 100;
}

function matches(actual: number, expected: number, path: string, what: string): void {
  if (Math.abs(actual - expected) > EPS) {
    throw new ValidationError(path, `${what}: the file says ${actual} but the source gives ${expected}`);
  }
}

function pct(amount: Cents, revenue: Cents): number {
  return (amount / revenue) * 100;
}

function parseCostTrend(data: unknown, path: string, sc: Scenario): CostTrendPack["data"] {
  const d = expectExactObject(data, path, ["lines", "total", "otherSplit", "roundingNote"]);
  const rawLines = expectArray(d["lines"], `${path}.lines`);
  const keys: CostLineKey[] = ["purchasing", "labour", "delivery", "marketing", "other"];
  if (rawLines.length !== keys.length) {
    throw new ValidationError(`${path}.lines`, `must have exactly ${keys.length} lines`);
  }

  const pm = sc.previousMonth;
  const st = sc.start;
  const revPrev = pm.orders * pm.price;
  const revCur = st.orders * st.price;
  const source: Record<CostLineKey, { previous: Cents; current: Cents }> = {
    purchasing: { previous: pm.cogs, current: st.costs.cogs },
    labour: { previous: pm.labour, current: st.costs.labour },
    delivery: { previous: pm.delivery, current: st.costs.delivery },
    marketing: { previous: pm.marketing, current: st.costs.marketing },
    other: { previous: pm.other, current: st.costs.otherFixed + st.costs.carrying },
  };

  let unroundedShiftSum = 0;
  const lines: CostTrendLine[] = rawLines.map((raw, i) => {
    const p = `${path}.lines[${i}]`;
    const l = expectExactObject(raw, p, ["key", "label", "previous", "current", "previousPct", "currentPct", "shiftPpDisplayed"]);
    const key = expectOneOf(l["key"], `${p}.key`, keys);
    if (key !== keys[i]) throw new ValidationError(`${p}.key`, `expected "${keys[i]}" in this position`);
    const line: CostTrendLine = {
      key,
      label: expectString(l["label"], `${p}.label`, true),
      previous: cuToCents(l["previous"], `${p}.previous`),
      current: cuToCents(l["current"], `${p}.current`),
      previousPct: expectNumber(l["previousPct"], `${p}.previousPct`),
      currentPct: expectNumber(l["currentPct"], `${p}.currentPct`),
      shiftPpDisplayed: expectNumber(l["shiftPpDisplayed"], `${p}.shiftPpDisplayed`),
    };
    const src = source[key];
    matches(line.previous, src.previous, `${p}.previous`, "previous amount (cents)");
    matches(line.current, src.current, `${p}.current`, "current amount (cents)");
    const prevPctExact = pct(src.previous, revPrev);
    const curPctExact = pct(src.current, revCur);
    matches(line.previousPct, round2(prevPctExact), `${p}.previousPct`, "previous % of revenue");
    matches(line.currentPct, round2(curPctExact), `${p}.currentPct`, "current % of revenue");
    matches(line.shiftPpDisplayed, round2(curPctExact - prevPctExact), `${p}.shiftPpDisplayed`, "shift in percentage points");
    unroundedShiftSum += curPctExact - prevPctExact;
    return line;
  });

  const t = expectExactObject(d["total"], `${path}.total`, ["previous", "current", "previousPct", "currentPct", "shiftPpDisplayed"]);
  const total = {
    previous: cuToCents(t["previous"], `${path}.total.previous`),
    current: cuToCents(t["current"], `${path}.total.current`),
    previousPct: expectNumber(t["previousPct"], `${path}.total.previousPct`),
    currentPct: expectNumber(t["currentPct"], `${path}.total.currentPct`),
    shiftPpDisplayed: expectNumber(t["shiftPpDisplayed"], `${path}.total.shiftPpDisplayed`),
  };
  const totalPrev = pm.cogs + pm.labour + pm.delivery + pm.marketing + pm.other;
  const totalCur = st.costs.cogs + st.costs.labour + st.costs.delivery + st.costs.marketing + st.costs.otherFixed + st.costs.carrying;
  matches(total.previous, totalPrev, `${path}.total.previous`, "previous total costs (cents)");
  matches(total.current, totalCur, `${path}.total.current`, "current total costs (cents)");
  const totalPrevPct = pct(totalPrev, revPrev);
  const totalCurPct = pct(totalCur, revCur);
  matches(total.previousPct, round2(totalPrevPct), `${path}.total.previousPct`, "previous total %");
  matches(total.currentPct, round2(totalCurPct), `${path}.total.currentPct`, "current total %");
  // The total shift is computed from the UNROUNDED components, then rounded once.
  matches(total.shiftPpDisplayed, round2(totalCurPct - totalPrevPct), `${path}.total.shiftPpDisplayed`, "total shift");
  matches(unroundedShiftSum, totalCurPct - totalPrevPct, path, "the unrounded component shifts must add up to the total shift");

  const split = expectExactObject(d["otherSplit"], `${path}.otherSplit`, ["fixed", "carrying"]);
  const otherSplit = {
    fixed: cuToCents(split["fixed"], `${path}.otherSplit.fixed`),
    carrying: cuToCents(split["carrying"], `${path}.otherSplit.carrying`),
  };
  matches(otherSplit.fixed, st.costs.otherFixed, `${path}.otherSplit.fixed`, "fixed part of Other (cents)");
  matches(otherSplit.carrying, st.costs.carrying, `${path}.otherSplit.carrying`, "carrying part of Other (cents)");

  const roundingNote = expectString(d["roundingNote"], `${path}.roundingNote`, true);
  if (!roundingNote.toLowerCase().includes(EP1_ROUNDING_PHRASE)) {
    throw new ValidationError(`${path}.roundingNote`, `must say that components are "${EP1_ROUNDING_PHRASE}"`);
  }
  return { lines, total, otherSplit, roundingNote };
}

function parseDeliveryLogs(data: unknown, path: string, sc: Scenario): DeliveryLogsPack["data"] {
  const d = expectExactObject(data, path, ["deliveries", "capacity", "overflow", "onTimePercentDisplayed", "deliveryCost", "fixedFleetCost", "costPerOverflowDelivery"]);
  const dc = expectExactObject(d["deliveryCost"], `${path}.deliveryCost`, ["previous", "current"]);
  const out = {
    deliveries: expectInteger(d["deliveries"], `${path}.deliveries`, 0),
    capacity: expectInteger(d["capacity"], `${path}.capacity`, 0),
    overflow: expectInteger(d["overflow"], `${path}.overflow`, 0),
    onTimePercentDisplayed: expectNumber(d["onTimePercentDisplayed"], `${path}.onTimePercentDisplayed`),
    deliveryCost: {
      previous: cuToCents(dc["previous"], `${path}.deliveryCost.previous`),
      current: cuToCents(dc["current"], `${path}.deliveryCost.current`),
    },
    fixedFleetCost: cuToCents(d["fixedFleetCost"], `${path}.fixedFleetCost`),
    costPerOverflowDelivery: cuToCents(d["costPerOverflowDelivery"], `${path}.costPerOverflowDelivery`),
  };
  const ops = sc.start.operations;
  matches(out.deliveries, ops.deliveries, `${path}.deliveries`, "deliveries");
  matches(out.capacity, ops.capacity, `${path}.capacity`, "capacity");
  matches(out.overflow, ops.overflow, `${path}.overflow`, "overflow");
  matches(out.fixedFleetCost, ops.fixedFleetCost, `${path}.fixedFleetCost`, "fixed fleet cost (cents)");
  matches(out.costPerOverflowDelivery, ops.costPerOverflowDelivery, `${path}.costPerOverflowDelivery`, "cost per overflow delivery (cents)");
  matches(out.deliveryCost.previous, sc.previousMonth.delivery, `${path}.deliveryCost.previous`, "previous delivery cost (cents)");
  matches(out.deliveryCost.current, sc.start.costs.delivery, `${path}.deliveryCost.current`, "current delivery cost (cents)");
  matches(out.deliveryCost.current, out.fixedFleetCost + out.overflow * out.costPerOverflowDelivery, `${path}.deliveryCost.current`, "delivery cost must equal fixed fleet + overflow x rate (cents)");
  const onTime = 100 - (out.overflow / out.deliveries) * 100;
  matches(out.onTimePercentDisplayed, round2(onTime), `${path}.onTimePercentDisplayed`, "on-time %");
  return out;
}

function parseComplaintLog(data: unknown, path: string): ComplaintLogPack["data"] {
  const d = expectExactObject(data, path, ["label", "categories", "total", "previousTotal", "note"]);
  const label = expectString(d["label"], `${path}.label`, true);
  if (label !== EP3_LABEL) throw new ValidationError(`${path}.label`, `must be exactly "${EP3_LABEL}"`);
  const note = expectString(d["note"], `${path}.note`, true);
  if (note !== EP3_NOTE) throw new ValidationError(`${path}.note`, "must be exactly the required 'not modelled' note");
  const keys = ["lateOrFailed", "wrongOrMissing", "damaged"];
  const raw = expectArray(d["categories"], `${path}.categories`);
  if (raw.length !== keys.length) throw new ValidationError(`${path}.categories`, `must have exactly ${keys.length} categories`);
  const categories = raw.map((r, i) => {
    const p = `${path}.categories[${i}]`;
    const c = expectExactObject(r, p, ["key", "label", "count"]);
    const key = expectString(c["key"], `${p}.key`, true);
    if (key !== keys[i]) throw new ValidationError(`${p}.key`, `expected "${keys[i]}" in this position`);
    return { key, label: expectString(c["label"], `${p}.label`, true), count: expectInteger(c["count"], `${p}.count`, 0) };
  });
  const total = expectInteger(d["total"], `${path}.total`, 0);
  const sum = categories.reduce((a, c) => a + c.count, 0);
  if (sum !== total) throw new ValidationError(`${path}.total`, `the categories add up to ${sum} but the total says ${total}`);
  return { label, categories, total, previousTotal: expectInteger(d["previousTotal"], `${path}.previousTotal`, 0), note };
}

function parseCompetitorInfo(data: unknown, path: string, sc: Scenario): CompetitorInfoPack["data"] {
  const d = expectExactObject(data, path, ["stores", "stapleIndex", "staplesCheaperAboutPct", "range", "offersDelivery"]);
  const out = {
    stores: expectInteger(d["stores"], `${path}.stores`, 0),
    stapleIndex: expectNumber(d["stapleIndex"], `${path}.stapleIndex`),
    staplesCheaperAboutPct: expectNumber(d["staplesCheaperAboutPct"], `${path}.staplesCheaperAboutPct`),
    range: expectString(d["range"], `${path}.range`, true),
    offersDelivery: expectBoolean(d["offersDelivery"], `${path}.offersDelivery`),
  };
  matches(out.stores, sc.start.competitor.stores, `${path}.stores`, "competitor stores");
  matches(out.stapleIndex, sc.start.competitor.stapleIndex, `${path}.stapleIndex`, "competitor staple index");
  matches(out.staplesCheaperAboutPct, roundHalfUp((1 - sc.start.competitor.stapleIndex) * 100), `${path}.staplesCheaperAboutPct`, "how much cheaper the staples are (%)");
  return out;
}

function parseSalesMix(data: unknown, path: string, sc: Scenario): SalesMixPack["data"] {
  const d = expectExactObject(data, path, ["staplesShareOfRevenue", "elasticity"]);
  const e = expectExactObject(d["elasticity"], `${path}.elasticity`, ["estimate", "low", "high", "uncertain"]);
  const share = expectNumber(d["staplesShareOfRevenue"], `${path}.staplesShareOfRevenue`);
  matches(share, sc.start.stapleShareOfRevenue, `${path}.staplesShareOfRevenue`, "staples share of revenue");
  const estimate = expectNumber(e["estimate"], `${path}.elasticity.estimate`);
  const low = expectNumber(e["low"], `${path}.elasticity.low`);
  const high = expectNumber(e["high"], `${path}.elasticity.high`);
  if (!(low <= estimate && estimate <= high)) {
    throw new ValidationError(`${path}.elasticity`, "the estimate must lie between low and high");
  }
  if (e["uncertain"] !== true) {
    throw new ValidationError(`${path}.elasticity.uncertain`, "must be true: the estimate is shown to students as uncertain");
  }
  return { staplesShareOfRevenue: share, elasticity: { estimate, low, high, uncertain: true } };
}

function parseStaffing(data: unknown, path: string, sc: Scenario): StaffingPack["data"] {
  const d = expectExactObject(data, path, ["labourPerOrder"]);
  const l = expectExactObject(d["labourPerOrder"], `${path}.labourPerOrder`, ["previous", "current"]);
  const previous = expectNumber(l["previous"], `${path}.labourPerOrder.previous`);
  const current = expectNumber(l["current"], `${path}.labourPerOrder.current`);
  matches(previous, sc.previousMonth.labour / 100 / sc.previousMonth.orders, `${path}.labourPerOrder.previous`, "previous labour per order");
  matches(current, sc.start.costs.labour / 100 / sc.start.orders, `${path}.labourPerOrder.current`, "current labour per order");
  return { labourPerOrder: { previous, current } };
}

function paidBase(d: Record<string, unknown>, path: string): { cost: Cents; leadTimePeriods: number } {
  const cost = cuToCents(d["cost"], `${path}.cost`);
  if (cost <= 0) throw new ValidationError(`${path}.cost`, "must be above 0");
  return { cost, leadTimePeriods: expectInteger(d["leadTimePeriods"], `${path}.leadTimePeriods`, 1) };
}

function parseSurvey(data: unknown, path: string): CustomerSurveyPack["data"] {
  const d = expectExactObject(data, path, ["cost", "leadTimePeriods", "shares"]);
  const s = expectExactObject(d["shares"], `${path}.shares`, ["reliability", "price", "range"]);
  const shares = {
    reliability: expectInteger(s["reliability"], `${path}.shares.reliability`, 0, 100),
    price: expectInteger(s["price"], `${path}.shares.price`, 0, 100),
    range: expectInteger(s["range"], `${path}.shares.range`, 0, 100),
  };
  const sum = shares.reliability + shares.price + shares.range;
  if (sum !== 100) throw new ValidationError(`${path}.shares`, `the shares must add up to 100, got ${sum}`);
  return { ...paidBase(d, path), shares };
}

function parseMystery(data: unknown, path: string): MysteryShoppingPack["data"] {
  const d = expectExactObject(data, path, ["cost", "leadTimePeriods", "finding"]);
  return { ...paidBase(d, path), finding: expectString(d["finding"], `${path}.finding`, true) };
}

function parsePriceTest(data: unknown, path: string): PriceTestPack["data"] {
  const d = expectExactObject(data, path, ["cost", "leadTimePeriods", "elasticity"]);
  const e = expectExactObject(d["elasticity"], `${path}.elasticity`, ["estimate", "plusMinus"]);
  const plusMinus = expectNumber(e["plusMinus"], `${path}.elasticity.plusMinus`);
  if (plusMinus <= 0) throw new ValidationError(`${path}.elasticity.plusMinus`, "must be above 0");
  return { ...paidBase(d, path), elasticity: { estimate: expectNumber(e["estimate"], `${path}.elasticity.estimate`), plusMinus } };
}

export function loadEvidence(raw: unknown, scenario: Scenario): EvidenceCatalogue {
  const root = expectExactObject(raw, "evidence", ["formatVersion", "packs"]);
  if (root["formatVersion"] !== 1) throw new ValidationError("evidence.formatVersion", "must be 1");
  const rawPacks = expectArray(root["packs"], "evidence.packs");

  const types = ["costTrend", "deliveryLogs", "complaintLog", "competitorInfo", "salesMix", "staffing", "customerSurvey", "mysteryShopping", "priceTest"] as const;
  const packs: EvidencePack[] = rawPacks.map((r, i) => {
    const p = `evidence.packs[${i}]`;
    const o = expectExactObject(r, p, ["id", "kind", "type", "title", "summary", "data"]);
    const base = {
      id: expectString(o["id"], `${p}.id`, true),
      kind: expectOneOf(o["kind"], `${p}.kind`, ["free", "paid"] as const),
      title: expectString(o["title"], `${p}.title`, true),
      summary: expectString(o["summary"], `${p}.summary`, true),
    };
    const type = expectOneOf(o["type"], `${p}.type`, types);
    const dp = `${p}.data`;
    switch (type) {
      case "costTrend": return { ...base, type, data: parseCostTrend(o["data"], dp, scenario) };
      case "deliveryLogs": return { ...base, type, data: parseDeliveryLogs(o["data"], dp, scenario) };
      case "complaintLog": return { ...base, type, data: parseComplaintLog(o["data"], dp) };
      case "competitorInfo": return { ...base, type, data: parseCompetitorInfo(o["data"], dp, scenario) };
      case "salesMix": return { ...base, type, data: parseSalesMix(o["data"], dp, scenario) };
      case "staffing": return { ...base, type, data: parseStaffing(o["data"], dp, scenario) };
      case "customerSurvey": return { ...base, type, data: parseSurvey(o["data"], dp) };
      case "mysteryShopping": return { ...base, type, data: parseMystery(o["data"], dp) };
      case "priceTest": return { ...base, type, data: parsePriceTest(o["data"], dp) };
    }
  });

  const seen = new Set<string>();
  for (const pk of packs) {
    if (seen.has(pk.id)) throw new ValidationError("evidence.packs", `duplicate pack id "${pk.id}"`);
    seen.add(pk.id);
  }
  for (const req of REQUIRED_PACKS) {
    const found = packs.find((p) => p.id === req.id);
    if (!found) throw new ValidationError("evidence.packs", `required pack "${req.id}" is missing`);
    if (found.kind !== req.kind) throw new ValidationError("evidence.packs", `pack "${req.id}" must be ${req.kind}`);
  }
  if (packs.length !== REQUIRED_PACKS.length) {
    throw new ValidationError("evidence.packs", `expected exactly ${REQUIRED_PACKS.length} packs, found ${packs.length}`);
  }
  return { packs };
}

/** Look up a pack by id; throws if it does not exist. */
export function getPack(catalogue: EvidenceCatalogue, id: string): EvidencePack {
  const found = catalogue.packs.find((p) => p.id === id);
  if (!found) throw new ValidationError("evidence", `unknown pack id "${id}"`);
  return found;
}
