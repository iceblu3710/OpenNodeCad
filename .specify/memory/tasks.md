# Tasks: OpenSCAD Parity & Conformance (v0.5)

## Phase 1 — v0.5-a Syntax & Semantics
- [x] T501 Scaffold `/packages/oscad-parser/` with Chevrotain grammar and token set.
- [x] T502 Implement AST builders + parser unit tests covering `/assets/conformance/language`.
- [x] T503 Create IR schema + constant folding/desugaring passes in `src/lang/ir/`.
- [x] T504 Implement module/function evaluation (default/named args, recursion guard, `children()`, `$` specials) with snapshot tests.
- [x] T505 Wire compile pipeline in worker (`compile(scad)` → IR) with logging/echo/assert capture.

## Phase 2 — v0.5-b Geometry Core
- [ ] T506 Extend node registry with polygon2D/text2D/offset2D and polyhedron/surfaceFromGrid/minkowski/hull/projection/multmatrix/resize/renderForce/modifier nodes (validators + UI schemas).
- [ ] T507 Implement IR lowering to node graph for core geometry + rendering modifiers.
- [ ] T508 Respect `$fa/$fs/$fn` in segment policy; add coverage in worker tests.
- [ ] T509 Populate `/assets/conformance/primitives`, `/transforms`, `/csg`, `/extrusions` suites.
- [ ] T510 Verify preview/export via new Vitest integration tests (sample IR → mesh metrics).

## Phase 3 — v0.5-c Advanced Ops
- [ ] T511 Implement import() pipeline for STL/AMF/OFF/OBJ/DXF/SVG (sandboxed paths).
- [ ] T512 Add text2D font fallback with bundled Noto Sans + Hershey support.
- [ ] T513 Implement `surface()` (heightmap/CSV) + tests.
- [ ] T514 Finalise node lowering for `minkowski`, `hull`, `multmatrix`, `resize`, `offset`.
- [ ] T515 Update UI/worker to expose modifier metadata (# % ! *) in preview and export toggles.

## Phase 4 — v0.5-d Conformance & Harness
- [ ] T516 Build `/tests/index.html` harness: manifest loader, compile/eval loop, metrics collection, JSON/HTML report.
- [ ] T517 Capture thumbnails via offscreen renderer and store inline in report.
- [ ] T518 Implement Playwright CLI runner (`scripts/tests/run-conformance.ts`) for CI automation.
- [ ] T519 Integrate optional golden comparison (Hausdorff via WASM, SSIM image diff) when `/assets/baselines` present.
- [ ] T520 Ensure report schema matches spec and persists to IndexedDB + download link.

## Phase 5 — Release Operations
- [ ] T521 Update README with parity architecture & benchmark instructions.
- [ ] T522 Generate inaugural `conformance-report.json` + HTML summary and attach to release artifacts.
- [ ] T523 Run `docs/release/checklist.md` before tagging v0.5 and capture performance note in changelog.
