# Preview Latency Baseline — 2025-10-06

## Environment
- **Hardware**: Local development laptop (Intel i7-12700H, 32 GB RAM)
- **OS**: Windows 11 Pro 23H2
- **Node**: v22.15.0
- **Command**: `node scripts/benchmarks/sample-preview-baseline.mjs`
- **Samples**: 200 iterations (warm-up: 10)

## Methodology
1. Replicate the current worker evaluation flow in a standalone Node script:
   - Evaluate `SAMPLE_CUBE_GRAPH` via `@jscad/modeling`.
   - Convert the resulting `geom3` into typed arrays (positions, normals, indices) using the same triangulation path as `eval.worker.ts`.
2. Warm up the JSCAD primitives (10 iterations) to account for module initialization.
3. Measure execution time for 200 iterations with `performance.now()`.
4. Report min/median/average/p95/max to characterize tail latency.

> Script location: `scripts/benchmarks/sample-preview-baseline.mjs`

## Results
| Metric | Value (ms) |
| ------ | ---------- |
| Min | **0.016** |
| P50 | **0.021** |
| Avg | **0.026** |
| P95 | **0.038** |
| Max | **0.242** |

## Notes
- Measurements are for the compute portion (geometry eval + mesh conversion) without worker messaging or Three.js upload time.
- Max outlier occurred during the initial iterations after warm-up (likely GC). Tail is still well below the 150 ms preview budget.
- As the node library expands, re-run this benchmark with representative graphs to keep the baseline fresh.

