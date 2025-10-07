import { beforeEach, describe, expect, it } from 'vitest'

import type { GraphDocument } from '../../core/graph'
import { SAMPLE_CUBE_GRAPH } from '../../core/graph'
import { clearEvaluatorCaches } from '../evaluator'
import {
  clearWorkerRuntimeState,
  evaluateRequest,
  getLastGoodHash,
  getLastGoodMesh,
} from '../runtime'

const BROKEN_TRANSLATE_GRAPH: GraphDocument = {
  version: '1',
  units: 'mm',
  detail: 16,
  nodes: {
    translate: {
      id: 'translate',
      type: 'translate',
      params: {
        v: [5, 0, 0],
      },
      inputs: {},
    },
  },
  output: 'translate',
}

const RECOVERED_GRAPH: GraphDocument = {
  version: '1',
  units: 'mm',
  detail: 16,
  nodes: {
    cube: {
      id: 'cube',
      type: 'cube',
      params: {
        size: [20, 20, 20],
        center: true,
      },
    },
    translate: {
      id: 'translate',
      type: 'translate',
      params: {
        v: [5, 0, 0],
      },
      inputs: {
        a: 'cube',
      },
    },
  },
  output: 'translate',
}

describe('worker error propagation', () => {
  beforeEach(() => {
    clearEvaluatorCaches()
    clearWorkerRuntimeState()
  })

  it('returns failure with node context and last good hash after an error', async () => {
    const success = await evaluateRequest({ kind: 'preview', requestId: 1, graph: SAMPLE_CUBE_GRAPH })
    expect(success.ok).toBe(true)
    if (!success.ok || success.kind !== 'preview') throw new Error('Expected preview success')

    const failure = await evaluateRequest({ kind: 'preview', requestId: 2, graph: BROKEN_TRANSLATE_GRAPH })
    expect(failure.ok).toBe(false)
    if (failure.ok) throw new Error('Expected failure response')

    expect(failure.error).toMatch(/\[translate]/)
    expect(failure.lastGoodHash).toBe(success.hash)
    expect(getLastGoodHash()).toBe(success.hash)
    expect(getLastGoodMesh()).not.toBeNull()
  })

  it('does not provide a last good hash on the initial failure', async () => {
    const failure = await evaluateRequest({ kind: 'preview', requestId: 1, graph: BROKEN_TRANSLATE_GRAPH })
    expect(failure.ok).toBe(false)
    if (failure.ok) throw new Error('Expected failure response')
    expect(failure.lastGoodHash).toBeUndefined()
    expect(getLastGoodMesh()).toBeNull()
  })

  it('recovers after a failure and updates last good state', async () => {
    await evaluateRequest({ kind: 'preview', requestId: 1, graph: BROKEN_TRANSLATE_GRAPH })
    const recovery = await evaluateRequest({ kind: 'preview', requestId: 2, graph: RECOVERED_GRAPH })
    expect(recovery.ok).toBe(true)
    if (!recovery.ok || recovery.kind !== 'preview') throw new Error('Expected success response')
    expect(getLastGoodHash()).toBe(recovery.hash)
    expect(getLastGoodMesh()).not.toBeNull()
  })
})
