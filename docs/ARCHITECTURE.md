# BUSINESS WORLDS — SYSTEM ARCHITECTURE SPECIFICATION

**Document Version:** 1.0.0  
**Status:** Living Technical Blueprint  
**Date:** 2026-11-15  

---

## 1. Architectural Philosophy and Design Principles

Business Worlds is architected around strict separation of concerns, deterministic execution, and educational utility. The software is organized into decoupled layers where core domain logic is independent of UI, session data, and persistence media.

### Core Architectural Rules:
1. **Engine Independence:** The core simulation engine (`src/core/`) must never import or depend on session records, evidence content, learning rubrics, or UI modules.
2. **Deterministic Reproducibility:** Given the same starting world state, seed, and sequence of player decisions, the engine must produce byte-for-byte identical state trajectories across platforms.
3. **No Stored Derived State:** Derived values (such as turnaround qualification, revision gates, or display percentages) must never be serialized into persistent world state. They are calculated dynamically.
4. **Single Source of Accounting Truth:** Monetary calculations strictly use integer cents with half-up line-level rounding as defined in the approved monetary rounding policy. Floating-point arithmetic is forbidden for currency.
5. **Phase-Guarded Clock Execution:** Time advances via explicit two-phase transitions `(t, planning) -> (t, operating) -> (t+1, planning)` with exactly-once execution guarantees.

---

## 2. High-Level System Architecture

```mermaid
graph TD
    UI["Presentation Layer (src/ui/)"] --> Session["Session Layer (src/session/)"]
    UI --> Content["Scenario & Evidence Content (src/content/)"]
    UI --> Learning["Learning & Assessment Engine (src/learning/)"]
    UI --> Engine["Core Simulation Engine (src/core/engine/)"]

    Session --> Persistence["Persistence & Snapshots (src/persistence/)"]
    Session --> Gates["Session Gates (src/session/gates/)"]
    Gates --> World["World State (src/core/world/)"]

    Engine --> Rules["Business & Retail Rules (src/rules/retail/)"]
    Engine --> World
    Engine --> Clock["Clock & Phases (src/core/clock/)"]
    Engine --> Money["Integer Money & Rounding (src/core/money.ts)"]
    Engine --> RNG["Seeded Mulberry32 RNG (src/core/rng.ts)"]

    Persistence --> World
    Persistence --> Session
    Persistence --> Checksum["Canonical JSON & SHA-256 (src/core/sha256.ts)"]
```

---

## 3. Layer Breakdown and Responsibilities

### 3.1 Core Layer (`src/core/`)
The foundation of the simulation engine. Zero external dependencies beyond Node/TypeScript built-ins.
- **Clock (`src/core/clock/`):** Implements `Clock` state `{ period, phase }` and transition functions `clockAfterCommit()` and `clockAfterStep()`. Enforces that operations only occur in valid phases.
- **Money (`src/core/money.ts`):** Integer cent math, `roundHalfUp()` with 15-significant-digit floating-point guard, `centsTimesRate()`, `marginPercent()`, `safeDivide()`.
- **RNG (`src/core/rng.ts`):** 32-bit seeded PRNG (`mulberry32`), state serializable as a single unsigned 32-bit integer.
- **World (`src/core/world/`):** Definition of `WorldRecord`, `PeriodResult`, `EventLogEntry`, `RunState`, validation schemas (`validate.ts`), and immutable state constructors.
- **Guards & Serialization (`src/core/guards.ts`, `src/core/json.ts`, `src/core/sha256.ts`):** Type guards, canonical key-sorted JSON serializer, and FIPS 180-4 SHA-256 implementation.
- **Engine Execution (`src/core/engine/`):** Command dispatch, plan commitment validator, and period stepping orchestrator.

### 3.2 Retail Business Rules (`src/rules/retail/`)
Pure domain business logic decoupled from state storage:
- **Demand & Elasticity (`demand.ts`):** Calculates order volume based on baseline demand, price elasticity, marketing spend response, competitor price disparity (R-C2), and CSAT loyalty multipliers.
- **Operations & Logistics (`operations.ts`):** Driver capacity limits, overflow delivery routing, outsourced spot rates, fixed fleet costs, and on-time delivery percentages.
- **Inventory & Purchasing (`inventory.ts`):** Replenishment arrival, stock depletion, stockout handling, carrying cost accrual, and supplier unit purchasing cost fluctuations.
- **Workforce Management (`workforce.ts`):** Store staffing capacity, driver requirements, wage expenses, hiring lead times, and severance.
- **Financial Statements (`finance.ts`):** Income statement aggregation, cash flow reconciliation, restricted fund interest/drawdowns, and liquidation fee calculation.

### 3.3 Content Layer (`src/content/`)
Read-only educational scenarios and investigation evidence packs:
- **Scenario Loader (`scenario.ts`):** Parses and validates `scenario.json`, verifying all starting figures and internal balance sheet identities.
- **Evidence Loader (`evidence.ts`):** Reconciles free packs (EP1–EP6) and paid packs (survey, mystery shopping, price test) against scenario baseline data. Enforces required notes and non-modeled category disclaimers.

### 3.4 Session & Workflow Layer (`src/session/`)
Maintains the student's interactive journey:
- **Session Record (`sessionRecord.ts`):** Decision history with student rationales, diagnosis log, self-assessments, and in-flight draft plan.
- **Gates (`src/session/gates/`):** Dynamically computes whether the student is blocked from proceeding:
  - *Restructure Revision Gate:* Enforces that a restructuring event in `world.events` must have a corresponding diagnosis revision in `session.diagnosisLog` before the next plan commit.
  - *Investigation Quota Gate:* Enforces limits on free evidence investigations.
  - *Voluntary Review Gate:* Unlocks voluntary review command after 6 completed periods (period 7+).

### 3.5 Persistence Layer (`src/persistence/`)
Save game and snapshot subsystem:
- **Snapshot (`snapshot.ts`):** Serializes `{ format, formatVersion, checksum, world, session }` into canonical JSON. Validates checksum integrity on load and verifies internal schema consistency.
- **Save Management & Checkpoints:** Supports branch points, autosaves per period, and rollback for pedagogical exploration.

### 3.6 Learning & Feedback Layer (`src/learning/`)
Pedagogical assessment engine:
- **Diagnosis Evaluation:** Checks whether the player identified root causes (cost inflation, delivery bottleneck) vs. symptoms.
- **Evidence Integration:** Evaluates whether decisions are supported by cited evidence packs.
- **Rubrics & Debrief:** Generates feedback reports at checkpoints and end-of-sim.

### 3.7 Presentation Layer (`src/ui/`)
Modern, responsive user interface:
- **Executive Dashboard:** High-level KPIs (Revenue, Profit, Margin, Cash, CSAT, On-Time Delivery).
- **Financial Statements:** Detailed Income Statement and Balance Sheet drilldowns.
- **Operations Center:** Delivery logistics, fleet capacity, overflow tracking, and inventory status.
- **Market & Competitor Radar:** Price comparison, competitor store tracking, and customer survey findings.
- **Decision & Strategy Studio:** Interactive inputs for pricing, hiring, fleet, marketing, purchasing, and fund management with instant financial impact previews.
- **Learning & Diagnosis Notebook:** Structured workspace for recording hypotheses, citing evidence, and conducting period self-reflections.

---

## 4. Execution Flow & State Machine

```mermaid
sequenceDiagram
    autonumber
    actor Student as Player / Student
    participant UI as Presentation (src/ui/)
    participant Session as Session Record
    participant Gates as Gate Validator
    participant Engine as Simulation Engine
    participant Rules as Retail Rules
    participant World as World Record

    Note over Student,World: Phase: (t, planning)
    Student->>UI: Adjusts decisions (Price, Fleet, Staff, Purchasing)
    UI->>Session: Updates live draft plan
    UI->>Rules: Calculates preview / pro-forma impact
    Rules-->>UI: Returns projected cash, capacity, and margin
    
    Student->>UI: Enters rationales and clicks "Commit Plan"
    UI->>Gates: Check Revision Gates & Preconditions
    alt Gate Blocked (e.g. Unaddressed Restructure)
        Gates-->>UI: Rejection with pedagogical requirement
        UI-->>Student: Prompts student to revise diagnosis
    else Gate Cleared
        Gates-->>Engine: Authorize commit
        Engine->>World: clockAfterCommit() -> (t, operating)
        Engine->>Session: Append draft to decisionHistory
        
        Note over Student,World: Phase: (t, operating)
        UI->>Engine: stepPeriod(committedPlan)
        Engine->>Rules: Compute Demand (Price, Marketing, Competitor)
        Engine->>Rules: Compute Operations (Deliveries, Fleet, Overflow)
        Engine->>Rules: Compute Inventory & COGS
        Engine->>Rules: Aggregate Financials (Revenue, Costs, Profit, Cash)
        Engine->>World: Append PeriodResult to history
        Engine->>World: Process Scripted Events & Update Outcome Counters
        Engine->>World: clockAfterStep() -> (t+1, planning)
        Engine->>World: Check Insolvent / Turnaround / Stagnation
        Engine-->>UI: Return updated WorldRecord & Events
        UI->>Student: Present Period Results, Graphs, and Event Alerts
    end
```

---

## 5. Security, Validation, and Data Integrity

1. **Strict Key Verification:** Every JSON parser verifies exact key lists. Unknown or unexpected fields (such as injected bypass flags) throw `ValidationError`.
2. **Defensive Parsing:** All inputs from saves, external files, or user forms are sanitized and bounds-checked.
3. **Immutability of Scenario Content:** Scenario data is frozen and validated against business accounting identities upon load.
4. **No Remote Leaks:** The simulation operates entirely client-side/locally with zero telemetry or paid third-party dependencies.
