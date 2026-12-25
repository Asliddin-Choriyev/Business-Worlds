# MASTER SPECIFICATION RECOVERY
## Business Worlds: The Turnaround Challenge (Specification v1.25 Reconstruction)

**Document Status:** Reconstructed Specification Baseline  
**Reconstruction Date:** 2026-11-15  
**Baseline Code Increment:** Increment 1 (`business-worlds-increment-1.zip`)  
**Primary Sources:** Source code annotations (`src/**`), automated tests (`tests/**`), scenario and evidence schemas (`src/content/**`), project README, and Master Autonomous Development Instruction.

---

### Classification Key for Reconstructed Items:
- **[CONFIRMED]**: Explicitly specified in confirmed instructions, existing code, strict validation schemas, or passing unit tests.
- **[DECIDED RULE]**: Explicitly recorded architecture or product decision (e.g., approved monetary rounding policy, engine isolation).
- **[PROVISIONAL]**: Provisional design assumption (PDA) or parameter awaiting calibration (e.g., T45 calibration targets, elasticities).
- **[DERIVED / RECONSTRUCTED]**: Logically deduced from multiple interacting fixtures (e.g., T29, T36, starting state accounting).
- **[IDENTIFIED GAP]**: Information omitted in the baseline archive that must be synthesized safely in subsequent increments.

---

## 1. Product Concept & Educational Mission

### 1.1 Purpose and Core Philosophy [CONFIRMED]
Business Worlds is an educational business simulation designed to build practical business diagnosis, strategy, and management competencies in students. The simulation is not an arcade game where players simply maximize profit at all costs. Instead, learning value arises from:
1. Diagnosing root causes versus surface symptoms.
2. Interpreting disparate operational, financial, customer, and competitive evidence.
3. Formulating, justifying, and executing strategic plans under uncertainty.
4. Managing trade-offs between margins, service levels, operational capacity, and balance sheet solvency.
5. Reflecting on outcomes, identifying analytical errors, and course-correcting.

### 1.2 Pedagogical Framing [CONFIRMED]
- The student acts as the incoming General Manager of **GreenBasket Market**.
- Assessments evaluate the quality of student diagnoses, evidence citation, decision rationales, and self-assessments, alongside enterprise survival and turnaround performance.
- No competitive "high score" leaderboard based on raw profit alone; save integrity is maintained via deterministic hashes to deter trivial tampering while recognizing local execution.

---

## 2. Company & Starting Scenario: GreenBasket Market

### 2.1 Corporate Context [CONFIRMED]
- **Company:** GreenBasket Market
- **Sector:** Regional retail grocer with omnichannel store and home delivery operations.
- **Current Situation (Period 0):** Facing a classic "profitless growth" squeeze:
  - Revenue increased by 12.0% (from 100,000 CU to 112,000 CU).
  - Net profit decreased by 8.0% (from 12,000 CU to 11,040 CU).
  - Operating margin declined from 12.0% to ~9.857% (provisional display 9.86%).
  - Customer complaints have spiked from 40 to 96 (driven predominantly by 62 late/failed delivery incidents).
  - Customer Satisfaction (CSAT) fell from 76 to 68.
  - A discount competitor opened 3 brick-and-mortar stores nearby with staple prices ~12% lower (staple index 0.88 vs. GreenBasket 1.00).

### 2.2 Reconciled Baseline Financials (Currency Units & Integer Cents) [CONFIRMED]

| Metric / Line Item | Previous Month ($t = -1$) | Starting Month ($t = 0$) | Delta / Shift | Formula / Source |
|---|---|---|---|---|
| **Orders** | 4,000 units | 4,480 units | +12.0% | Unit order volume |
| **Average Order Price** | 25.00 CU (2,500 ¢) | 25.00 CU (2,500 ¢) | 0.0% | Baseline price |
| **Revenue** | 100,000.00 CU (10,000,000 ¢) | 112,000.00 CU (11,200,000 ¢) | +12.0% | Orders $\times$ Price |
| **Unit Purchasing Cost** | 13.50 CU (1,350 ¢) | 14.00 CU (1,400 ¢) | +3.70% | Supplier COGS per unit |
| **COGS** | 54,000.00 CU (5,400,000 ¢) | 62,720.00 CU (6,272,000 ¢) | +2.00 pp rev share | Orders $\times$ Unit Cost |
| **Labour** | 18,000.00 CU (1,800,000 ¢) | 19,600.00 CU (1,960,000 ¢) | -0.50 pp rev share | 14 staff $\times$ 1,400 CU/head |
| **Delivery** | 6,500.00 CU (650,000 ¢) | 8,800.00 CU (880,000 ¢) | +1.36 pp rev share | Fleet (6,400) + Overflow (192 $\times$ 12.50) |
| **Marketing** | 3,500.00 CU (350,000 ¢) | 3,840.00 CU (384,000 ¢) | -0.07 pp rev share | Marketing budget |
| **Other Fixed** | 6,000.00 CU (600,000 ¢) | 5,608.00 CU (560,800 ¢) | -0.64 pp rev share | Facilities / admin fixed |
| **Carrying Cost** | *(in other)* | 392.00 CU (39,200 ¢) | - | Stock (1,120) $\times$ 14.00 $\times$ 2.5% |
| **Total Costs** | 88,000.00 CU (8,800,000 ¢) | 100,960.00 CU (10,096,000 ¢) | +2.14 pp rev share | Sum of all cost lines |
| **Net Profit** | 12,000.00 CU (1,200,000 ¢) | 11,040.00 CU (1,104,000 ¢) | -8.0% | Revenue $-$ Total Costs |
| **Profit Margin** | 12.000% | 9.857143% | -2.14 pp | Profit / Revenue |

### 2.3 Operational & Balance Sheet Starting State ($t = 0$) [CONFIRMED]
- **Cash (Operating):** 25,000.00 CU (2,500,000 cents).
- **Investment Fund (Restricted):** 12,000.00 CU (1,200,000 cents).
- **Inventory Stock:** 1,120 units on hand. Carrying cost rate: 2.5% of inventory value per period.
- **Workforce:**
  - Store staff: 10 employees.
  - Delivery drivers: 4 employees.
  - Compensation: 1,400.00 CU per employee per period.
- **Delivery Fleet & Capacity:**
  - Delivery share: 40% of orders require home delivery ($4,480 \times 0.4 = 1,792$ deliveries).
  - Driver delivery capacity: 4 drivers $\times$ 400 = 1,600 deliveries.
  - Fleet fixed cost: 6,400.00 CU (1,600.00 CU per vehicle/driver unit).
  - Overflow deliveries: $\max(0, 1,792 - 1,600) = 192$ deliveries.
  - Cost per overflow delivery: 12.50 CU (premium outsourced logistics / spot couriers).
  - On-time delivery (OTD): $100 - (192 / 1,792) \times 100 = 89.2857\%$ (display 89.29%).

---

## 3. Core Engine Architecture & Governing Rules

### 3.1 Strict Layer Isolation [DECIDED RULE]
1. `src/core/`: Contains the pure, deterministic simulation engine, world state, clock, money math, RNG, and guards.
   - **Enforced Rule:** Must NEVER import from `src/content`, `src/session`, `src/learning`, or `src/ui`.
2. `src/rules/retail/`: Retail domain logic, elasticity curves, operational capacity formulas, cost build-ups, and accounting rules.
3. `src/content/`: Immutable scenario specifications, evidence packs, and catalogue data.
4. `src/session/`: Student session management, plan drafting, rationale recording, diagnosis revisions, and self-assessments.
5. `src/persistence/`: Snapshot serialization, checksum validation, checkpointing, and branch management.
6. `src/learning/`: Rubrics, pedagogical evaluation, learning objectives, reflection prompts, and guidance.
7. `src/ui/`: Interactive user interface, dashboards, executive summaries, decision forms, and visualization.

### 3.2 Time & Clock Progression [CONFIRMED]
- **Clock representation:** `{ period: number, phase: "planning" | "operating" }`.
- **Phase transition graph:**
  $$\text{Period } t \ (\text{planning}) \xrightarrow{\text{commitPlan()}} \text{Period } t \ (\text{operating}) \xrightarrow{\text{stepPeriod()}} \text{Period } t+1 \ (\text{planning})$$
- **Exactly-Once Guard:**
  - Committing decisions is only permitted during `planning`.
  - Stepping the simulation is only permitted during `operating`.
  - Double step or double commit within the same period is strictly rejected with `ClockError`.

### 3.3 Monetary Rounding Policy [DECIDED RULE]
- Monetary values are held as signed 64-bit integer cents (1 CU = 100 cents).
- Line items are rounded half-up once at the line level. Ties round toward $+\infty$ ($0.5 \to 1$, $2.5 \to 3$, $-2.5 \to -2$).
- 15-significant-digit floating point guard prevents IEEE 754 precision artifacts before rounding.
- Physical units (orders, deliveries, stock units) round once, half-up.
- Percentages are NOT rounded internally; the UI rounds to 1 or 2 decimal places for display.
- Division by zero returns `0`; margin at zero revenue returns `"n/a"`.

### 3.4 Deterministic Pseudo-Randomness [CONFIRMED]
- Seeded generator: Tommy Ettinger's `mulberry32` algorithm.
- Complete 32-bit state is preserved in `WorldRecord.rngState` and serialized in snapshots.
- Same seed produces identical numeric trajectories.

### 3.5 Persistence & Save Verification [CONFIRMED]
- Save format identifier: `business-worlds-save`, version 1.
- Canonical JSON serialization (lexicographically sorted object keys) guarantees deterministic output text.
- Checksum: SHA-256 hex digest of `{ formatVersion, world, session }`.
- Tamper detection: Any modification of bytes, numbers, or states triggers `CHECKSUM_MISMATCH`.
- Rejection of invalid structures: Even if checksum matches, schema violations trigger `INVALID_RECORD`.
- **Strict Prohibition:** Stored "gate" fields (`revisionGatePending`, `gate`, etc.) must NEVER exist in `WorldRecord`. Gate status is always dynamically derived.

---

## 4. Decision Spaces & Operational Mechanics

### 4.1 Decision Space Structure (Increment 2) [RECONSTRUCTED]
The player submits a plan consisting of discrete decision items during the `planning` phase:
1. **Pricing Decisions:**
   - Base average selling price ($P$, starting at 25.00 CU).
   - Optional staple product pricing adjustment vs. competitor staple index.
2. **Workforce & Operations Management:**
   - Store staffing adjustment ($\Delta S$, hiring/firing store staff; capacity impacts in-store order handling).
   - Driver fleet adjustment ($\Delta D$, hiring/firing delivery drivers; 1 driver = +400 delivery capacity, +1,600 CU fixed fleet cost, +1,400 CU labour cost).
3. **Marketing Budget:**
   - Period marketing allocation ($M$, starting at 3,840 CU). Drives brand awareness, acquisition, and order volume.
4. **Inventory & Purchasing Policy:**
   - Replenishment order quantity ($Q_{\text{order}}$).
   - Lead time: Standard 1 period or expedited. Stockout penalties apply if demand exceeds stock on hand.
5. **Capital & Liquidity Management:**
   - Transfer/release from restricted Investment Fund to operating Cash.
   - Restructuring penalty: 10% administrative liquidation fee deducted from released capital (T36).
6. **Market Investigation Orders:**
   - Free evidence requests (EP1–EP6, quota enforced).
   - Paid intelligence purchases (PAID-SURVEY at 800 CU, PAID-MYSTERY at 600 CU, PAID-PRICE at 1,000 CU; 1-period arrival lead time).

### 4.2 Demand and Price Sensitivity Modeling (Increment 3) [PROVISIONAL / RECONSTRUCTED]
- Baseline order demand $D_0 = 4,480$.
- Price elasticity of demand: $\varepsilon_p = -1.2$ nominal (uncertain range $[-1.6, -0.8]$).
- Competitor interaction (Rule R-C2): Competitor operates 3 stores with staple index 0.88. Competitor pricing and promotional drift exert downward pressure on GreenBasket sales mix if price gap widens.
- Customer satisfaction feedback loop: CSAT reflects delivery reliability (on-time delivery rate) and pricing fairness. Sustained poor delivery degrades CSAT, triggering customer churn in subsequent periods.

### 4.3 Inventory, Purchasing, and Operating Costs (Increment 4) [RECONSTRUCTED]
- **Cost of Goods Sold (COGS):** $\text{Orders} \times \text{Unit Cost}$ (adjusted for volume discounts or supplier price shocks).
- **Inventory Balance:** $\text{Stock}_{t} = \text{Stock}_{t-1} + \text{Receipts}_t - \text{Orders}_t$.
- **Carrying Cost:** $\text{Stock}_t \times \text{Unit Cost} \times 0.025$ (2.5% per period).
- **Delivery Build-up:**
  $$\text{Deliveries} = \text{roundHalfUp}(\text{Orders} \times 0.40)$$
  $$\text{Capacity} = \text{Drivers} \times 400$$
  $$\text{Overflow} = \max(0, \text{Deliveries} - \text{Capacity})$$
  $$\text{Delivery Cost} = (\text{Drivers} \times 1,600 \text{ CU}) + (\text{Overflow} \times 12.50 \text{ CU})$$
  $$\text{OTD} \% = 100 - (\text{Overflow} / \text{Deliveries}) \times 100$$
- **Labour Build-up:** $(\text{Store Staff} + \text{Drivers}) \times 1,400 \text{ CU}$.

### 4.4 Financial Accounting & Period Progression (Increment 5) [CONFIRMED]
- Strict accounting identity:
  $$\text{Total Costs} = \text{COGS} + \text{Labour} + \text{Delivery} + \text{Marketing} + \text{OtherFixed} + \text{Carrying}$$
  $$\text{Net Profit} = \text{Revenue} - \text{Total Costs}$$
  $$\text{Cash}_t = \text{Cash}_{t-1} + \text{Net Profit}_t - \text{Capex/Evidence}_t + \text{NetFundRelease}_t$$

---

## 5. Events, Restructuring & Outcomes

### 5.1 Scripted & Consequential Events (Increment 6) [CONFIRMED / RECONSTRUCTED]
- Events are appended to `WorldRecord.events` with strictly ascending integer IDs ($1, 2, 3, \dots$).
- Event types include:
  - Macro / Competitor notices (`E1-NOTICE`, competitor promotional discounts, supplier price adjustments).
  - Operational notices (fleet breakdowns, weather delays, driver availability).
  - Financial & corporate restructure markers (`RESTRUCTURED`).

### 5.2 Restructuring & Emergency Liquidity (Increment 7) [CONFIRMED]
- Emergency capital release from Investment Fund carries a strict 10% fee (T36).
  $$\text{Net Cash Added} = \text{Release} - \text{centsTimesRate}(\text{Release}, 0.10)$$
- **Revision Marker Requirement:** Restructuring triggers an event in `world.events`. Before any subsequent plan commitment or simulation step can execute, the student must complete a corresponding diagnosis revision entry in `session.diagnosisLog` targeting that event (`forEvent: eventId`).
- **Voluntary Review:** Becomes accessible after 6 completed operating periods (from period 7 onwards). Executing `recordVoluntaryReview` appends a `VOLUNTARY_REVIEW` event. **Reconciled Requirement:** The optional six-period reflection/review mechanism is strictly separate from stagnation and does **NOT** reset the 18-period stagnation counter.

### 5.3 Outcome Classification Precedence (Increment 7) [CONFIRMED]
At the conclusion of each period or terminal boundary, run state and outcome are classified under strict precedence (**F1 > F2 > T > O**):
1. **F1: Insolvency:** Operating cash $< 0$ and insufficient liquid reserves in Investment Fund to cover deficit (`totalLiquidity < 0`), or closed insolvent.
2. **F2: Sustained Loss:** Continuous loss streak meets or exceeds distress threshold (`lossStreak >= 3`, where net profit $< 0$ for 3 consecutive periods), or operating cash is negative (`cash < 0`) with liquid reserves remaining.
3. **T: Turnaround:** Maintained turnaround qualification criteria for **three (3) consecutive periods** (`qualifyingStreak >= 3`):
   - Margin $\ge 10.5\%$
   - On-Time Delivery $\ge 95.0\%$
   - CSAT $\ge 75.0$
4. **O: Other / Stagnation:** All other runs, including active progression or stagnation reached at $\ge 18$ periods without turnaround (`stagnationCounter >= 18`).

---

## 6. Strategic Test Archetypes & Calibration Package T45

### 6.1 The Twelve Strategy Scripts [CONFIRMED]
The evaluation suite relies on twelve explicit strategic paths:
1. **ST1 — Do Nothing:** Keep all starting decision variables constant.
2. **ST2 — Service First:** Prioritize driver capacity and on-time delivery to restore CSAT (5 drivers).
3. **ST3 — Capacity Heavy:** Rapidly expand fleet and store staffing to eliminate any risk of bottleneck (6 drivers, 12 staff, 5,000 CU marketing).
4. **ST4 — Cost First:** Cut staffing, marketing, and delivery capacity to restore profit margin aggressively (3 drivers, 8 staff, 2,000 CU marketing, 26.00 CU price).
5. **ST5 — Price War:** Slash staple and general prices to directly match competitor discount index (22.00 CU price).
6. **ST6 — Marketing Led:** Ramp up marketing spend to drive top-line order expansion (7,680 CU marketing).
7. **ST7 — Balanced:** Moderate price tweak (25.50 CU), balanced fleet expansion (5 drivers), targeted cost control (3,500 CU marketing).
8. **ST8 — Lean Cash:** Minimize cash outflows, operating near zero buffer without drawing Investment Fund (4 drivers, 9 staff, 2,500 CU marketing).
9. **ST9 — Over-Investor:** Deplete Investment Fund immediately on large-scale fleet and marketing bets (draw 10,000 CU, 7 drivers, 14 staff, 8,000 CU marketing).
10. **ST10 — Staged Investor:** Measured drawdowns from Investment Fund timed with capacity bottlenecks (draw 2,000 CU at period 1, 5 drivers).
11. **ST11 — Late Adopter:** Delay strategic pivot until period 4 after observing market evidence (baseline periods 1–3, balanced ST7 plan from period 4).
12. **ST12 — Restructure Path:** Undertake formal balance sheet restructure and emergency fund draw at period 7 with voluntary review.

### 6.2 Approved T45 Calibration Package Architecture [CONFIRMED SPECIFICATION]
The authentic T45 calibration matrix evaluates the simulation across 36-period lifecycles:
- **Scope:** 12 strategy scripts (ST1–ST12) $\times$ 14 configurations per strategy = 168 configurations per pass.
- **Pass Structure:** Two passes (Pass 1 seed 42, Pass 2 seed 101) = **336 executions total**.
- **Configuration Taxonomy per Pass (168 Total):**
  - **12 Baseline Configurations (B):** `B:STk:base` for $k \in \{1..12\}$. Scripted events active (`eventsEnabled: true`), neutral model parameters.
  - **12 Matched Event-Off Configurations (M):** `M:STk:base` for $k \in \{1..12\}$. Scripted events disabled (`eventsEnabled: false`), replaying B's non-event decision log element-by-element.
  - **144 Sensitivity Configurations (S):** `S:STk:S01` through `S:STk:S12` for $k \in \{1..12\}$. Scripted events active, applying the 12 sensitivity settings.
- **The Twelve Sensitivity Settings (S01–S12) using ±20% Effect-From-Neutral:**
  - Pair 1 (Price Elasticity $\varepsilon_p$, neutral $-1.20$): `S01` = $-1.44$ (+20%), `S02` = $-0.96$ (-20%)
  - Pair 2 (Competitor Sensitivity $k_{\text{comp}}$, neutral $0.35$): `S03` = $0.42$ (+20%), `S04` = $0.28$ (-20%)
  - Pair 3 (Marketing Coefficient $k_{\text{mkt}}$, neutral $0.15$): `S05` = $0.18$ (+20%), `S06` = $0.12$ (-20%)
  - Pair 4 (Wholesale Unit Cost $C_{\text{unit}}$, neutral $1,400$ cents): `S07` = $1,680$ cents (+20%), `S08` = $1,120$ cents (-20%)
  - Pair 5 (Delivery Overflow Surcharge $C_{\text{overflow}}$, neutral $1,250$ cents): `S09` = $1,500$ cents (+20%), `S10` = $1,000$ cents (-20%)
  - Pair 6 (CSAT Retention Sensitivity $k_{\text{csat}}$, neutral $0.005$): `S11` = $0.006$ (+20%), `S12` = $0.004$ (-20%)

### 6.3 Approved Acceptance Gates & Calibration Outcomes [AUDIT STATUS]
1. **Strategy Distinctness: [PASSED]**
   - Compares the first six periods' non-event decision logs across 5 categories: pricing, marketing, staffing, operations, and investment.
   - Two strategies are distinct when at least two of these five category vectors differ.
   - Requirement: At least two baseline strategies achieving T must form a distinct pair.
   - *Result:* ST2 and ST7 both achieve T and differ in pricing (25.00 vs 25.50 CU) and marketing (3,840 vs 3,500 CU). Gate passed.
2. **Outcome Distribution: [FAILED — Requires Owner Decision]**
   - Requirements: At least two distinct baseline strategies achieve T; at least two strategies achieve F1 or F2; ST1 must not achieve T.
   - *Result:* 5 strategies achieve T (ST2, ST7, ST10, ST11, ST12); ST1 achieves O (non-T); but only **1** strategy achieves F1/F2 in baseline (ST5 achieved F1). Requires owner review of austerity/over-investor cost structures to induce an additional failure.
3. **Option Intersection: [FAILED — Requires Owner Decision]**
   - Requirement: No single option may appear in every class-T baseline strategy across the 12 established option identities over 36 periods.
   - *Result:* `DRIVERS_INCREASE` ($D > 4$) and `STAFF_HOLD` ($S = 10$) appear in all 5 class-T baseline strategies.
4. **Model Instability (U1 and U2): [PASSED]**
   - Scoped formally to ST1 and ST7.
   - U1: Requires both settings of one sensitivity pair to produce T-flips on ST7. (Result: `u1Triggered = false`).
   - U2: Applies when ST1 baseline is non-T and any of its 12 sensitivity settings becomes T. (Result: `u2Triggered = false`).
5. **Matched Event Comparison: [PASSED]**
   - Replays B's non-event logs in M with events disabled. Logs verified element-by-element; adverse event effects flagged in 8/12 strategies.
6. **Deterministic Reproducibility: [PASSED]**
   - All 168 unique configurations verified 100% byte-for-byte identical across full 36-period reruns.

---

## 7. Educational & Learning Architecture (Increment 10)

### 7.1 Learning Dimensions & Rubric [CONFIRMED]
The simulation evaluates student learning across structured business dimensions:
1. **Problem Diagnosis:** Distinguishing symptoms (profit decline) from underlying causes (purchasing unit cost increases and delivery overflow surcharges).
2. **Evidence-Based Reasoning:** Citing relevant evidence packs (EP1–EP6, paid packs) in rationales rather than making ungrounded assertions.
3. **Strategic Alignment:** Coherence between stated goals and tactical decisions across marketing, pricing, and operations.
4. **Risk & Trade-off Awareness:** Explicit recognition of liquidity constraints, driver capacity limits, and competitive threat.
5. **Reflective Learning:** Revising diagnoses after unexpected events or adverse period outcomes.

### 7.2 Guidance Integrity (Rule N17) [CONFIRMED]
- The model rationale and rubric guidance must NOT require students to analyze or solve complaint categories that the simulation engine does not model (such as damaged items or missing goods, which are strictly historical context in EP3).

---

## 8. Specification Gaps & Safe Implementation Assumptions

The following parameters are provisional design assumptions (PDAs) that must be calibrated in the simulation engine:
1. **Price Elasticity Non-linearity:** Standard constant elasticity $Q = Q_0 (P/P_0)^{\varepsilon_p}$ with clipping at price bounds $[15.00, 35.00]$ CU.
2. **Marketing Response Curve:** Diminishing returns logarithmic curve $\Delta Q = k_m \ln(M / M_0)$.
3. **CSAT Dynamics:** Moving average decay weighted by recent delivery reliability and pricing relative to competitor.
4. **Supplier Pricing Volatility:** Scripted unit purchasing cost fluctuations occurring in mid-periods.
