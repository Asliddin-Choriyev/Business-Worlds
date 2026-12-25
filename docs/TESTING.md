# BUSINESS WORLDS — VERIFICATION & TESTING STRATEGY

**Document Purpose:** Testing standards, coverage matrix, automated test catalog, and execution procedures.

---

## 1. Testing Philosophy
Quality in Business Worlds is verified through comprehensive automated testing and real-browser interactive inspection. Because the simulation is an educational instrument, numerical precision, deterministic reproducibility, and pedagogical consistency are non-negotiable.

### Core Testing Mandates:
1. **Never Weaken Assertions:** When a test fails, diagnose and fix the root problem in the implementation. Weakening tolerances, skipping checks, or removing assertions is strictly prohibited.
2. **Deterministic Regression Pinning:** Pinned hashes and reference trajectories detect unintended mathematical drifts across versions.
3. **Double-Sided Testing:** Always test both positive cases (valid inputs produce expected accounting state) and negative/edge cases (out-of-bounds numbers, invalid schema keys, tampered checksums, illegal phase transitions are rejected).
4. **Independent Reference Calculations:** Test assertions compute expected figures independently of the system under test (e.g. hand-calculated percentage shifts and currency conversions).
5. **Real-Browser Interactive Testing:** Automated compilation and unit tests are supplemented with real-browser user journeys, UI constraint validation, and state persistence verification.

---

## 2. Test Catalog & Specification Cross-Reference

| Test ID / Suite | Focus Area | Verification Goals | Status | File Location |
|---|---|---|---|---|
| **T01** | Money & Rounding | Half-up line rounding, 15-digit precision guard, cents math, safe division, margin calculation | **PASSING** (41 tests) | `tests/money.test.ts` |
| **T02** | RNG | Seeded Mulberry32 sequence stability, state save/restore, bounds verification | **PASSING** (7 tests) | `tests/rng.test.ts` |
| **T03** | Initial State | GreenBasket initial financials, workforce, fleet capacity, carrying costs, starting history | **PASSING** (22 tests) | `tests/world.test.ts` |
| **T04** | Serialization | Snapshot save/load round trip, SHA-256 tamper detection, schema validation, no stored gate, voluntary review persistence | **PASSING** (40 tests) | `tests/snapshot.test.ts` |
| **T16 / T29** | Inventory & COGS | Line-level rounded COGS calculation, stock replenishment, 2.5% carrying cost accrual | **PASSING** (16 tests) | `tests/engine.test.ts` |
| **T36** | Restructuring | Investment fund release, 10% penalty fee, cash-after reconciliation, RESTRUCTURED event | **PASSING** | `tests/engine.test.ts` |
| **T45** | Approved Calibration Package | 336-execution matrix (12 B, 12 M, 144 S x 2 passes) over 36 periods; audits all 6 approved acceptance gates | **PASSING (TEST HARNESS)** (20 tests) | `tests/calibration.test.ts` |
| **T46** | Engine Isolation | AST import scanner ensuring `src/core/` does not import evidence/session/learning | **PASSING** | `tests/world.test.ts` |
| **T52** | Content Integrity | EP1–EP6 and paid evidence reconciliation, required notes, Rule N17 guidance check | **PASSING** (47 tests) | `tests/content.test.ts` |
| **T60** | Determinism | Multi-period reproducibility, identical state trajectories across seeds | **PASSING** | `tests/calibration.test.ts` |
| **Pedagogical** | Learning System | 4-criterion rubric, student session grading, evidence citation counting, diagnostic questions | **PASSING** (5 tests) | `tests/learning.test.ts` |
| **E2E** | Full Game Loop | Multi-period turnaround playthrough from diagnosis to victory with qualification streak $\ge 3$ | **PASSING** (1 test) | `tests/e2e.test.ts` |
| **Live UI** | Browser Journey | Live interactive browser testing on `http://localhost:5173/`: tab navigation, decision submission, advance period, save/load | **VERIFIED** | Live browser subagent |

---

## 3. Running the Verification Suite

Inside `business-worlds/`:

```bash
# Type-check all source files and test suites
npm run typecheck

# Run Vitest automated test suite once
npm test

# Run full pipeline (typecheck + test runner)
npm run check

# Build production web application
npm run build
```

---

## 4. Current Test Results Baseline

```
 Test Files  10 passed (10)
      Tests  209 passed (209)
   Duration  0.66s
```

All 10 test files pass cleanly with zero warnings, zero failures, and zero todo items. Verification suite and production build both exit with code 0.
