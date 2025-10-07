# Release Checklist

Use this guide when preparing a tagged release.

## 1. Readiness
- [ ] All planned features merged with passing CI.
- [ ] `npm test` succeeds locally.
- [ ] Preview latency benchmark (`npm run preview:benchmark`) captured and noted.
- [ ] Changelog drafted: Features, Fixes, Perf, Breaking.

## 2. Verification
- [ ] Smoke test app: load persisted graph, tweak parameters, confirm preview updates <150 ms.
- [ ] Import/Export: STL, OBJ, GLTF download and open in target viewer.
- [ ] Persistence: reload browser, ensure graph resumes.
- [ ] Error handling: introduce intentional node error and verify UI recovers (last-good mesh).

## 3. Packaging
- [ ] Update `package.json` version (semver).
- [ ] Commit release notes, benchmark summary, and changelog.
- [ ] Tag `v0.x.y` and push.
- [ ] Publish release notes with performance summary (see template below).

---

## Performance Note Template

```
### Performance Highlights
- Preview benchmark (chain/tree/grid):
  - Chain (length X): avg Y ms (cold), Z ms (warm)
  - Tree (depth D, fanout F): ...
  - Grid (size S): ...
- Export timings (STL/OBJ/GLTF): <XX ms for sample scene.
- Regression summary: [none / details]
```

Populate numbers from `npm run preview:benchmark` output and any manual export measurements.
