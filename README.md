# Business Worlds — The Turnaround Challenge

An educational retail-turnaround simulation prototype. The project models business decisions across demand, competition, inventory, operations, finance, market events, and turnaround outcomes, with a React-based player interface and local save/load support.

## Current status

The MVP implementation is present and under active refinement. The automated checks and production build pass, but the T45 calibration is **not fully passed**: the 336-run matrix executes, with four acceptance gates passing and two remaining failures (outcome distribution and option intersection). The model should therefore be treated as a development prototype, not a validated or production-ready simulation.

## Implemented areas

- Deterministic simulation foundations, seeded random generation, money calculations, and world validation
- Decision and commitment structures
- Demand, competition, inventory, operations, and finance rules
- Market events, outcome classification, and session gates
- Save/load snapshots with checksums
- Learning evaluation and guidance
- React UI for dashboards, decisions, evidence, operations, and financial views

## Tech stack

- React + TypeScript
- Vite
- Vitest

## Run locally

Requires Node.js compatible with the version range in package.json.

    npm ci
    npm run check
    npm run build
    npm run dev

## Verification (local)

- TypeScript checks: passed
- Automated tests: 209 passed
- Production build: passed
- T45 calibration: 336 runs executed; 4 gates passed and 2 gates failed

See docs/DEVELOPMENT_STATUS.md and docs/TESTING.md for details.

## Disclaimer

This is an independently developed educational simulation prototype. It is not a live business, financial, or investment decision system.
