# Delivery Plan — v0.5 “Parity Pass”

## Phase 0 — Foundation Check (done)
- Baseline preview latency harness (`npm run preview:benchmark`).
- Worker↔viewer smoke tests, persistence bootstrap, export plumbing.

## Phase 1 — v0.5-a Syntax & Semantics
- Deliver OpenSCAD parser package (`/packages/oscad-parser/`) with Chevrotain grammar.
- AST → IR pipeline with constant folding, comprehension desugaring, control-flow lowering.
- Implement modules/functions, scoping, `$` specials, `use/include`, `echo/assert` logging.
- Add debugger tooling (AST/IR visualizers, compile logs).

## Phase 2 — v0.5-b Geometry Core
- Extend node registry to cover OpenSCAD primitives, transforms, CSG, extrusions, projection.
- Map IR lowering to new nodes; respect `$fa/$fs/$fn`.
- Implement render modifiers (# % ! *) as preview metadata.
- Validate through targeted conformance assets (primitives, transforms, CSG).

## Phase 3 — v0.5-c Advanced Ops
- Add minkowski, hull, multmatrix, resize, offset, surface/import pipelines.
- Wire text2D with font fallback (Noto Sans + Hershey).
- Support import() for STL/AMF/OFF/OBJ/DXF/SVG (sandboxed to `/assets` or user picker).
- Expand node validators, UI schemas, and performance notes.

## Phase 4 — v0.5-d Conformance & Harness
- Build `/assets/conformance` suites (language, primitives, transforms, CSG, extrusions, advanced, IO).
- Implement browser test page `/tests/index.html` with report generation (JSON + HTML + thumbnails).
- Add Playwright headless runner for CI; integrate optional STL/PNG goldens & Hausdorff/SSIM metrics.
- Final acceptance: 100% language suite, ≥95% geometry suite within tolerances, downloadable report.

## Phase 5 — Release Operations
- Update README with parity features, benchmark outputs.
- Maintain `docs/release/checklist.md` and capture performance note template per release.
- Tag v0.5 once conformance gate passes; publish report artifacts.
