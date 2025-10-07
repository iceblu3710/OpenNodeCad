export type NodeKind = 'cube' | 'translate' | 'union'

export type ExportFormat = 'stl' | 'obj' | 'gltf'

type Vec3 = [number, number, number]

export interface GraphNode {
  id?: string
  type: NodeKind
  params?: Record<string, unknown>
  inputs?: Record<string, string>
}

export interface GraphDocument {
  version: string
  units: 'mm'
  detail: number
  nodes: Record<string, GraphNode>
  output: string
  meta?: Record<string, unknown>
}

export interface WorkerMeshPayload {
  positions: Float32Array
  normals: Float32Array
  indices: Uint32Array
  bounds: {
    min: Vec3
    max: Vec3
  }
}

export interface PreviewRequest {
  kind: 'preview'
  requestId: number
  graph: GraphDocument
}

export interface ExportRequest {
  kind: 'export'
  requestId: number
  graph: GraphDocument
  format: ExportFormat
}

export type WorkerRequest = PreviewRequest | ExportRequest

export interface PreviewSuccess {
  ok: true
  kind: 'preview'
  requestId: number
  mesh: WorkerMeshPayload
  hash: string
}

export interface ExportSuccess {
  ok: true
  kind: 'export'
  requestId: number
  format: ExportFormat
  blob: Blob
  fileName: string
  hash: string
}

export interface WorkerFailure {
  ok: false
  kind: 'error'
  requestId: number
  error: string
  lastGoodHash?: string
}

export type WorkerResponse = PreviewSuccess | ExportSuccess | WorkerFailure
