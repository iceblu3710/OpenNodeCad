# OpenNodeCAD Constitution

## Core Principles

### I. Fast Feedback (Non-Negotiable)
Preview interactions must feel instant. Any change that would push typical preview latency beyond 150 ms requires mitigation before merge.

### II. Pure DAG Semantics
Graphs model deterministic, side-effect-free nodes. Hidden state, implicit globals, or order-dependent behavior are prohibited.

### III. Worker-First Evaluation
All geometry computation executes off the main thread. The UI only consumes typed-array payloads delivered via transferables.

### IV. Local-First Delivery
The application must run fully offline in stock browsers. Persistence lives in IndexedDB/local storage; no backend dependencies.

### V. Spec Synchronization (Non-Negotiable)
Specs and plans are living artifacts. Every meaningful change to behavior, scope, or workflow must update `.specify/memory/spec.md` and `.specify/memory/plan.md` within the same work session.

## Delivery Standards
- Maintain deterministic builds: identical graphs and params yield byte-identical meshes.
- Favor small, composable nodes over multi-purpose blocks.
- Keep the node registry whitelisted and versioned; no dynamic code loading.
- Preserve viewer ergonomics: Orbit controls, grid, axes, and sensible camera framing are mandatory.

## Workflow
- Begin work by reviewing the constitution, spec, and plan; adjust the latter two before coding when scope shifts.
- Use the plan to track phases and active tasks; close the loop with test evidence or follow-up actions.
- Document latency impacts and performance notes for every feature.
- Push undo/redo coverage, persistence checks, and export validation alongside functional changes.

## Governance
This constitution supersedes ad-hoc practices. Amendments require explicit updates to spec and plan plus a documented rationale. Violations must be rectified before feature acceptance.

**Version**: 1.0.0 | **Ratified**: 2025-10-06 | **Last Amended**: 2025-10-06
