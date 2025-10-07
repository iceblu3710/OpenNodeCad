# Tasks: OpenNodeCAD MVP Foundations

## Phase 0 — Baseline Verification
- [x] T001 Capture preview latency baseline metrics in `docs/perf/baseline.md`.
- [x] T002 Update `package.json` with `preview:benchmark` script that runs the baseline measurement harness.
- [x] T003 Add worker↔viewer smoke test in `src/worker/__tests__/eval.worker.smoke.test.ts`.

## Phase 1 — Node Editor Foundations
- [x] T004 Create failing graph store tests in `src/core/graph/__tests__/graph-store.test.ts`.
- [x] T005 Implement graph store with undo/redo and dirty tracking in `src/core/graph/store.ts`.
- [x] T006 Author failing React Flow integration tests in `src/ui/__tests__/NodeEditor.test.tsx`.
- [x] T007 Implement `src/ui/NodeEditor.tsx` with React Flow wiring to the graph store.
- [x] T008 Write failing property panel control tests in `src/ui/__tests__/PropertyPanel.test.tsx`.
- [x] T009 Implement `src/ui/PropertyPanel.tsx` with debounced updates dispatching to the worker.

## Phase 2 — Evaluation Pipeline Enhancements
- [x] T010 Add hashing and cache hit tests in `src/worker/__tests__/cache.test.ts`.
- [x] T011 Extend `src/worker/eval.worker.ts` with canonical hashing and dirty-subtree memoization.
- [x] T012 Add error propagation tests in `src/worker/__tests__/error-propagation.test.ts`.
- [x] T013 Implement resilient error handling and last-good mesh caching in `src/worker/runtime.ts`.

## Phase 3 — Persistence & Export
- [x] T014 Write persistence round-trip tests in `src/core/graph/__tests__/persistence.test.ts`.
- [x] T015 Implement IndexedDB persistence module in `src/core/graph/persistence.ts` and wire it into app bootstrap.
- [x] T016 Add export pipeline tests in `src/worker/__tests__/export.test.ts`.
- [x] T017 Implement STL/OBJ/GLTF export handlers in `src/worker/runtime.ts`/`serializers.ts` and UI triggers in `src/ui/App.tsx`.

## Phase 4 — Quality & Performance
- [x] T018 Create preview latency harness in `scripts/benchmarks/preview-latency.ts` and integrate with `preview:benchmark`.
- [x] T019 Document release checklist and performance note template in `docs/release/checklist.md`.
