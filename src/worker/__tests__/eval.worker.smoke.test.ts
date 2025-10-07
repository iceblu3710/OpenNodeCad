import { describe, expect, it } from 'vitest'
import {
  BufferGeometry,
  Float32BufferAttribute,
  Uint32BufferAttribute,
  Vector3,
} from 'three'

import { SAMPLE_CUBE_GRAPH } from '../../core/graph'
import { evaluateGraph, geometryToMeshPayload } from '../evaluator'

describe('worker↔viewer smoke test', () => {
  it('evaluates sample graph and produces geometry consumable by the viewer', () => {
    const { geometry } = evaluateGraph(SAMPLE_CUBE_GRAPH)
    const meshPayload = geometryToMeshPayload(geometry)

    expect(meshPayload.positions).toBeInstanceOf(Float32Array)
    expect(meshPayload.normals).toBeInstanceOf(Float32Array)
    expect(meshPayload.indices).toBeInstanceOf(Uint32Array)

    const vertexCount = meshPayload.positions.length / 3
    expect(vertexCount).toBeGreaterThan(0)
    expect(meshPayload.normals.length).toBe(meshPayload.positions.length)
    expect(meshPayload.indices.length).toBe(vertexCount)

    const bufferGeometry = new BufferGeometry()
    bufferGeometry.setAttribute('position', new Float32BufferAttribute(meshPayload.positions, 3))
    bufferGeometry.setAttribute('normal', new Float32BufferAttribute(meshPayload.normals, 3))
    bufferGeometry.setIndex(new Uint32BufferAttribute(meshPayload.indices, 1))
    bufferGeometry.computeBoundingBox()
    bufferGeometry.computeBoundingSphere()

    const min = bufferGeometry.boundingBox?.min ?? new Vector3()
    const max = bufferGeometry.boundingBox?.max ?? new Vector3()

    expect(min.x).toBeCloseTo(-20, 5)
    expect(min.y).toBeCloseTo(-20, 5)
    expect(min.z).toBeCloseTo(-20, 5)
    expect(max.x).toBeCloseTo(20, 5)
    expect(max.y).toBeCloseTo(20, 5)
    expect(max.z).toBeCloseTo(20, 5)

    const radius = bufferGeometry.boundingSphere?.radius ?? 0
    expect(radius).toBeCloseTo(Math.sqrt(3 * 20 * 20), 5) // sqrt(3) * 20 ≈ 34.64
  })
})
