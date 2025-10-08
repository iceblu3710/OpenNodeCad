import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import type {
  ExportFormat,
  ExportRequest,
  GraphDocument,
  PreviewRequest,
  WorkerRequest,
  WorkerResponse,
} from '../core/graph'
import {
  SAMPLE_CUBE_GRAPH,
  clearGraphDocument,
  createGraphStore,
  loadGraphDocument,
  saveGraphDocument,
} from '../core/graph'
import type { GraphStore, GraphStoreState } from '../core/graph/store'
import { Viewer } from '../renderer/viewer'
import NodeEditor from './NodeEditor'
import PropertyPanel from './PropertyPanel'

type AppStatus = 'booting' | 'loading' | 'ready' | 'error' | 'idle'

export const App = () => {
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const viewerRef = useRef<Viewer | null>(null)
  const workerRef = useRef<Worker | null>(null)
  const requestIdRef = useRef(0)
  const latestPreviewIdRef = useRef(0)
  const pendingVersionRef = useRef<number | null>(null)

  const [status, setStatus] = useState<AppStatus>('booting')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null)
  const [graphStore, setGraphStore] = useState<GraphStore | null>(null)
  const [graphState, setGraphState] = useState<GraphStoreState | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)

  useEffect(() => {
    if (!viewportRef.current) {
      return
    }
    viewerRef.current = new Viewer(viewportRef.current)
    return () => {
      viewerRef.current?.dispose()
      viewerRef.current = null
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const bootstrap = async () => {
      try {
        const persisted = await loadGraphDocument()
        if (cancelled) return
        const initialGraph: GraphDocument = persisted ?? SAMPLE_CUBE_GRAPH
        const store = createGraphStore(initialGraph)
        setGraphStore(store)
        setGraphState(store.getState())
        setSelectedNodeId(initialGraph.output ?? null)
        if (!persisted) {
          await saveGraphDocument(initialGraph)
        }
        setStatus('idle')
      } catch (error) {
        console.error('Failed to load graph from persistence, resetting.', error)
        await clearGraphDocument()
        if (cancelled) return
        const store = createGraphStore(SAMPLE_CUBE_GRAPH)
        setGraphStore(store)
        setGraphState(store.getState())
        setSelectedNodeId(SAMPLE_CUBE_GRAPH.output)
        await saveGraphDocument(SAMPLE_CUBE_GRAPH)
        setStatus('idle')
      }
    }

    bootstrap()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!graphStore) return
    setGraphState(graphStore.getState())
    const unsubscribe = graphStore.subscribe(() => {
      setGraphState(graphStore.getState())
    })
    return unsubscribe
  }, [graphStore])

  const sendPreviewRequest = useCallback(
    (graph: GraphDocument, version: number) => {
      if (!workerRef.current) return
      const requestId = ++requestIdRef.current
      latestPreviewIdRef.current = requestId
      pendingVersionRef.current = version
      const request: PreviewRequest = {
        kind: 'preview',
        requestId,
        graph,
      }
      setStatus('loading')
      setErrorMessage(null)
      workerRef.current.postMessage(request satisfies WorkerRequest)
    },
    [],
  )

  useEffect(() => {
    if (!graphStore || !graphState?.dirtyNodes.size || !workerRef.current) {
      return
    }
    if (pendingVersionRef.current === graphState.version) {
      return
    }
    sendPreviewRequest(graphState.graph, graphState.version)
  }, [graphStore, graphState, sendPreviewRequest])

  useEffect(() => {
    const worker = new Worker(new URL('../worker/eval.worker.ts', import.meta.url), {
      type: 'module',
    })
    workerRef.current = worker

    const handleMessage = (event: MessageEvent<WorkerResponse>) => {
      const data = event.data
      if (data.ok) {
        if (data.kind === 'preview') {
          if (data.requestId < latestPreviewIdRef.current) {
            return
          }
          viewerRef.current?.setMesh(data.mesh)
          setStatus('ready')
          setErrorMessage(null)
          if (
            graphStore &&
            pendingVersionRef.current !== null &&
            graphStore.getState().version === pendingVersionRef.current
          ) {
            graphStore.actions.markGraphClean()
            pendingVersionRef.current = null
            void saveGraphDocument(graphStore.getState().graph)
          }
        } else {
          setExportingFormat(null)
          const url = URL.createObjectURL(data.blob)
          const link = document.createElement('a')
          link.href = url
          link.download = data.fileName
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          setTimeout(() => URL.revokeObjectURL(url), 100)
        }
      } else {
        if (exportingFormat) {
          setExportingFormat(null)
        }
        setStatus('error')
        setErrorMessage(data.error)
      }
    }

    worker.addEventListener('message', handleMessage)

    return () => {
      worker.removeEventListener('message', handleMessage)
      worker.terminate()
      workerRef.current = null
    }
  }, [graphStore, exportingFormat])

  const handleSelectNode = useCallback((nodeId: string | null) => {
    setSelectedNodeId(nodeId)
  }, [])

  const handlePanelDispatch = useCallback((_payload: { graph: GraphDocument; detail: number }) => {
    if (!graphStore) return
    const state = graphStore.getState()
    sendPreviewRequest(state.graph, state.version)
  }, [graphStore, sendPreviewRequest])

  const handleExport = useCallback(
    (format: ExportFormat) => {
      if (!graphStore || !workerRef.current) return
      const state = graphStore.getState()
      setExportingFormat(format)
      const requestId = ++requestIdRef.current
      const request: ExportRequest = {
        kind: 'export',
        requestId,
        graph: state.graph,
        format,
      }
      workerRef.current.postMessage(request satisfies WorkerRequest)
    },
    [graphStore],
  )

  const graphName = useMemo(() => graphState?.graph.meta?.name ?? 'OpenNodeCAD', [graphState?.graph.meta])
  const previewDisabled = !graphStore || !graphState
  const exporting = exportingFormat !== null

  return (
    <div className="app">
      <header className="app__header">
        <div className="app__brand">OpenNodeCAD</div>
        <div className="app__status">
          {status === 'booting' && 'Booting...'}
          {status === 'loading' && 'Evaluating preview...'}
          {status === 'ready' && 'Preview ready'}
          {status === 'idle' && 'Idle'}
          {status === 'error' && 'Preview failed'}
        </div>
        <div className="app__actions">
          <button
            type="button"
            onClick={() => handleExport('stl')}
            disabled={previewDisabled || exporting}
          >
            {exportingFormat === 'stl' ? 'Exporting STL…' : 'Export STL'}
          </button>
          <button
            type="button"
            onClick={() => handleExport('obj')}
            disabled={previewDisabled || exporting}
          >
            {exportingFormat === 'obj' ? 'Exporting OBJ…' : 'Export OBJ'}
          </button>
          <button
            type="button"
            onClick={() => handleExport('gltf')}
            disabled={previewDisabled || exporting}
          >
            {exportingFormat === 'gltf' ? 'Exporting GLTF…' : 'Export GLTF'}
          </button>
        </div>
      </header>
      <main className="app__main">
        <div className="app__viewport" ref={viewportRef}>
          {status === 'error' && errorMessage ? (
            <div className="app__overlay">
              <div className="app__overlay-box">
                <h2>Worker Error</h2>
                <p>{errorMessage}</p>
              </div>
            </div>
          ) : null}
        </div>
        <aside className="app__info">
          <h2>{graphName}</h2>
          <p className="app__note">
            Graph edits and parameter changes evaluate in a Web Worker and persist locally. Export
            the current mesh as STL, OBJ, or GLTF anytime.
          </p>
          {graphStore && graphState ? (
            <>
              <NodeEditor store={graphStore} onSelectNode={handleSelectNode} />
              <PropertyPanel
                store={graphStore}
                selectedNodeId={selectedNodeId}
                onDispatchGraph={handlePanelDispatch}
              />
            </>
          ) : (
            <div className="app__loading">Loading graph...</div>
          )}
        </aside>
      </main>
    </div>
  )
}

export default App




