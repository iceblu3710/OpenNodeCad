# OpenNodeCAD Delivery Plan

## Phase 0 — Baseline Verification
- Wire current sample graph, worker, and viewer into a smoke-test harness.
- Validate build tooling (Vite) and ensure worker bundling with transferable arrays works in dev and prod.
- Maintain `docs/perf/baseline.md` with preview latency metrics captured via `scripts/benchmarks/sample-preview-baseline.mjs` and expose the benchmark via `npm run preview:benchmark` (target <150 ms first pixel).

## Phase 1 — Node Editor Foundations
- Integrate React Flow for DAG editing (nodes, ports, edges, selection state).
- Build graph state model with undo/redo, parameter schema, and dirty-node tracking hooks.
- Render node cards as accessible buttons with dirty-state indicators and selection callbacks to drive property panels.
- Implement property panel with debounced updates that dispatch `{graph, detail}` to the worker; ensure UI reflects typed parameter inputs and placeholder state.

## Phase 2 — Evaluation Pipeline Enhancements
- Expand node registry (primitives, transforms, booleans, extrusions, utility nodes) with validators and canonical params.
- Add hash-based memoization, dirty subtree invalidation, and preview/export detail tiers.
- Harden worker error handling: per-node try/catch, propagated diagnostics, cached last-good mesh.

## Phase 3 — Persistence & Export
- Implement IndexedDB storage for graphs and user prefs; add `.onc.json` import/export.
- Add STL/OBJ/GLTF export path in worker using `@jscad/io` and Three exporters.
- Provide template gallery (mini-graphs) for onboarding and validation scenes.

## Phase 4 — Quality & Performance
- Unit tests for node evaluators, hash stability, and graph serialization.
- Integration tests covering worker↔renderer round-trip and undo/redo flows.
- Latency and perf harness: synthetic depth/fanout graphs, preview vs. export benchmarks, success criteria <150 ms preview.
- Release checklist automation (docs, changelog entries, perf notes per feature).
- Standardize automated test runs via `npm test` (Vitest).
