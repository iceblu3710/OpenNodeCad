import { beforeEach, describe, expect, it } from 'vitest'

import { SAMPLE_CUBE_GRAPH } from '../../core/graph'
import { clearEvaluatorCaches } from '../evaluator'
import {
  clearWorkerRuntimeState,
  evaluateRequest,
  getLastGoodHash,
} from '../runtime'

const exportRequest = (format: 'stl' | 'obj' | 'gltf', requestId: number) => ({
  kind: 'export' as const,
  requestId,
  graph: SAMPLE_CUBE_GRAPH,
  format,
})

describe('worker exports', () => {
  beforeEach(() => {
    clearEvaluatorCaches()
    clearWorkerRuntimeState()
  })

  it('produces binary STL blobs with filenames', async () => {
    const response = await evaluateRequest(exportRequest('stl', 1))
    expect(response.ok).toBe(true)
    if (!response.ok || response.kind !== 'export') throw new Error('Expected export success')
    expect(response.format).toBe('stl')
    expect(response.blob.type).toBe('model/stl')
    expect(response.blob.size).toBeGreaterThan(0)
    expect(response.fileName).toMatch(/\.stl$/i)
    expect(response.hash).toBe(getLastGoodHash())
  })

  it('serializes OBJ exports as text', async () => {
    const response = await evaluateRequest(exportRequest('obj', 2))
    expect(response.ok).toBe(true)
    if (!response.ok || response.kind !== 'export') throw new Error('Expected export success')
    expect(response.format).toBe('obj')
    expect(response.blob.type).toBe('model/obj')
    expect(response.blob.size).toBeGreaterThan(0)
  })

  it('serializes GLTF exports in binary form', async () => {
    const response = await evaluateRequest(exportRequest('gltf', 3))
    expect(response.ok).toBe(true)
    if (!response.ok || response.kind !== 'export') throw new Error('Expected export success')
    expect(response.format).toBe('gltf')
    expect(response.blob.type).toBe('model/gltf-binary')
    expect(response.blob.size).toBeGreaterThan(0)
  })
})
