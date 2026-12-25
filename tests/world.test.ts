import { describe, expect, it } from "vitest";
import { getPack, type ComplaintLogPack } from "../src/content/evidence";
import { turnaroundEvidence, turnaroundScenario } from "../src/content";
import {
  INITIAL_CLOCK,
  ClockError,
  clockAfterCommit,
  clockAfterStep,
} from "../src/core/clock/clock";
import { fromCents, marginPercent, roundHalfUp } from "../src/core/money";
import { Rng } from "../src/core/rng";
import { appendEvent, createInitialWorld, type WorldRecord } from "../src/core/world/world";
import { allKeyNames, clone } from "./helpers";

const money = (cents: number): number => fromCents(cents);

function freshWorld(seed = 1): WorldRecord {
  return createInitialWorld(turnaroundScenario, { seed });
}

/**
 * T03 (specification v1.25, section 13.1): "Initial state".
 * Expected: revenue 112,000; costs 100,960; profit 11,040; margin 9.857%;
 * carrying 392; on-time 89.29%. Historical complaints stored as evidence: 96
 * (62 + 20 + 14 = 96; previous 40). No modelled lateness complaint value exists
 * at t=0 (it is undefined until period 1).
 *
 * The expected numbers below are written out literally from the specification
 * (section 5); they are not recomputed with the code under test.
 */
describe("T03 initial state", () => {
  const world = freshWorld();
  const t0 = world.history[0]!;

  it("headline figures: revenue, costs, profit, margin, carrying, on-time", () => {
    expect(money(t0.revenue)).toBe(112000);
    expect(money(t0.totalCosts)).toBe(100960);
    expect(money(t0.profit)).toBe(11040);
    const margin = marginPercent(t0.profit, t0.revenue);
    expect(margin).toBeCloseTo(9.857142857, 8);
    expect(roundHalfUp((margin as number) * 1000) / 1000).toBe(9.857); // "9.857%"
    expect(money(t0.carrying)).toBe(392);
    expect(t0.onTimePercent).toBeCloseTo(89.2857142857, 8);
    expect(roundHalfUp(t0.onTimePercent * 100) / 100).toBe(89.29); // "89.29%"
  });

  it("every cost line, with Other = fixed 5,608 + carrying 392", () => {
    expect(money(t0.cogs)).toBe(62720);
    expect(money(t0.labour)).toBe(19600);
    expect(money(t0.delivery)).toBe(8800);
    expect(money(t0.marketing)).toBe(3840);
    expect(money(t0.otherFixed)).toBe(5608);
    expect(money(t0.otherFixed + t0.carrying)).toBe(6000);
    expect(t0.orders).toBe(4480);
    expect(t0.period).toBe(0);
  });

  it("revenue is +12.0% and profit is -8.0% against the previous month (spec section 5)", () => {
    const pm = turnaroundScenario.previousMonth;
    const prevRevenue = money(pm.orders * pm.price);
    const prevCosts = money(pm.cogs + pm.labour + pm.delivery + pm.marketing + pm.other);
    expect(prevRevenue).toBe(100000);
    expect(prevCosts).toBe(88000);
    expect(money(t0.revenue) / prevRevenue - 1).toBeCloseTo(0.12, 12);
    expect(money(t0.profit) / (prevRevenue - prevCosts) - 1).toBeCloseTo(-0.08, 12);
  });

  it("liquidity: operating cash 25,000 and Investment Fund 12,000, total 37,000", () => {
    expect(money(world.company.cash)).toBe(25000);
    expect(money(world.company.fund)).toBe(12000);
    expect(money(world.company.cash + world.company.fund)).toBe(37000);
  });

  it("stock, workforce, capacity and delivery cost build-up", () => {
    expect(world.company.stockUnits).toBe(1120);
    expect(world.workforce).toEqual({ storeStaff: 10, drivers: 4 });
    expect(t0.capacity).toBe(1600);
    expect(t0.deliveries).toBe(1792); // 40% of 4,480 orders
    expect(t0.overflow).toBe(192);
    expect(money(6400 * 100 + 192 * 1250)).toBe(8800); // 6,400 + 192 x 12.50
    expect(money(t0.delivery)).toBe(8800);
  });

  it("customers and competitor: CSAT 68, competitor 3 stores at index 0.88 versus ours 1.00", () => {
    expect(world.customers.csat).toBe(68);
    expect(t0.csat).toBe(68);
    expect(turnaroundScenario.start.previousCsat).toBe(76);
    expect(world.competition.competitorStapleIndex).toBe(0.88);
    expect(turnaroundScenario.start.ourStapleIndex).toBe(1.0);
    expect(turnaroundScenario.start.competitor.stores).toBe(3);
    expect(turnaroundScenario.start.stapleShareOfRevenue).toBe(0.5);
  });

  it("the forecast for period 1 is last period's demand, 4,480", () => {
    expect(world.demand.lastDemand).toBe(4480);
  });

  it("the world starts in the planning phase of period 1, active, with empty logs and zero counters", () => {
    expect(world.clock).toEqual({ period: 1, phase: "planning" });
    expect(world.runState).toBe("active");
    expect(world.events).toEqual([]);
    expect(world.outcome).toEqual({ lossStreak: 0, qualifyingStreak: 0, stagnationCounter: 0, warningActive: false });
    expect(world.investigation).toEqual({ freeRequestsUsed: 0, unlockedPacks: [], paidPacksArriving: [] });
    expect(world.history).toHaveLength(1);
  });

  it("historical complaints are stored as EVIDENCE: 62 + 20 + 14 = 96 (previous 40)", () => {
    const ep3 = getPack(turnaroundEvidence, "EP3") as ComplaintLogPack;
    expect(ep3.data.categories.map((c) => c.count)).toEqual([62, 20, 14]);
    expect(62 + 20 + 14).toBe(96);
    expect(ep3.data.total).toBe(96);
    expect(ep3.data.previousTotal).toBe(40);
  });

  it("NO modelled lateness-complaint value exists in the world at t=0", () => {
    const keys = [...allKeyNames(world)];
    expect(keys.filter((k) => /complaint/i.test(k))).toEqual([]);
    expect(JSON.stringify(world)).not.toMatch(/complaint/i);
    expect(JSON.stringify(world)).not.toContain("Historical snapshot");
  });

  it("the world holds a seeded RNG state and is a fresh, independent object each time", () => {
    expect(freshWorld(7).rngState).toBe(new Rng(7).getState());
    expect(freshWorld(7).rngState).not.toBe(freshWorld(8).rngState);
    expect(() => createInitialWorld(turnaroundScenario, { seed: -1 })).toThrow(RangeError);
    const a = freshWorld();
    const b = freshWorld();
    const scenarioBefore = clone(turnaroundScenario);
    a.company.cash = 1;
    a.history[0]!.revenue = 1;
    a.investigation.unlockedPacks.push("EP1");
    expect(b.company.cash).toBe(2500000);
    expect(b.history[0]!.revenue).toBe(11200000);
    expect(b.investigation.unlockedPacks).toEqual([]);
    expect(clone(turnaroundScenario)).toEqual(scenarioBefore);
  });
});

describe("SUPPORTING clock and phases (spec section 3.1; exactly-once rule, section 3.3 rule 4)", () => {
  it("starts at planning(1)", () => {
    expect(INITIAL_CLOCK).toEqual({ period: 1, phase: "planning" });
  });

  it("follows (t, planning) -> commit -> (t, operating) -> step -> (t+1, planning)", () => {
    const operating = clockAfterCommit(INITIAL_CLOCK);
    expect(operating).toEqual({ period: 1, phase: "operating" });
    const next = clockAfterStep(operating);
    expect(next).toEqual({ period: 2, phase: "planning" });
    expect(clockAfterStep(clockAfterCommit(next))).toEqual({ period: 3, phase: "planning" });
  });

  it("a second commit or a second step for the same period is impossible", () => {
    const operating = clockAfterCommit(INITIAL_CLOCK);
    expect(() => clockAfterCommit(operating)).toThrow(ClockError); // no second commit
    expect(() => clockAfterStep(INITIAL_CLOCK)).toThrow(ClockError); // cannot step before committing
    const next = clockAfterStep(operating);
    expect(() => clockAfterStep(next)).toThrow(ClockError); // no second step
  });

  it("does not change the clock it is given", () => {
    const before = { ...INITIAL_CLOCK };
    clockAfterCommit(INITIAL_CLOCK);
    expect(INITIAL_CLOCK).toEqual(before);
  });
});

describe("SUPPORTING event log (spec sections 3.2 and 4.4: every entry has an engine-assigned id)", () => {
  it("assigns the sequence 1, 2, 3 in order and records the current period", () => {
    const w = freshWorld();
    const first = appendEvent(w, { type: "E-NOTICE" });
    w.clock = { period: 4, phase: "planning" };
    const second = appendEvent(w, { type: "RESTRUCTURED", data: { release: 222300 } });
    const third = appendEvent(w, { type: "E-NOTICE", data: {} });
    expect([first.id, second.id, third.id]).toEqual([1, 2, 3]);
    expect([first.period, second.period, third.period]).toEqual([1, 4, 4]);
    expect(w.events).toEqual([first, second, third]);
    expect(first.data).toEqual({});
    expect(second.data).toEqual({ release: 222300 });
  });

  it("the caller cannot choose an id", () => {
    const w = freshWorld();
    const forged = { type: "X", id: 99 } as unknown as { type: string };
    expect(appendEvent(w, forged).id).toBe(1);
    expect(appendEvent(w, forged).id).toBe(2);
  });

  it("rejects an event with no type", () => {
    expect(() => appendEvent(freshWorld(), { type: "" })).toThrow(RangeError);
    expect(() => appendEvent(freshWorld(), { type: "   " })).toThrow(RangeError);
  });

  it("ids are deterministic: the same appends always give the same ids", () => {
    const run = () => {
      const w = freshWorld();
      return [appendEvent(w, { type: "A" }).id, appendEvent(w, { type: "B" }).id];
    };
    expect(run()).toEqual(run());
  });
});

/**
 * The engine (src/core) must stay independent of learning content and of the
 * session layer (specification sections 4.4, 8 and 12). This test scans the
 * import statements of every source file in src/core.
 */
const coreSources = import.meta.glob("../src/core/**/*.ts", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

function importSpecifiers(source: string): string[] {
  return [...source.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)].map((m) => m[1] as string);
}

describe("SUPPORTING engine independence (partial T46/T52): src/core never imports evidence, session or learning code", () => {
  it("scans a meaningful number of core files", () => {
    expect(Object.keys(coreSources).length).toBeGreaterThanOrEqual(8);
  });

  it("no core file imports from evidence, session or learning", () => {
    const offenders: string[] = [];
    for (const [file, source] of Object.entries(coreSources)) {
      for (const spec of importSpecifiers(source)) {
        if (/evidence|session|learning/i.test(spec)) offenders.push(`${file} imports ${spec}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("the check can fail: it detects a forbidden import in sample code", () => {
    const sample = `import { x } from "../../content/evidence";\nimport y from "../session/gates";`;
    expect(importSpecifiers(sample).filter((s) => /evidence|session|learning/i.test(s))).toHaveLength(2);
  });
});
