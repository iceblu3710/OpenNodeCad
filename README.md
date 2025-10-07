# OpenNodeCAD

OpenNodeCAD is a local-first, browser-based node graph editor for building parametric 3D geometry with **@jscad/modeling** and visualising it in **Three.js**. It aims to pair OpenSCAD-style modeling with a visual, hash-cached DAG that stays interactive under 150 ms for typical scenes.

## Project Status
- **Preview:** Offloads all geometry work to a Web Worker; the viewer consumes typed arrays and maintains orbit controls, grid, and axes.
- **Persistence:** Active graph and prefs are saved automatically to IndexedDB (with a memory fallback for environments lacking IDB).
- **Exports:** STL, OBJ, and GLTF exports run inside the worker and stream back `Blob`s for download without blocking the UI.
- **Hash Cache:** Canonical node hashing (type + params + sorted child hashes + detail) ensures identical subgraphs evaluate once.
- **UI:** React Flow-based node editor and a property panel with debounced updates to keep the preview responsive.

## Scripts
- `npm run dev` — Start Vite dev server.
- `npm run build` — Type-check and produce a production build.
- `npm run test` — Run Vitest unit/integration suites (graph store, worker runtime, exports, UI).
- `npm run preview:benchmark` — Measure compute + mesh conversion latency for the sample cube graph.

## Benchmarks
- Preview latency baselines live in `docs/perf/baseline.md`.
- The benchmark harness (`scripts/benchmarks/sample-preview-baseline.mjs`) reports min/p50/avg/p95/max timings over 200 samples.
- Goal: <150 ms from parameter change to first pixel for typical scenes; common primitives stay well below 1 ms compute time.

## Development Notes
- All geometry computation happens in `src/worker/eval.worker.ts` → `src/worker/runtime.ts`.
- The worker responds to `preview` (typed arrays) and `export` (STL/OBJ/GLTF blobs) requests.
- Graph persistence utilities live in `src/core/graph/persistence.ts`; tests ensure round-trips and fallback behaviour.
- The React app (`src/ui/App.tsx`) bootstraps from persistence, subscribes to the graph store, schedules worker previews, and exposes export buttons.

## Roadmap
See `.specify/memory/plan.md` and `.specify/memory/tasks.md` for the active delivery plan and task tracker. Upcoming work includes richer node libraries, `.onc.json` import/export, and performance harnesses for larger graphs.
