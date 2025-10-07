import { performance } from 'node:perf_hooks'
import { writeFileSync } from 'node:fs'
import path from 'node:path'

import type { GraphDocument } from '../../src/core/graph'
import {
  clearEvaluatorCaches,
  evaluateGraph,
  geometryToMeshPayload,
} from '../../src/worker/evaluator'

type ScenarioBuilder = () => GraphDocument

interface Scenario {
  name: string
  description: string
  build: ScenarioBuilder
  iterations: number
  warmup: number
}

interface SummaryStats {
  min: number
  p50: number
  avg: number
  p95: number
  max: number
}

interface ScenarioResult {
  name: string
  description: string
  detail: number
  nodeCount: number
  iterations: number
  warmup: number
  cold: SummaryStats
  warm: SummaryStats
  mesh: {
    vertexCount: number
    triangleCount: number
  }
}

const DEFAULT_ITERATIONS = 200
const DEFAULT_WARMUP = 10

const parseNumberArg = (value: string | undefined, fallback: number): number => {
  const parsed = Number.parseInt(value ?? '', 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const parseArgs = () => {
  const args = new Map<string, string>()
  for (const raw of process.argv.slice(2)) {
    const [key, value = 'true'] = raw.replace(/^--/, '').split('=')
    args.set(key, value)
  }
  return args
}

const args = parseArgs()

const chainLength = parseNumberArg(args.get('chainLength'), 12)
const treeDepth = parseNumberArg(args.get('treeDepth'), 4)
const treeFanout = parseNumberArg(args.get('treeFanout'), 3)
const gridSize = parseNumberArg(args.get('gridSize'), 4)
const iterations = parseNumberArg(args.get('iterations'), DEFAULT_ITERATIONS)
const warmup = parseNumberArg(args.get('warmup'), DEFAULT_WARMUP)
const detail = parseNumberArg(args.get('detail'), 24)
const jsonOutput = args.get('json')

const createChainGraph = (length: number, baseDetail: number): GraphDocument => {
  const nodes: GraphDocument['nodes'] = {}
  const cubeId = 'cube_0'
  nodes[cubeId] = {
    id: cubeId,
    type: 'cube',
    params: { size: [20, 20, 20], center: true },
  }
  let previous = cubeId
  for (let i = 1; i <= length; i += 1) {
    const translateId = `translate_${i}`
    nodes[translateId] = {
      id: translateId,
      type: 'translate',
      params: { v: [i * 18, 0, 0] },
      inputs: { a: previous },
    }
    previous = translateId
  }
  return {
    version: '1',
    units: 'mm',
    detail: baseDetail,
    nodes,
    output: previous,
    meta: { name: `Chain x${length}` },
  }
}

const createTreeGraph = (depth: number, fanout: number, baseDetail: number): GraphDocument => {
  const nodes: GraphDocument['nodes'] = {}
  let leafCounter = 0
  let translateCounter = 0
  let unionCounter = 0

  const buildNode = (level: number, branch: number): string => {
    if (level === depth) {
      const cubeId = `cube_${leafCounter++}`
      nodes[cubeId] = {
        id: cubeId,
        type: 'cube',
        params: { size: [16, 16, 16], center: true },
      }
      return cubeId
    }

    const inputs: Record<string, string> = {}
    for (let i = 0; i < fanout; i += 1) {
      const childId = buildNode(level + 1, branch * fanout + i)
      const translateId = `translate_${translateCounter++}`
      nodes[translateId] = {
        id: translateId,
        type: 'translate',
        params: {
          v: [
            (i - (fanout - 1) / 2) * 22,
            level * 18,
            (branch % 2 === 0 ? 1 : -1) * level * 8,
          ],
        },
        inputs: { a: childId },
      }
      inputs[`child_${i}`] = translateId
    }

    const unionId = `union_${unionCounter++}`
    nodes[unionId] = {
      id: unionId,
      type: 'union',
      inputs,
    }
    return unionId
  }

  const output = buildNode(0, 0)

  return {
    version: '1',
    units: 'mm',
    detail: baseDetail,
    nodes,
    output,
    meta: { name: `Tree d${depth} f${fanout}` },
  }
}

const createGridGraph = (size: number, baseDetail: number): GraphDocument => {
  const nodes: GraphDocument['nodes'] = {}
  const inputs: Record<string, string> = {}
  const spacing = 20
  const offset = (size - 1) / 2
  let cubeCounter = 0

  for (let x = 0; x < size; x += 1) {
    for (let y = 0; y < size; y += 1) {
      for (let z = 0; z < size; z += 1) {
        const cubeId = `cube_${cubeCounter}`
        nodes[cubeId] = {
          id: cubeId,
          type: 'cube',
          params: { size: [12, 12, 12], center: true },
        }
        const translateId = `translate_${cubeCounter}`
        nodes[translateId] = {
          id: translateId,
          type: 'translate',
          params: {
            v: [
              (x - offset) * spacing,
              (y - offset) * spacing,
              (z - offset) * spacing,
            ],
          },
          inputs: { a: cubeId },
        }
        inputs[`child_${cubeCounter}`] = translateId
        cubeCounter += 1
      }
    }
  }

  const unionId = 'union_grid'
  nodes[unionId] = {
    id: unionId,
    type: 'union',
    inputs,
  }

  return {
    version: '1',
    units: 'mm',
    detail: baseDetail,
    nodes,
    output: unionId,
    meta: { name: `Grid ${size}x${size}x${size}` },
  }
}

const createScenarios = (): Scenario[] => [
  {
    name: `chain-${chainLength}`,
    description: `Linear chain of ${chainLength} translate nodes`,
    build: () => createChainGraph(chainLength, Math.max(12, detail)),
    iterations,
    warmup,
  },
  {
    name: `tree-d${treeDepth}-f${treeFanout}`,
    description: `Balanced union tree depth ${treeDepth}, fanout ${treeFanout}`,
    build: () => createTreeGraph(treeDepth, treeFanout, detail),
    iterations,
    warmup,
  },
  {
    name: `grid-${gridSize}`,
    description: `Translate grid ${gridSize}^3 cubes`,
    build: () => createGridGraph(gridSize, Math.max(20, detail)),
    iterations,
    warmup,
  },
]

const summarise = (values: number[]): SummaryStats => {
  const sorted = [...values].sort((a, b) => a - b)
  const sum = values.reduce((acc, value) => acc + value, 0)
  const pick = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]
  return {
    min: sorted[0],
    p50: pick(0.5),
    avg: sum / values.length,
    p95: pick(0.95),
    max: sorted[sorted.length - 1],
  }
}

const measureScenario = (scenario: Scenario): ScenarioResult => {
  const graph = scenario.build()
  const coldDurations: number[] = []
  const warmDurations: number[] = []
  let lastMeshVertices = 0
  let lastMeshTriangles = 0

  // Warm-up passes (cold cache)
  for (let i = 0; i < scenario.warmup; i += 1) {
    clearEvaluatorCaches()
    const { geometry } = evaluateGraph(graph)
    const mesh = geometryToMeshPayload(geometry)
    lastMeshVertices = mesh.positions.length / 3
    lastMeshTriangles = mesh.indices.length / 3
  }

  // Cold measurements (clear cache each time)
  for (let i = 0; i < scenario.iterations; i += 1) {
    clearEvaluatorCaches()
    const start = performance.now()
    const { geometry } = evaluateGraph(graph)
    const mesh = geometryToMeshPayload(geometry)
    coldDurations.push(performance.now() - start)
    lastMeshVertices = mesh.positions.length / 3
    lastMeshTriangles = mesh.indices.length / 3
  }

  // Warm measurements (preserve cache)
  clearEvaluatorCaches()
  const seeded = evaluateGraph(graph)
  geometryToMeshPayload(seeded.geometry)
  for (let i = 0; i < scenario.iterations; i += 1) {
    const start = performance.now()
    const { geometry } = evaluateGraph(graph)
    geometryToMeshPayload(geometry)
    warmDurations.push(performance.now() - start)
  }

  return {
    name: scenario.name,
    description: scenario.description,
    detail: graph.detail,
    nodeCount: Object.keys(graph.nodes).length,
    iterations: scenario.iterations,
    warmup: scenario.warmup,
    cold: summarise(coldDurations),
    warm: summarise(warmDurations),
    mesh: {
      vertexCount: lastMeshVertices,
      triangleCount: lastMeshTriangles,
    },
  }
}

const formatStats = (stats: SummaryStats) =>
  `min ${stats.min.toFixed(3)} ms | p50 ${stats.p50.toFixed(3)} ms | avg ${stats.avg.toFixed(
    3,
  )} ms | p95 ${stats.p95.toFixed(3)} ms | max ${stats.max.toFixed(3)} ms`

const main = () => {
  const scenarios = createScenarios()
  const results = scenarios.map(measureScenario)
  const summary = {
    generatedAt: new Date().toISOString(),
    iterations,
    warmup,
    detail,
    scenarios: results,
  }

  for (const result of results) {
    console.log(`\nScenario: ${result.name}`)
    console.log(`  Description : ${result.description}`)
    console.log(`  Nodes       : ${result.nodeCount}`)
    console.log(`  Detail      : ${result.detail}`)
    console.log(`  Geometry    : ${result.mesh.vertexCount} vertices, ${result.mesh.triangleCount} triangles`)
    console.log(`  Cold Cache  : ${formatStats(result.cold)}`)
    console.log(`  Warm Cache  : ${formatStats(result.warm)}`)
  }

  if (jsonOutput) {
    const resolved = path.resolve(process.cwd(), jsonOutput)
    writeFileSync(resolved, `${JSON.stringify(summary, null, 2)}\n`, 'utf8')
    console.log(`\nSaved benchmark summary to ${resolved}`)
  }
}

main()
