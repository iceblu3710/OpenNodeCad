import { describe, expect, it } from 'vitest'

import type { GraphDocument } from '../types'
import { SAMPLE_CUBE_GRAPH } from '../sample'
import { createGraphStore } from '../store'

const GRAPH_WITH_CHAIN: GraphDocument = {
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
        v: [10, 0, 0],
      },
      inputs: {
        a: 'cube',
      },
    },
    union: {
      id: 'union',
      type: 'union',
      params: {},
      inputs: {
        a: 'cube',
        b: 'translate',
      },
    },
  },
  output: 'union',
  meta: {
    name: 'chain',
  },
}

describe('createGraphStore', () => {
  it('initializes with the provided graph and marks the output node dirty', () => {
    const store = createGraphStore(SAMPLE_CUBE_GRAPH)
    const state = store.getState()

    expect(state.graph.output).toBe('cube')
    expect(state.graph.nodes.cube?.params?.size).toEqual([40, 40, 40])
    expect(Array.from(state.dirtyNodes)).toEqual(['cube'])
    expect(state.version).toBe(0)
    expect(state.history.canUndo).toBe(false)
    expect(state.history.canRedo).toBe(false)
  })

  it('marks affected nodes dirty when params update', () => {
    const store = createGraphStore(GRAPH_WITH_CHAIN)

    store.actions.updateNodeParams('cube', { size: [30, 30, 30] })
    const state = store.getState()

    expect(state.graph.nodes.cube?.params?.size).toEqual([30, 30, 30])
    expect(state.dirtyNodes.has('cube')).toBe(true)
    expect(state.dirtyNodes.has('translate')).toBe(true)
    expect(state.dirtyNodes.has('union')).toBe(true)
    expect(state.version).toBe(1)
    expect(state.history.canUndo).toBe(true)
  })

  it('clears dirty set when markGraphClean is called', () => {
    const store = createGraphStore(GRAPH_WITH_CHAIN)
    store.actions.updateNodeParams('cube', { size: [30, 30, 30] })
    store.actions.markGraphClean()

    const state = store.getState()
    expect(state.dirtyNodes.size).toBe(0)
    expect(state.version).toBe(1)
  })

  it('supports undo/redo for param changes and re-dirties affected nodes', () => {
    const store = createGraphStore(GRAPH_WITH_CHAIN)
    store.actions.updateNodeParams('cube', { size: [30, 30, 30] })
    store.actions.markGraphClean()
    store.actions.updateNodeParams('cube', { size: [10, 10, 10] })

    expect(store.getState().graph.nodes.cube?.params?.size).toEqual([10, 10, 10])
    expect(store.getState().dirtyNodes.has('union')).toBe(true)
    expect(store.getState().version).toBe(2)
    expect(store.getState().history.canUndo).toBe(true)

    store.actions.undo()

    const afterUndo = store.getState()
    expect(afterUndo.graph.nodes.cube?.params?.size).toEqual([30, 30, 30])
    expect(afterUndo.dirtyNodes.has('union')).toBe(true)
    expect(afterUndo.history.canRedo).toBe(true)

    store.actions.redo()

    const afterRedo = store.getState()
    expect(afterRedo.graph.nodes.cube?.params?.size).toEqual([10, 10, 10])
    expect(afterRedo.dirtyNodes.has('translate')).toBe(true)
    expect(afterRedo.dirtyNodes.has('union')).toBe(true)
    expect(afterRedo.history.canUndo).toBe(true)
  })
})
