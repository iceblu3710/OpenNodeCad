import { performance } from 'node:perf_hooks'
import modeling from '@jscad/modeling'

const { booleans, primitives, transforms, geometries, maths } = modeling

const vec3 = maths.vec3

const SAMPLE_CUBE_GRAPH = {
  version: '1',
  units: 'mm',
  detail: 16,
  nodes: {
    cube: {
      id: 'cube',
      type: 'cube',
      params: {
        size: [40, 40, 40],
        center: true,
      },
    },
  },
  output: 'cube',
}

const toVec3 = (value, fallback) => {
  if (Array.isArray(value) && value.length === 3) {
    return [
      Number(value[0]) || 0,
      Number(value[1]) || 0,
      Number(value[2]) || 0,
    ]
  }
  return fallback
}

const evaluators = {
  cube: (node) => {
    const params = node.params ?? {}
    const size = params.size ?? [20, 20, 20]
    const sizeVec = Array.isArray(size)
      ? vec3.fromValues(Number(size[0]) || 20, Number(size[1]) || 20, Number(size[2]) || 20)
      : vec3.fromValues(Number(size) || 20, Number(size) || 20, Number(size) || 20)

    const center = params.center ?? true
    const centerVec = center
      ? vec3.fromValues(0, 0, 0)
      : vec3.fromValues(sizeVec[0] / 2, sizeVec[1] / 2, sizeVec[2] / 2)

    return primitives.cuboid({ size: sizeVec, center: centerVec })
  },
  translate: (node, ctx) => {
    const params = node.params ?? {}
    const inputId = node.inputs?.a
    if (!inputId) {
      throw new Error(`translate node \"${node.id}\" missing input \"a\"`)
    }
    const deltaValues = toVec3(params.v, [0, 0, 0])
    const delta = vec3.fromValues(deltaValues[0], deltaValues[1], deltaValues[2])
    const target = ctx.resolve(inputId)
    return transforms.translate(delta, target)
  },
  union: (node, ctx) => {
    const sources = Object.values(node.inputs ?? {})
    if (sources.length === 0) {
      throw new Error(`union node \"${node.id}\" has no inputs`)
    }
    const geoms = sources.map((id) => ctx.resolve(id))
    return booleans.union(geoms)
  },
}

const evaluateGraph = (graph) => {
  const cache = new Map()
  const context = {
    detail: Math.max(8, graph.detail ?? 16),
    resolve: (nodeId) => {
      if (cache.has(nodeId)) {
        return cache.get(nodeId)
      }
      const nodeDef = graph.nodes[nodeId]
      if (!nodeDef) {
        throw new Error(`Unknown node \"${nodeId}\"`)
      }
      const node = { ...nodeDef, id: nodeDef.id ?? nodeId }
      const evaluator = evaluators[node.type]
      if (!evaluator) {
        throw new Error(`Unsupported node type \"${node.type}\"`)
      }
      const geom = evaluator(node, context)
      cache.set(nodeId, geom)
      return geom
    },
  }
  return context.resolve(graph.output)
}

const polyToTriangles = (poly) => {
  const { vertices } = poly
  if (vertices.length < 3) return []
  const triangles = []
  const origin = vertices[0]
  for (let i = 1; i < vertices.length - 1; i += 1) {
    triangles.push([origin, vertices[i], vertices[i + 1]])
  }
  return triangles
}

const computeNormal = (a, b, c) => {
  const ab = vec3.subtract(vec3.create(), b, a)
  const ac = vec3.subtract(vec3.create(), c, a)
  const normal = vec3.normalize(vec3.create(), vec3.cross(vec3.create(), ab, ac))
  return [normal[0], normal[1], normal[2]]
}

const toTypedArrays = (geometry) => {
  const polygons = geometries.geom3.toPolygons(geometry)
  const positions = []
  const normals = []
  const indices = []

  const min = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY]
  const max = [Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY]

  let index = 0

  for (const poly of polygons) {
    const triangles = polyToTriangles(poly)
    for (const [a, b, c] of triangles) {
      const normal = computeNormal(a, b, c)
      for (const vertex of [a, b, c]) {
        const [x, y, z] = vertex
        positions.push(x, y, z)
        normals.push(...normal)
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
    bounds: { min, max },
  }
}

const run = () => {
  const samples = Number.parseInt(process.env.SAMPLES ?? '200', 10)
  const timings = []

  // Warm-up
  for (let i = 0; i < 10; i += 1) {
    const geom = evaluateGraph(SAMPLE_CUBE_GRAPH)
    toTypedArrays(geom)
  }

  for (let i = 0; i < samples; i += 1) {
    const start = performance.now()
    const geom = evaluateGraph(SAMPLE_CUBE_GRAPH)
    toTypedArrays(geom)
    timings.push(performance.now() - start)
  }

  timings.sort((a, b) => a - b)

  const avg = timings.reduce((sum, value) => sum + value, 0) / timings.length
  const p50 = timings[Math.floor(timings.length * 0.5)]
  const p95 = timings[Math.floor(timings.length * 0.95)]

  return {
    samples,
    min: timings[0],
    p50,
    avg,
    p95,
    max: timings[timings.length - 1],
  }
}

const result = run()
console.log(JSON.stringify(result, null, 2))
