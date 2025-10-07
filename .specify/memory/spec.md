# OpenNodeCAD Specification

OpenNodeCAD is a browser-based node graph editor that builds parametric 3D geometry with **@jscad/modeling** and previews it in **Three.js**. The aim is to pair OpenSCAD-style modeling with a visual, hash-cached DAG that stays interactive in under 150 ms for typical scenes.

---

## Core Objectives
- Deliver instant preview feedback via a Web Worker + Three.js pipeline.
- Keep the node graph deterministic and cacheable (pure DAG semantics).
- Provide fast Preview and higher fidelity Export modes.
- Operate entirely client-side; support offline use.
- Maintain a modular node registry (primitives, transforms, booleans, extrusions).

---

## Tech Stack
| Layer | Technology | Role |
|-------|------------|------|
| UI | React + React Flow / Rete.js | Node graph authoring |
| Renderer | Three.js | Interactive 3D viewport |
| Modeling | @jscad/modeling | Geometry evaluation |
| Worker Bridge | Web Workers | Off-main-thread compute |
| Persistence | IndexedDB (memory fallback) | Graph & prefs storage |
| Export | @jscad/io, Three GLTFExporter | STL / OBJ / GLTF output |
| Testing | Vitest | Unit, integration, smoke suites |

---

## Architecture
```
React Node Editor --> Graph JSON --> Web Worker
                            |
                            v
                    @jscad/modeling eval
                            |
                            v
               Float32Arrays (transferables)
                            |
                            v
             Three.js BufferGeometry render
```

---

## Key Modules
- `src/core/graph/` - node definitions, graph store (undo/redo, subscriptions, dirty tracking), persistence helpers, types, hashing.
- `src/worker/` - evaluator + hash cache, preview/export runtime, typed-array conversion, serializers.
- `src/renderer/` - Three.js viewer with grid, axes, and orbit controls.
- `src/ui/` - App shell, React Flow node editor, property panel, export triggers.

---

## Performance Strategy
- Run all geometry evaluation in a Web Worker.
- Transfer typed arrays once per preview update using transferables.
- Recompute only dirty subtrees; hash identical subgraphs by type + canonical params + child hashes + detail.
- Use coarse detail values during interactive edits; allow higher detail for exports.
- Debounce UI inputs and coalesce worker requests.
- Record preview latency baselines in `docs/perf/baseline.md`; keep typical scenes under 150 ms to first pixel.
- Benchmark regularly with `npm run preview:benchmark` (driven by `scripts/benchmarks/preview-latency.ts`).
- Cover core flows with `npm test` (Vitest) including worker runtime, exports, persistence, and UI interactions.

---

## MVP Node Set
**Primitives:** cube, sphere, cylinder, torus  
**Transforms:** translate, rotate, scale, mirror  
**Booleans:** union, subtract, intersect  
**Extrusions:** linearExtrude, rotateExtrude  
**Utilities:** color, parameter (slider/input)

---

## Folder Layout (selected files)
```
open-node-cad/
|-- src/
|   |-- core/graph/
|   |   |-- index.ts
|   |   |-- persistence.ts
|   |   |-- sample.ts
|   |   |-- store.ts
|   |   |-- types.ts
|   |   `-- __tests__/
|   |       |-- graph-store.test.ts
|   |       `-- persistence.test.ts
|   |-- worker/
|   |   |-- eval.worker.ts
|   |   |-- evaluator.ts
|   |   |-- runtime.ts
|   |   |-- serializers.ts
|   |   `-- __tests__/
|   |       |-- cache.test.ts
|   |       |-- error-propagation.test.ts
|   |       |-- eval.worker.smoke.test.ts
|   |       `-- export.test.ts
|   |-- renderer/
|   |   `-- viewer.ts
|   |-- ui/
|   |   |-- App.tsx
|   |   |-- NodeEditor.tsx
|   |   |-- PropertyPanel.tsx
|   |   `-- __tests__/
|   |       |-- NodeEditor.test.tsx
|   |       `-- PropertyPanel.test.tsx
|   `-- main.tsx
|-- docs/perf/baseline.md
|-- docs/release/checklist.md
|-- scripts/benchmarks/preview-latency.ts
|-- scripts/benchmarks/sample-preview-baseline.mjs
|-- package.json
`-- vite.config.ts
```

---

## Kickoff Goals
- [ ] Worker <-> Three.js bridge.
- [ ] 3 sample nodes: cube, translate, union.
- [ ] Live preview mesh updates.
- [ ] Graph save/load JSON.
- [ ] Export STL button.

---

## Node Editor UX
- Nodes render as accessible buttons labeled `id: type`, enabling keyboard navigation and Testing Library queries.
- Dirty nodes expose `data-dirty="true|false"` for visual and automated feedback.
- Node selection triggers `onSelectNode(nodeId)` callbacks to sync the property panel.

## Property Panel
- Show a placeholder when no node is selected.
- Render labeled inputs (`size X/Y/Z`, `center`) for cube nodes; updates are debounced before dispatch.
- Debounced updates mutate the graph store and schedule worker previews via `{graph, detail}` payloads.

## Worker Runtime & Export
- `evaluateGraph` returns `{ geometry, hash }`, caching identical subtrees between runs.
- `runtime.ts` handles both `preview` (typed arrays) and `export` (STL / OBJ / GLTF blobs) requests while tracking the last-good mesh.
- Successful responses include a root hash; failures emit `[nodeId] ...` messages along with `lastGoodHash` so the UI can recover gracefully.

## Persistence
- `persistence.ts` stores the active `GraphDocument` in IndexedDB, falling back to in-memory storage when IndexedDB is unavailable.
- Saves stamp `meta.updatedAt`; tests validate round-trips, overwrites, and fallback behaviour.
- App bootstrap hydrates from persistence and autosaves after successful previews so state survives reloads.
