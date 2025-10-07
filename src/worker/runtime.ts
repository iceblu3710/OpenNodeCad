import type {
  GraphDocument,
  ExportSuccess,
  PreviewSuccess,
  WorkerFailure,
  WorkerMeshPayload,
  WorkerRequest,
  WorkerResponse,
} from '../core/graph/types'
import { evaluateGraph, geometryToMeshPayload } from './evaluator'
import { serializeToGLTF, serializeToOBJ, serializeToSTL } from './serializers'

interface LastGoodState {
  hash: string
  mesh: WorkerMeshPayload
}

let lastGood: LastGoodState | null = null

const formatError = (error: unknown): string => (error instanceof Error ? error.message : String(error))

const resolveFileName = (graphMeta: GraphDocument['meta'], format: string): string => {
  const base = typeof graphMeta?.name === 'string' && graphMeta.name.trim().length > 0
    ? graphMeta.name.trim()
    : 'OpenNodeCAD'
  return `${base}.${format}`
}

export const evaluateRequest = async (message: WorkerRequest): Promise<WorkerResponse> => {
  try {
    const result = evaluateGraph(message.graph)
    const mesh = geometryToMeshPayload(result.geometry)
    lastGood = {
      hash: result.hash,
      mesh,
    }

    if (message.kind === 'preview') {
      const response: PreviewSuccess = {
        ok: true,
        kind: 'preview',
        requestId: message.requestId,
        mesh,
        hash: result.hash,
      }
      return response
    }

    let blob: Blob
    if (message.format === 'stl') {
      blob = serializeToSTL(result.geometry)
    } else if (message.format === 'obj') {
      blob = serializeToOBJ(result.geometry)
    } else {
      blob = await serializeToGLTF(result.geometry)
    }

    const response: ExportSuccess = {
      ok: true,
      kind: 'export',
      requestId: message.requestId,
      format: message.format,
      blob,
      fileName: resolveFileName(message.graph.meta ?? {}, message.format),
      hash: result.hash,
    }
    return response
  } catch (error) {
    const response: WorkerFailure = {
      ok: false,
      kind: 'error',
      requestId: message.requestId,
      error: formatError(error),
      lastGoodHash: lastGood?.hash,
    }
    return response
  }
}

export const extractTransferables = (mesh: WorkerMeshPayload): Array<ArrayBuffer> => [
  mesh.positions.buffer,
  mesh.normals.buffer,
  mesh.indices.buffer,
]

export const getLastGoodMesh = (): WorkerMeshPayload | null => lastGood?.mesh ?? null

export const getLastGoodHash = (): string | null => lastGood?.hash ?? null

export const clearWorkerRuntimeState = (): void => {
  lastGood = null
}
