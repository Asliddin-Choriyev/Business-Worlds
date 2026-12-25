import { describe, expect, it } from "vitest";
import {
  rawEvidenceJson,
  rawScenarioJson,
  turnaroundEvidence,
  turnaroundScenario,
} from "../src/content";
import {
  getPack,
  loadEvidence,
  type ComplaintLogPack,
  type CompetitorInfoPack,
  type CostTrendPack,
  type CustomerSurveyPack,
  type DeliveryLogsPack,
  type MysteryShoppingPack,
  type PriceTestPack,
  type SalesMixPack,
  type StaffingPack,
} from "../src/content/evidence";
import { loadScenario } from "../src/content/scenario";
import { ValidationError } from "../src/core/guards";
import { fromCents } from "../src/core/money";
import { MODEL_RATIONALE, DIAGNOSTIC_PROMPTS, LEARNING_RUBRIC } from "../src/learning";
import { clone, withValue, withoutKey } from "./helpers";

const cu = (cents: number): number => fromCents(cents);

/**
 * T52 (specification v1.25, section 13.1): "Evidence and guidance content
 * integrity". Expected: EP1 and EP2 figures reconcile with the initial state;
 * EP1's margin-shift components computed unrounded are +2.000000, -0.500000,
 * +1.357143, -0.071429, -0.642857 and total +2.142857 pp; the displayed (rounded)
 * components sum to +2.15 pp while the displayed total is +2.14 pp, and EP1
 * carries the note that components are rounded and may not add exactly; EP3
 * breakdown sums to 96, carries the "historical" label and the "not modelled"
 * note, and is never read by the engine; all evidence numbers match their
 * sources; the model rationale and rubric guidance contain no expectation about
 * complaint categories the simulation does not model (N17).
 *
 * Expected values are written out literally from the specification.
 */

const ep1 = getPack(turnaroundEvidence, "EP1") as CostTrendPack;
const ep2 = getPack(turnaroundEvidence, "EP2") as DeliveryLogsPack;
const ep3 = getPack(turnaroundEvidence, "EP3") as ComplaintLogPack;
const ep4 = getPack(turnaroundEvidence, "EP4") as CompetitorInfoPack;
const ep5 = getPack(turnaroundEvidence, "EP5") as SalesMixPack;
const ep6 = getPack(turnaroundEvidence, "EP6") as StaffingPack;

describe("T52 EP1 cost trend reconciles with the initial state", () => {
  // Independent hand calculation from the section 5 table (not using the loader):
  const previous = [54000, 18000, 6500, 3500, 6000];
  const current = [62720, 19600, 8800, 3840, 6000];
  const exactShift = previous.map((p, i) => (current[i]! / 112000) * 100 - (p / 100000) * 100);

  it("the unrounded component shifts are +2.000000, -0.500000, +1.357143, -0.071429, -0.642857", () => {
    const expected = [2.0, -0.5, 1.357143, -0.071429, -0.642857];
    exactShift.forEach((s, i) => expect(s).toBeCloseTo(expected[i]!, 6));
  });

  it("the total shift computed from unrounded components is +2.142857 pp", () => {
    const total = (100960 / 112000) * 100 - (88000 / 100000) * 100;
    expect(total).toBeCloseTo(2.142857, 6);
    expect(exactShift.reduce((a, b) => a + b, 0)).toBeCloseTo(total, 9);
  });

  it("the displayed components sum to +2.15 pp while the displayed total is +2.14 pp", () => {
    const shown = ep1.data.lines.map((l) => l.shiftPpDisplayed);
    expect(shown).toEqual([2.0, -0.5, 1.36, -0.07, -0.64]);
    expect(shown.reduce((a, b) => a + b, 0)).toBeCloseTo(2.15, 10);
    expect(ep1.data.total.shiftPpDisplayed).toBe(2.14);
  });

  it("carries the note that components are rounded and may not add exactly", () => {
    expect(ep1.data.roundingNote.toLowerCase()).toContain("rounded and may not add exactly");
  });

  it("amounts and displayed percentages match the section 5 table", () => {
    expect(ep1.data.lines.map((l) => cu(l.previous))).toEqual(previous);
    expect(ep1.data.lines.map((l) => cu(l.current))).toEqual(current);
    expect(ep1.data.lines.map((l) => l.currentPct)).toEqual([56.0, 17.5, 7.86, 3.43, 5.36]);
    expect(ep1.data.lines.map((l) => l.previousPct)).toEqual([54.0, 18.0, 6.5, 3.5, 6.0]);
    expect(cu(ep1.data.total.previous)).toBe(88000);
    expect(cu(ep1.data.total.current)).toBe(100960);
    expect(ep1.data.total.currentPct).toBe(90.14);
    expect(ep1.data.total.previousPct).toBe(88.0);
  });

  it("the Other split is fixed 5,608 + carrying 392 = 6,000", () => {
    expect(cu(ep1.data.otherSplit.fixed)).toBe(5608);
    expect(cu(ep1.data.otherSplit.carrying)).toBe(392);
    expect(5608 + 392).toBe(6000);
    expect(cu(ep1.data.lines[4]!.current)).toBe(6000);
  });
});

describe("T52 EP2 delivery logs reconcile with the initial state", () => {
  it("deliveries 1,792, capacity 1,600, overflow 192, on-time 89.29%", () => {
    expect(ep2.data.deliveries).toBe(1792);
    expect(ep2.data.capacity).toBe(1600);
    expect(ep2.data.overflow).toBe(192);
    expect(ep2.data.onTimePercentDisplayed).toBe(89.29);
    expect(100 - (192 / 1792) * 100).toBeCloseTo(89.2857142857, 8);
  });

  it("delivery cost rose from 6,500 to 8,800 = fixed fleet 6,400 + 192 x 12.50", () => {
    expect(cu(ep2.data.deliveryCost.previous)).toBe(6500);
    expect(cu(ep2.data.deliveryCost.current)).toBe(8800);
    expect(cu(ep2.data.fixedFleetCost)).toBe(6400);
    expect(cu(ep2.data.costPerOverflowDelivery)).toBe(12.5);
    expect(6400 + 192 * 12.5).toBe(8800);
  });
});

describe("T52 EP3 complaint log", () => {
  it("the breakdown sums to 96 (62 + 20 + 14); previous total 40", () => {
    expect(ep3.data.categories.map((c) => c.count)).toEqual([62, 20, 14]);
    expect(ep3.data.categories.reduce((a, c) => a + c.count, 0)).toBe(96);
    expect(ep3.data.total).toBe(96);
    expect(ep3.data.previousTotal).toBe(40);
  });

  it('carries the "historical" label and the "not modelled" note, word for word', () => {
    expect(ep3.data.label).toBe("Historical snapshot at t=0");
    expect(ep3.data.note).toBe(
      "These categories are historical. The simulation models only lateness-related complaints, as a total, using a simplified formula. It does not model the other categories, so you cannot test a recommendation about them here.",
    );
  });
});

describe("T52 all other evidence numbers match their sources", () => {
  it("EP4: 3 stores, staples about 12% cheaper (index 0.88), narrow range, no delivery", () => {
    expect(ep4.data.stores).toBe(3);
    expect(ep4.data.stapleIndex).toBe(0.88);
    expect(ep4.data.staplesCheaperAboutPct).toBe(12);
    expect(Math.round((1 - 0.88) * 100)).toBe(12);
    expect(ep4.data.range).toBe("narrow");
    expect(ep4.data.offersDelivery).toBe(false);
  });

  it("EP5: staples are 50% of revenue; elasticity -1.2, uncertain, range -0.8 to -1.6", () => {
    expect(ep5.data.staplesShareOfRevenue).toBe(0.5);
    expect(ep5.data.elasticity).toEqual({ estimate: -1.2, low: -1.6, high: -0.8, uncertain: true });
  });

  it("EP6: labour per order fell from 4.50 to 4.375 (18,000 / 4,000 and 19,600 / 4,480)", () => {
    expect(ep6.data.labourPerOrder).toEqual({ previous: 4.5, current: 4.375 });
    expect(18000 / 4000).toBe(4.5);
    expect(19600 / 4480).toBe(4.375);
  });

  it("paid packs: survey 800, mystery shopping 600, price test 1,000 (2,400 in total, as in section 6.4)", () => {
    const survey = getPack(turnaroundEvidence, "PAID-SURVEY") as CustomerSurveyPack;
    const mystery = getPack(turnaroundEvidence, "PAID-MYSTERY") as MysteryShoppingPack;
    const price = getPack(turnaroundEvidence, "PAID-PRICE") as PriceTestPack;
    expect([cu(survey.data.cost), cu(mystery.data.cost), cu(price.data.cost)]).toEqual([800, 600, 1000]);
    expect(800 + 600 + 1000).toBe(2400);
    expect([survey, mystery, price].map((p) => p.data.leadTimePeriods)).toEqual([1, 1, 1]);
    expect(survey.data.shares).toEqual({ reliability: 41, price: 33, range: 26 });
    expect(41 + 33 + 26).toBe(100);
    expect(price.data.elasticity).toEqual({ estimate: -1.2, plusMinus: 0.1 });
    expect(mystery.data.finding.toLowerCase()).toContain("promotion");
  });

  it("the catalogue has exactly 6 free packs (EP1 to EP6) and 3 paid packs", () => {
    expect(turnaroundEvidence.packs.map((p) => p.id)).toEqual([
      "EP1", "EP2", "EP3", "EP4", "EP5", "EP6", "PAID-SURVEY", "PAID-MYSTERY", "PAID-PRICE",
    ]);
    expect(turnaroundEvidence.packs.filter((p) => p.kind === "free")).toHaveLength(6);
    expect(turnaroundEvidence.packs.filter((p) => p.kind === "paid")).toHaveLength(3);
  });
});

describe("T52 the integrity check can fail: corrupted copies of the evidence are rejected", () => {
  const reject = (corrupt: unknown, expectedPath: string) => {
    let caught: unknown;
    try {
      loadEvidence(corrupt, turnaroundScenario);
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(ValidationError);
    expect((caught as ValidationError).path).toContain(expectedPath);
  };
  const p = (i: number, ...rest: (string | number)[]) => ["packs", i, ...rest];

  it("the uncorrupted file loads", () => {
    expect(() => loadEvidence(clone(rawEvidenceJson), turnaroundScenario)).not.toThrow();
  });

  it.each([
    ["EP1 total shift changed from 2.14 to 2.15", p(0, "data", "total", "shiftPpDisplayed"), 2.15, "evidence.packs[0].data.total.shiftPpDisplayed"],
    ["EP1 a displayed component changed (delivery +1.36 -> +1.37)", p(0, "data", "lines", 2, "shiftPpDisplayed"), 1.37, "lines[2].shiftPpDisplayed"],
    ["EP1 labour amount changed (19,600 -> 19,500)", p(0, "data", "lines", 1, "current"), 19500, "lines[1].current"],
    ["EP1 rounding note replaced", p(0, "data", "roundingNote"), "All figures are exact.", "roundingNote"],
    ["EP1 Other split changed", p(0, "data", "otherSplit", "carrying"), 400, "otherSplit.carrying"],
    ["EP2 overflow changed (192 -> 190)", p(1, "data", "overflow"), 190, "overflow"],
    ["EP2 on-time changed (89.29 -> 90)", p(1, "data", "onTimePercentDisplayed"), 90, "onTimePercentDisplayed"],
    ["EP3 one count changed so the total no longer adds up (62 -> 61)", p(2, "data", "categories", 0, "count"), 61, "total"],
    ["EP3 label changed", p(2, "data", "label"), "Latest snapshot", "label"],
    ["EP3 'not modelled' note changed", p(2, "data", "note"), "None of this is modelled.", "note"],
    ["EP4 competitor index changed (0.88 -> 0.9)", p(3, "data", "stapleIndex"), 0.9, "stapleIndex"],
    ["EP5 elasticity no longer marked uncertain", p(4, "data", "elasticity", "uncertain"), false, "uncertain"],
    ["EP6 current labour per order changed (4.375 -> 4.4)", p(5, "data", "labourPerOrder", "current"), 4.4, "labourPerOrder.current"],
    ["survey shares no longer add up to 100", p(6, "data", "shares", "range"), 25, "shares"],
    ["price test margin of error set to 0", p(8, "data", "elasticity", "plusMinus"), 0, "plusMinus"],
  ])("%s", (_label, path, value, expectedPath) => {
    reject(withValue(rawEvidenceJson, path as (string | number)[], value), expectedPath);
  });

  it("a missing required pack, a duplicate pack id and an unknown field are all rejected", () => {
    const raw = clone(rawEvidenceJson) as { packs: { id: string }[] };
    reject({ ...raw, packs: raw.packs.slice(1) }, "evidence.packs");
    const duplicate = clone(raw);
    duplicate.packs[1]!.id = "EP1";
    reject(duplicate, "evidence.packs");
    const extra = clone(rawEvidenceJson) as { packs: Record<string, unknown>[] };
    extra.packs[0]!["hiddenAnswer"] = "purchasing cost is the real problem";
    reject(extra, "hiddenAnswer");
  });

  it("a missing EP3 note is rejected", () => {
    reject(withoutKey(rawEvidenceJson, p(2, "data", "note")), "note");
  });
});

describe("T52 (part, deferred) guidance content", () => {
  it("the model rationale and rubric guidance contain no expectation about complaint categories the simulation does not model (N17)", () => {
    const textCorpus = JSON.stringify({
      MODEL_RATIONALE,
      DIAGNOSTIC_PROMPTS,
      LEARNING_RUBRIC,
    }).toLowerCase();

    // The simulation does NOT model wrong/missing items or damaged items (Rule N17)
    expect(textCorpus).not.toContain("wrong");
    expect(textCorpus).not.toContain("missing item");
    expect(textCorpus).not.toContain("damaged");
  });
});

describe("SUPPORTING scenario loader", () => {
  const rejectScenario = (corrupt: unknown, expectedPath: string) => {
    let caught: unknown;
    try {
      loadScenario(corrupt);
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(ValidationError);
    expect((caught as ValidationError).path).toContain(expectedPath);
  };

  it("loads the real scenario and converts money to integer cents", () => {
    expect(turnaroundScenario.id).toBe("turnaround-challenge");
    expect(turnaroundScenario.companyName).toBe("GreenBasket Market");
    expect(turnaroundScenario.start.price).toBe(2500);
    expect(turnaroundScenario.start.unitCost).toBe(1400);
    expect(turnaroundScenario.start.costs.cogs).toBe(6272000);
    expect(turnaroundScenario.start.operations.costPerOverflowDelivery).toBe(1250);
    expect(turnaroundScenario.previousMonth.unitCost).toBe(1350);
  });

  it.each([
    ["labour no longer equals headcount x pay", ["start", "costs", "labour"], 19500, "costs.labour"],
    ["delivery cost no longer equals fixed fleet + overflow x rate", ["start", "costs", "delivery"], 8700, "costs.delivery"],
    ["carrying cost no longer equals stock value x rate", ["start", "costs", "carrying"], 400, "costs.carrying"],
    ["cost of goods no longer equals orders x unit cost", ["start", "costs", "cogs"], 62000, "costs.cogs"],
    ["deliveries no longer equal share x orders", ["start", "operations", "deliveries"], 1800, "operations.deliveries"],
    ["previous cost of goods no longer equals orders x unit cost", ["previousMonth", "cogs"], 50000, "previousMonth.cogs"],
    ["an amount has more than 2 decimal places", ["start", "cash"], 25000.005, "start.cash"],
    ["CSAT outside 0 to 100", ["start", "csat"], 101, "csat"],
    ["a share outside 0 to 1", ["start", "operations", "deliveryShare"], 1.4, "deliveryShare"],
    ["a count that is not a whole number", ["start", "stockUnits"], 1120.5, "stockUnits"],
  ])("%s", (_label, path, value, expectedPath) => {
    rejectScenario(withValue(rawScenarioJson, path as string[], value), expectedPath);
  });

  it("overflow that no longer equals deliveries above capacity is rejected (delivery cost kept consistent so only this rule is broken)", () => {
    // overflow 100 with a matching delivery cost: 6,400 + 100 x 12.50 = 7,650
    const corrupt = withValue(withValue(rawScenarioJson, ["start", "operations", "overflow"], 100), ["start", "costs", "delivery"], 7650);
    rejectScenario(corrupt, "operations.overflow");
  });

  it("rejects a missing field, an unknown field and a wrong format version", () => {
    rejectScenario(withoutKey(rawScenarioJson, ["start", "cash"]), "start.cash");
    const extra = clone(rawScenarioJson) as { start: Record<string, unknown> };
    extra.start["secretBonus"] = 1;
    rejectScenario(extra, "secretBonus");
    rejectScenario(withValue(rawScenarioJson, ["formatVersion"], 2), "formatVersion");
    rejectScenario(42, "scenario");
  });
});
