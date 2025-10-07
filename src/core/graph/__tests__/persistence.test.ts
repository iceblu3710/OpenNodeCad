import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SAMPLE_CUBE_GRAPH } from '../sample'
import type { GraphDocument } from '../types'
import {
  __forceMemoryPersistence,
  __getMemoryGraph,
  clearGraphDocument,
  loadGraphDocument,
  saveGraphDocument,
} from '../persistence'

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe('graph persistence', () => {
  beforeEach(async () => {
    __forceMemoryPersistence(false)
    await clearGraphDocument()
  })

  afterEach(async () => {
    await clearGraphDocument()
    __forceMemoryPersistence(false)
    vi.restoreAllMocks()
  })

  it('returns null when no graph has been persisted', async () => {
    const loaded = await loadGraphDocument()
    expect(loaded).toBeNull()
  })

  it('saves and loads a graph document with updated metadata', async () => {
    const source: GraphDocument = {
      ...SAMPLE_CUBE_GRAPH,
      meta: {
        name: 'Round Trip',
      },
    }
    await saveGraphDocument(source)
    const loaded = await loadGraphDocument()
    expect(loaded).not.toBeNull()
    expect(loaded).not.toBe(source)
    expect(loaded?.nodes).toEqual(source.nodes)
    expect(typeof loaded?.meta?.updatedAt).toBe('number')
    expect((loaded?.meta?.updatedAt as number) ?? 0).toBeGreaterThan(0)
  })

  it('overwrites previous documents and preserves latest metadata timestamp', async () => {
    const first = { ...SAMPLE_CUBE_GRAPH, meta: { name: 'First' } }
    await saveGraphDocument(first)
    await delay(5)
    const second = { ...SAMPLE_CUBE_GRAPH, detail: 24, meta: { name: 'Second' } }
    await saveGraphDocument(second)
    const loaded = await loadGraphDocument()
    expect(loaded?.detail).toBe(24)
    expect(loaded?.meta?.name).toBe('Second')
    expect((loaded?.meta?.updatedAt as number) ?? 0).toBeGreaterThan(0)
  })

  it('falls back to in-memory persistence when IndexedDB is unavailable', async () => {
    __forceMemoryPersistence(true)
    await saveGraphDocument(SAMPLE_CUBE_GRAPH)
    const loaded = await loadGraphDocument()
    expect(loaded?.nodes).toEqual(SAMPLE_CUBE_GRAPH.nodes)
    expect(loaded?.detail).toBe(SAMPLE_CUBE_GRAPH.detail)
    expect(typeof loaded?.meta?.updatedAt).toBe('number')
    const memoryCopy = __getMemoryGraph()
    expect(memoryCopy?.nodes).toEqual(SAMPLE_CUBE_GRAPH.nodes)
  })
})
