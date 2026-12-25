# BUSINESS WORLDS — ARCHITECTURAL & PRODUCT DECISION LOG

**Document Purpose:** Traceable record of key technical, mathematical, and pedagogical decisions.

---

### Record ID: DEC-001
- **Date:** 2026-10-24
- **Topic:** Monetary Rounding Policy & Precision Architecture
- **Decision:** All currency is tracked strictly in integer cents (1 CU = 100 cents). Line items are rounded half-up once at the line level. Ties round toward $+\infty$ ($0.5 \to 1$, $2.5 \to 3$, $-2.5 \to -2$). Before rounding, values are reduced to 15 significant digits to guard against IEEE 754 binary floating-point representation noise (e.g., $1.005 \times 100 = 100.49999999999999$). Percentages are never rounded in memory; UI formats them for display. Division by zero yields 0; margin at 0 revenue returns `"n/a"`.
- **Status:** Approved / Enforced (`src/core/money.ts`, Test `T01`).

---

### Record ID: DEC-002
- **Date:** 2026-10-24
- **Topic:** Deterministic Pseudo-Random Number Generation
- **Decision:** Mulberry32 generator selected for deterministic pseudo-random sequences. Entire state is captured in a single unsigned 32-bit integer, serialized in `WorldRecord.rngState`. Scripted events remain deterministic with zero RNG consumption.
- **Status:** Approved / Enforced (`src/core/rng.ts`, Test `T02`).

---

### Record ID: DEC-003
- **Date:** 2026-11-01
- **Topic:** Core Simulation Engine Layer Isolation
- **Decision:** `src/core/` represents the pure simulation engine and domain models. Core files must never import from `src/content/`, `src/session/`, `src/learning/`, or `src/ui/`. This guarantees the engine can be tested, calibrated, and executed independently of educational content or UI presentation.
- **Status:** Enforced via automated source AST check in `tests/world.test.ts`.

---

### Record ID: DEC-004
- **Date:** 2026-11-01
- **Topic:** Dynamic Revision Gate vs. Stored State
- **Decision:** Gate statuses (such as requiring a diagnosis revision after a corporate restructure or checking voluntary review eligibility) must NEVER be saved as boolean flags in `WorldRecord`. Stored world state must only contain raw facts (events, historical results, cash, counters). Gates are derived dynamically by comparing `world.events` against `session.diagnosisLog`.
- **Status:** Enforced via schema validator and regex check in `tests/snapshot.test.ts`.

---

### Record ID: DEC-005
- **Date:** 2026-11-15
- **Topic:** Technology Stack Selection & Dependency Constraints
- **Decision:** Maintain pure client-side web stack: TypeScript (strict mode), Vite, Vitest, and React for the interactive UI. Zero paid APIs, zero cloud subscriptions, zero external telemetry. All computations run locally and deterministically.
- **Status:** Confirmed & Adopted.

---

### Record ID: DEC-006
- **Date:** 2026-11-15 (Reconciled)
- **Topic:** Turnaround Targets and Stagnation Rules
- **Decision:**
  - Provisional Turnaround Target: Operating profit margin $\ge 10.5\%$, On-Time Delivery $\ge 95.0\%$, and CSAT $\ge 75.0$ maintained for three (3) consecutive periods.
  - Stagnation Limit: 18 periods without achieving turnaround criteria.
  - Voluntary Review: Unlocked after 6 completed operating periods (accessible from period 7 onward). Appends a `VOLUNTARY_REVIEW` event. Does **NOT** reset the 18-period stagnation counter.
- **Status:** Reconciled & Enforced in simulation outcome rules.

---

### Record ID: DEC-007
- **Date:** 2026-11-15 (Reconciled)
- **Topic:** Outcome Classification Hierarchy (F1 > F2 > T > O)
- **Decision:** Outcome classification applies strict hierarchical precedence:
  1. **F1 (Insolvency):** Cash $< 0$ and total liquidity $< 0$ (run state: `closedInsolvent`).
  2. **F2 (Sustained Loss):** Loss streak $\ge 3$ consecutive periods with profit $< 0$, or cash $< 0$ with liquid reserves remaining (run state: `pendingDistress`).
  3. **T (Turnaround):** Qualifying streak $\ge 3$ consecutive periods meeting turnaround target (run state: `continuedManagement`).
  4. **O (Other):** Stagnation reached at $\ge 18$ periods without turnaround, or active ongoing play (run state: `continuedManagement` or `active`).
- **Status:** Reconciled & Enforced in engine outcome evaluation.

---

### Record ID: DEC-008
- **Date:** 2026-11-15
- **Topic:** Restructuring Mechanics & Emergency Capital Release
- **Decision:** Releasing capital from the restricted Investment Fund incurs a non-refundable 10% penalty fee. The action appends a `RESTRUCTURED` event to `world.events`. The student cannot commit their next plan until they record a corresponding diagnosis revision entry in `session.diagnosisLog` referencing the restructuring event ID.
- **Status:** Enforced in session gates and financial rules.

---

### Record ID: DEC-009
- **Date:** 2026-11-15
- **Topic:** Voluntary Strategic Review and Stagnation Independence
- **Decision:** Clarified established requirement: The voluntary review available from period 7 is an educational reflection and strategy review mechanism. It is independent of the 18-period stagnation counter. Voluntary review does NOT reset or decrement the stagnation counter.
- **Status:** Enforced in `src/rules/retail/outcomes.ts` and verified in test suites.

---

### Record ID: DEC-010
- **Date:** 2026-11-15 (Restored & Audited)
- **Topic:** Complete T45 Calibration Package Architecture & Approved Gate Audit
- **Decision:** Restored and executed the authentic T45 calibration package:
  - 12 Strategy archetypes (ST1 to ST12).
  - 168 configurations per pass: 12 Baseline (`B:STk:base`), 12 Matched Event-Off (`M:STk:base`), 144 Sensitivity (`S:STk:S01`–`S:STk:S12` using ±20% effect-from-neutral).
  - Two passes (Pass 1 seed 42, Pass 2 seed 101) = 336 executions total of 36 periods each.
  - Acceptance Gate Audit Results:
    1. Strategy Distinctness: **PASSED** (ST2 and ST7 form distinct class-T pair across 5 categories over first 6 periods).
    2. Outcome Distribution: **FAILED** (Baseline produced 1 failure: ST5 F1; gate requires $\ge 2$ failures in F1/F2).
    3. Option Intersection: **FAILED** (`DRIVERS_INCREASE` and `STAFF_HOLD` present in all 5 class-T baseline strategies).
    4. Model Instability: **PASSED** (Zero U1 instability on ST7, zero U2 instability on ST1).
    5. Matched Event Comparison: **PASSED** (Element-by-element replay verified; adverse event effects flagged in 8/12 strategies).
    6. Deterministic Reproducibility: **PASSED** (All 168 configurations byte-for-byte identical on rerun).
- **Status:** Executed (336 runs), 4 Gates Passed, 2 Gates Failed (Honest Audit Reported to Owner).
