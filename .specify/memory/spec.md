# OpenNodeCAD Specification — v0.5 “Parity Pass”

OpenNodeCAD evolves into a parity-focused OpenSCAD-compatible engine. Mission: compile and execute OpenSCAD source files, leverage the existing node DAG + @jscad/modeling runtime, and provide a conformance harness that validates geometry against baseline metrics.

---

## 0. Mission & Scope
- Implement a complete OpenSCAD frontend (syntax + semantics) that lowers to the node graph evaluator.
- Expand the node registry to cover OpenSCAD primitives, operators, and modifiers.
- Deliver a conformance test harness that runs every `.scad` in `/assets`, computes geometry metrics, and emits human- and machine-readable reports.
- Maintain existing priorities: fast preview (<150 ms typical), deterministic builds, worker-only compute.

---

## 1. Architecture Additions

### 1.1 OpenSCAD Frontend
- **Parser:** TypeScript grammar using Chevrotain (preferred) or Nearley located at `/packages/oscad-parser/`.
- **AST → IR:** Normalize OpenSCAD AST into a pure IR of expressions, statements, and geometry ops.
- **IR → Node Graph:** Deterministically lower IR nodes to the existing registry (pure functions). Control flow (loops, conditionals) is expanded at compile time.

### 1.2 Execution Model
- **Compile-time pass (Worker):** Evaluate expressions, modules, list comprehensions, scoping, `use`/`include`, `$`-special variables. Results in a closed node graph + constants.
- **Geometry pass:** Reuse current DAG evaluator via @jscad/modeling; return typed arrays for Three.js.
- **Determinism:** Module/function caches keyed by `(argument tuple, body hash)`; no global mutable state.

---

## 2. Language Coverage

### 2.1 Core Syntax & Semantics
- Types: numbers (deg default), bool, `undef`, strings (UTF-8), vectors, nested lists.
- Lexical scoping, OpenSCAD shadowing rules.
- `let()` and `assign()` compile-time bindings.
- Control flow: `if/else`, `for`, `intersection_for`, list comprehensions.
- Modules & functions: default/named args, recursion guard, `children()`, `assert()`, `echo()`.
- `use`/`include`: support relative paths within `/assets` and project space.

### 2.2 Special Variables
- `$fa`, `$fs`, `$fn` influence segment detail.
- `$vpr`, `$vpt`, `$vpd` exported as scene state metadata.
- `$t` supported as animation parameter (0–1 sweep).

### 2.3 Geometry Built-ins
- **2D:** `square`, `circle`, `polygon`, `text` (font fallback).
- **3D:** `cube`, `sphere`, `cylinder`, `polyhedron`, `surface`.
- **Transforms:** `translate`, `rotate`, `scale`, `resize`, `mirror`, `multmatrix`, `color`, `offset`.
- **Extrusions:** `linear_extrude`, `rotate_extrude` (center, scale, twist, slices).
- **CSG:** `union`, `difference`, `intersection`, `hull`, `minkowski`.
- **Projection:** `projection(cut)` mapped to 2D operations.
- **Rendering modifiers:** `#`, `%`, `!`, `*` handled as preview/UI metadata.
- `render(convexity)` forces geometry realization.

### 2.4 List/String/Math Built-ins
- `len`, `str`, `concat`, `chr`, `ord`, `search`, slicing (`[a:b]`), ranges (`[start:step:end]`).
- Math: trig, inverse trig, `atan2`, `pow`, `sqrt`, `abs`, `min/max`, rounding functions, logs, exp, `rands` (seeded).

### 2.5 I/O
- `import()` for STL/AMF/OFF/OBJ/DXF/SVG (sandboxed to `/assets` or user picker).
- `export()` parity via UI (STL/OBJ/GLTF).

---

## 3. Node Registry Extensions
- **New nodes:** `polygon2D`, `text2D`, `offset2D`, `polyhedron3D`, `surfaceFromGrid3D`, `minkowski`, `hull`, `projection`, `multmatrix`, `resize`, `renderForce`, `modifier`.
- Each node requires validator, IR lowering, UI schema, and performance notes (segment interactions with `$fa/$fs/$fn`).

---

## 4. Compatibility & Deviations
- Mesh parity targets: bbox within `1e-6 × scene scale`, volume within `0.5%`, Hausdorff ≤ `0.25 × smallest facet edge` (export mode).
- Text fonts may differ; bundle default (e.g. Noto Sans) with Hershey fallback.
- Auto-fix polyhedron winding to right-handed (warn when corrected).

---

## 5. Test Harness (Assets Runner)

### 5.1 Layout
```
/assets/
  ├─ conformance/
  │   ├─ language/
  │   ├─ primitives/
  │   ├─ transforms/
  │   ├─ csg/
  │   ├─ extrusions/
  │   ├─ advanced/
  │   └─ io/
  ├─ baselines/         # optional STL/PNG goldens (CI-only)
  └─ third_party/
```

### 5.2 Runner
- Browser test page `/tests/index.html` enumerates assets (manifest JSON), compiles, evaluates, computes metrics (bbox, triangle count, centroid, volume), optional thumbnail capture. Report saved to IndexedDB + downloadable JSON.
- CLI/CI runner (Node + Playwright) executes the same page headless; if goldens exist, compare Hausdorff (WASM) and shaded render SSIM (≥0.98).

### 5.3 Pass Criteria
- No parser/eval errors.
- BBox diff < threshold; triangle count ±10% (preview) / ±3% (export); volume diff ≤0.5%.
- SSIM ≥0.98 when image goldens present.

### 5.4 Reports
`conformance-report.json` structure:
```
{
  "engine": "OpenNodeCAD v0.5",
  "detail": 32,
  "timestamp": 1738900000,
  "summary": { "total": 240, "pass": 231, "fail": 9 },
  "bySuite": { "primitives": {...} },
  "failures": [
    { "file": "csg/diff_nested.scad", "reason": "hausdorff>thr", "metrics": {...} }
  ]
}
```
Provide an HTML summary with filters and thumbnails.

---

## 6. Tooling & DX
- Grammar lives under `/packages/oscad-parser/`.
- IR & lowering pipeline in `/src/lang/ir/` with transforms: `constantFold`, `desugarComprehensions`, `inlineModules`, `lowerControlFlow`.
- Worker evaluator exposes `compile(scad)`, `eval(ir)`, `mesh(ir, mode)`.
- Debug tooling: AST/IR visualizers, `echo()` panel, compile log tracing.

---

## 7. Performance Targets
- Compile typical 300-line `.scad` in <40 ms.
- Preview evaluations (mid complexity) <150 ms to first pixel.
- Export builds user-initiated; provide progress UI.
- Optimisations: memoized module specialisations, IR CSE, strict segment policy (`$fn` overrides, fallback to `$fa/$fs`).

---

## 8. Rollout Plan (v0.5 Series)
- **v0.5-a Syntax & Semantics:** variables, modules/functions, control flow, lists/strings/math, `use/include`, `$` specials.
- **v0.5-b Geometry Core:** primitives, transforms, CSG, extrusions, text, projection.
- **v0.5-c Advanced Ops:** `minkowski`, `hull`, `multmatrix`, `resize`, `surface`, `import`.
- **v0.5-d Conformance:** populate `/assets/conformance`, integrate headless CI runner, generate first report.

---

## 9. Acceptance Criteria
- 100% language conformance suite passes (no failures).
- ≥95% geometry suite passes under export thresholds.
- `echo()/assert()` logs visible and linked to AST nodes.
- One-click “Run All Assets” produces downloadable report + thumbnails.

---

## 10. External Baselines (Optional)
- CI may generate STL goldens via OpenSCAD CLI (Docker/GitHub Action) stored under `/assets/baselines`.
- When goldens exist, run Hausdorff and SSIM comparisons; otherwise rely on internal metric checks.
