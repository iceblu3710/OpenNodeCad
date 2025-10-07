import type Geom3 from '@jscad/modeling/src/geometries/geom3/type'
import type Poly3 from '@jscad/modeling/src/geometries/poly3/type'
import type Vec3 from '@jscad/modeling/src/maths/vec3/type'
import modeling from '@jscad/modeling'

import type { GraphDocument, GraphNode, NodeKind, WorkerMeshPayload } from '../core/graph/types'

const { booleans, primitives, transforms, geometries, maths } = modeling

type Evaluator = (node: GraphNode, args: EvaluatorArgs) => Geom3

interface EvaluatorArgs {
  childGeometries: Record<string, Geom3>
  detail: number
}

interface NodeEvaluation {
  geometry: Geom3
  hash: string
}

const vec3 = maths.vec3

const toVec3 = (value: unknown, fallback: [number, number, number]): [number, number, number] => {
  if (Array.isArray(value) && value.length === 3) {
    return [
      Number(value[0]) || 0,
      Number(value[1]) || 0,
      Number(value[2]) || 0,
    ]
  }
  return fallback
}

const evaluators: Record<NodeKind, Evaluator> = {
  cube: (node, _args) => {
    const params = node.params ?? {}
    const size = (params.size as number[] | number | undefined) ?? [20, 20, 20]
    const sizeVec = Array.isArray(size)
      ? vec3.fromValues(Number(size[0]) || 20, Number(size[1]) || 20, Number(size[2]) || 20)
      : vec3.fromValues(Number(size) || 20, Number(size) || 20, Number(size) || 20)

    const center = (params.center as boolean | undefined) ?? true
    const centerVec: Vec3 = center
      ? vec3.fromValues(0, 0, 0)
      : vec3.fromValues(sizeVec[0] / 2, sizeVec[1] / 2, sizeVec[2] / 2)

    return primitives.cuboid({ size: sizeVec as Vec3, center: centerVec })
  },
  translate: (node, args) => {
    const params = node.params ?? {}
    const inputGeom = args.childGeometries.a
    if (!inputGeom) {
      throw new Error(`translate node "${node.id}" missing input "a"`)
    }
    const deltaValues = toVec3(params.v, [0, 0, 0])
    const delta = vec3.fromValues(deltaValues[0], deltaValues[1], deltaValues[2]) as Vec3
    return transforms.translate(delta as Vec3, inputGeom)
  },
  union: (node, args) => {
    const sources = Object.values(args.childGeometries)
    if (sources.length === 0) {
      throw new Error(`union node "${node.id}" has no inputs`)
    }
    return booleans.union(sources)
  },
}

const hashCache = new Map<string, Geom3>()

const canonicalizeValue = (value: unknown): unknown => {
  if (value === null || value === undefined) return value
  if (Array.isArray(value)) {
    return value.map((item) => canonicalizeValue(item))
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b))
    const result: Record<string, unknown> = {}
    for (const [key, entryValue] of entries) {
      result[key] = canonicalizeValue(entryValue)
    }
    return result
  }
  return value
}

const buildNodeHash = (
  node: GraphNode,
  childEntries: Array<[string, NodeEvaluation]>,
  detail: number,
): string => {
  const canonicalParams = canonicalizeValue(node.params ?? {})
  const childHashes = childEntries.map(([port, evaluation]) => ({ port, hash: evaluation.hash }))
  const payload = {
    type: node.type,
    params: canonicalParams,
    children: childHashes,
    detail,
  }
  return JSON.stringify(payload)
}

export const evaluateGraph = (graph: GraphDocument): NodeEvaluation => {
  const detail = Math.max(8, graph.detail ?? 16)
  const nodeCache = new Map<string, NodeEvaluation>()

  const evaluateNode = (nodeId: string): NodeEvaluation => {
    if (nodeCache.has(nodeId)) {
      return nodeCache.get(nodeId)!
    }

    const nodeDef = graph.nodes[nodeId]
    if (!nodeDef) {
      throw new Error(`Unknown node "${nodeId}"`)
    }
    const node: GraphNode = { ...nodeDef, id: nodeDef.id ?? nodeId }
    const inputs = node.inputs ?? {}
    const childEntries = Object.entries(inputs)
      .map<[string, NodeEvaluation]>(([port, childId]) => [port, evaluateNode(childId)])
      .sort(([a], [b]) => a.localeCompare(b))

    const nodeHash = buildNodeHash(node, childEntries, detail)
    if (hashCache.has(nodeHash)) {
      const cachedGeometry = hashCache.get(nodeHash)!
      const cachedResult: NodeEvaluation = { geometry: cachedGeometry, hash: nodeHash }
      nodeCache.set(nodeId, cachedResult)
      return cachedResult
    }

    const childGeometries: Record<string, Geom3> = {}
    for (const [port, evaluation] of childEntries) {
      childGeometries[port] = evaluation.geometry
    }

    const evaluator = evaluators[node.type]
    if (!evaluator) {
      throw new Error(`Unsupported node type "${node.type}"`)
    }

    let geometry: Geom3
    try {
      geometry = evaluator(node, { childGeometries, detail })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      throw new Error(`[${node.id ?? nodeId}] ${message}`)
    }

    hashCache.set(nodeHash, geometry)
    const result: NodeEvaluation = { geometry, hash: nodeHash }
    nodeCache.set(nodeId, result)
    return result
  }

  return evaluateNode(graph.output)
}

export const clearEvaluatorCaches = (): void => {
  hashCache.clear()
}

const polyToTriangles = (poly: Poly3): Array<[Vec3, Vec3, Vec3]> => {
  const { vertices } = poly
  if (vertices.length < 3) return []

  const triangles: Array<[Vec3, Vec3, Vec3]> = []
  const origin = vertices[0]
  for (let i = 1; i < vertices.length - 1; i += 1) {
    triangles.push([origin, vertices[i], vertices[i + 1]])
  }
  return triangles
}

const computeNormal = (a: Vec3, b: Vec3, c: Vec3): [number, number, number] => {
  const ab = vec3.subtract(vec3.create(), b, a)
  const ac = vec3.subtract(vec3.create(), c, a)
  const normal = vec3.normalize(vec3.create(), vec3.cross(vec3.create(), ab, ac))
  return [normal[0], normal[1], normal[2]]
}

export const geometryToMeshPayload = (geometry: Geom3): WorkerMeshPayload => {
  const polygons = geometries.geom3.toPolygons(geometry)
  const positions: number[] = []
  const normals: number[] = []
  const indices: number[] = []

  const min: [number, number, number] = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY]
  const max: [number, number, number] = [Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY]

  let index = 0

  for (const poly of polygons) {
    const triangles = polyToTriangles(poly)
    for (const [a, b, c] of triangles) {
      const normal = computeNormal(a, b, c)
      for (const vertex of [a, b, c]) {
        const x = vertex[0]
        const y = vertex[1]
        const z = vertex[2]

        positions.push(x, y, z)
        normals.push(normal[0], normal[1], normal[2])
        indices.push(index)

        min[0] = Math.min(min[0], x)
        min[1] = Math.min(min[1], y)
        min[2] = Math.min(min[2], z)
        max[0] = Math.max(max[0], x)
        max[1] = Math.max(max[1], y)
        max[2] = Math.max(max[2], z)
        index += 1
      }
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    indices: new Uint32Array(indices),
    bounds: {
      min,
      max,
    },
  }
}
