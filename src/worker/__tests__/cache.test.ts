import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import modeling from '@jscad/modeling'

import type { GraphDocument } from '../../core/graph'
import { clearEvaluatorCaches, evaluateGraph } from '../evaluator'

const { transforms } = modeling

const SHARED_SUBTREE_GRAPH: GraphDocument = {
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
    translateA: {
      id: 'translateA',
      type: 'translate',
      params: {
        v: [10, 0, 0],
      },
      inputs: {
        a: 'cube',
      },
    },
    translateB: {
      id: 'translateB',
      type: 'translate',
      params: {
        v: [10, 0, 0],
      },
      inputs: {
        a: 'cube',
      },
    },
    union: {
      id: 'union',
      type: 'union',
      inputs: {
        a: 'translateA',
        b: 'translateB',
      },
      params: {},
    },
  },
  output: 'union',
}

const PARAM_ORDER_GRAPH: GraphDocument = {
  version: '1',
  units: 'mm',
  detail: 16,
  nodes: {
    cube: {
      id: 'cube',
      type: 'cube',
      params: {
        size: [25, 20, 15],
        center: true,
      },
    },
    translateA: {
      id: 'translateA',
      type: 'translate',
      params: {
        v: [5, 0, 0],
        meta: {
          alpha: 1,
          beta: 2,
        },
      },
      inputs: {
        a: 'cube',
      },
    },
    translateB: {
      id: 'translateB',
      type: 'translate',
      // Same data as translateA but with key order reversed to exercise canonical hashing.
      params: {
        meta: {
          beta: 2,
          alpha: 1,
        },
        v: [5, 0, 0],
      },
      inputs: {
        a: 'cube',
      },
    },
    union: {
      id: 'union',
      type: 'union',
      inputs: {
        a: 'translateA',
        b: 'translateB',
      },
      params: {},
    },
  },
  output: 'union',
}

const DIFFERENT_PARAM_GRAPH: GraphDocument = {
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
    translateA: {
      id: 'translateA',
      type: 'translate',
      params: {
        v: [10, 0, 0],
      },
      inputs: {
        a: 'cube',
      },
    },
    translateB: {
      id: 'translateB',
      type: 'translate',
      params: {
        v: [-10, 0, 0],
      },
      inputs: {
        a: 'cube',
      },
    },
    union: {
      id: 'union',
      type: 'union',
      inputs: {
        a: 'translateA',
        b: 'translateB',
      },
      params: {},
    },
  },
  output: 'union',
}

describe('worker hash cache', () => {
  let translateSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    clearEvaluatorCaches()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('reuses identical subtrees (hash hit) and only evaluates translate once', () => {
    translateSpy = vi.spyOn(transforms, 'translate')
    evaluateGraph(SHARED_SUBTREE_GRAPH)
    expect(translateSpy).toHaveBeenCalledTimes(1)
  })

  it('treats equivalent params regardless of key order as the same cached node', () => {
    translateSpy = vi.spyOn(transforms, 'translate')
    evaluateGraph(PARAM_ORDER_GRAPH)
    expect(translateSpy).toHaveBeenCalledTimes(1)
  })

  it('evaluates distinct parameter sets separately (hash miss)', () => {
    translateSpy = vi.spyOn(transforms, 'translate')
    evaluateGraph(DIFFERENT_PARAM_GRAPH)
    expect(translateSpy).toHaveBeenCalledTimes(2)
  })
})
