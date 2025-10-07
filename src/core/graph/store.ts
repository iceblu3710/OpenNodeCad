import type { GraphDocument, GraphNode } from './types'

export interface GraphStoreState {
  graph: GraphDocument
  dirtyNodes: Set<string>
  version: number
  history: {
    canUndo: boolean
    canRedo: boolean
  }
}

export interface GraphStore {
  getState: () => GraphStoreState
  subscribe: (listener: () => void) => () => void
  actions: {
    updateNodeParams: (nodeId: string, params: Record<string, unknown>) => void
    replaceGraph: (graph: GraphDocument) => void
    markGraphClean: () => void
    undo: () => void
    redo: () => void
  }
}

const cloneGraph = (graph: GraphDocument): GraphDocument =>
  JSON.parse(JSON.stringify(graph)) as GraphDocument

const normalizeGraph = (graph: GraphDocument): GraphDocument => {
  const next = cloneGraph(graph)
  const normalizedNodes: Record<string, GraphNode> = {}
  for (const [nodeId, node] of Object.entries(next.nodes)) {
    normalizedNodes[nodeId] = {
      ...node,
      id: node.id ?? nodeId,
      params: node.params ? { ...node.params } : {},
      inputs: node.inputs ? { ...node.inputs } : {},
    }
  }
  next.nodes = normalizedNodes
  return next
}

const nodeSignature = (node: GraphNode | undefined): string => {
  if (!node) return '__missing__'
  return JSON.stringify({
    type: node.type,
    params: node.params ?? {},
    inputs: node.inputs ?? {},
  })
}

const findChangedNodes = (prevGraph: GraphDocument, nextGraph: GraphDocument): Set<string> => {
  const changed = new Set<string>()
  const nodeIds = new Set<string>([
    ...Object.keys(prevGraph.nodes),
    ...Object.keys(nextGraph.nodes),
  ])
  for (const nodeId of nodeIds) {
    const prevNode = prevGraph.nodes[nodeId]
    const nextNode = nextGraph.nodes[nodeId]
    if (!prevNode || !nextNode) {
      changed.add(nodeId)
      continue
    }
    if (nodeSignature(prevNode) !== nodeSignature(nextNode)) {
      changed.add(nodeId)
    }
  }
  return changed
}

const buildDependencyMap = (graph: GraphDocument): Map<string, Set<string>> => {
  const dependencies = new Map<string, Set<string>>()
  for (const nodeId of Object.keys(graph.nodes)) {
    dependencies.set(nodeId, new Set<string>())
  }
  for (const [nodeId, node] of Object.entries(graph.nodes)) {
    const inputs = node.inputs ?? {}
    for (const targetId of Object.values(inputs)) {
      if (!dependencies.has(targetId)) {
        dependencies.set(targetId, new Set<string>())
      }
      dependencies.get(targetId)!.add(nodeId)
    }
  }
  return dependencies
}

const computeDirtyNodes = (
  graph: GraphDocument,
  changedNodeIds: Set<string>,
): Set<string> => {
  if (changedNodeIds.size === 0) {
    return graph.output ? new Set([graph.output]) : new Set<string>()
  }
  const dependencies = buildDependencyMap(graph)
  const dirty = new Set<string>()
  const queue: string[] = []

  for (const nodeId of changedNodeIds) {
    if (!nodeId) continue
    dirty.add(nodeId)
    queue.push(nodeId)
  }

  while (queue.length > 0) {
    const current = queue.shift()!
    const dependents = dependencies.get(current)
    if (!dependents) continue
    for (const dependent of dependents) {
      if (!dirty.has(dependent)) {
        dirty.add(dependent)
        queue.push(dependent)
      }
    }
  }

  return dirty
}

export const createGraphStore = (initialGraph: GraphDocument): GraphStore => {
  let state: GraphStoreState = {
    graph: normalizeGraph(initialGraph),
    dirtyNodes: new Set(initialGraph.output ? [initialGraph.output] : []),
    version: 0,
    history: {
      canUndo: false,
      canRedo: false,
    },
  }

  const pastStack: GraphDocument[] = []
  const futureStack: GraphDocument[] = []
  const listeners = new Set<() => void>()

  const notify = () => {
    for (const listener of listeners) {
      listener()
    }
  }

  const updateHistoryFlags = () => {
    state = {
      ...state,
      history: {
        canUndo: pastStack.length > 0,
        canRedo: futureStack.length > 0,
      },
    }
  }

  const incrementVersion = () => {
    state = {
      ...state,
      version: state.version + 1,
    }
  }

  const applyGraph = (nextGraph: GraphDocument, changedNodeIds: Set<string>) => {
    state = {
      ...state,
      graph: nextGraph,
      dirtyNodes: computeDirtyNodes(nextGraph, changedNodeIds),
    }
  }

  const commitChange = (
    nextGraph: GraphDocument,
    changedNodeIds: Set<string>,
    previousSnapshot: GraphDocument,
  ) => {
    pastStack.push(previousSnapshot)
    futureStack.length = 0
    applyGraph(nextGraph, changedNodeIds)
    incrementVersion()
    updateHistoryFlags()
    notify()
  }

  const replaceGraphInternal = (graph: GraphDocument, pushToHistory: boolean) => {
    const normalized = normalizeGraph(graph)
    const changedNodes = findChangedNodes(state.graph, normalized)

    if (pushToHistory) {
      const snapshot = normalizeGraph(state.graph)
      pastStack.push(snapshot)
      futureStack.length = 0
      incrementVersion()
    } else {
      state = {
        ...state,
        version: state.version,
      }
    }

    applyGraph(normalized, changedNodes.size > 0 ? changedNodes : new Set([normalized.output]))
    updateHistoryFlags()
    notify()
  }

  const updateNodeParams = (nodeId: string, params: Record<string, unknown>) => {
    if (!state.graph.nodes[nodeId]) {
      return
    }
    const previousSnapshot = normalizeGraph(state.graph)
    const nextGraph = normalizeGraph(state.graph)
    const targetNode = nextGraph.nodes[nodeId]
    targetNode.params = {
      ...(targetNode.params ?? {}),
      ...params,
    }
    commitChange(nextGraph, new Set([nodeId]), previousSnapshot)
  }

  const undo = () => {
    if (pastStack.length === 0) {
      return
    }
    const currentSnapshot = normalizeGraph(state.graph)
    const previousGraph = pastStack.pop()!
    futureStack.push(currentSnapshot)

    const changedNodes = findChangedNodes(state.graph, previousGraph)
    applyGraph(previousGraph, changedNodes)
    incrementVersion()
    updateHistoryFlags()
    notify()
  }

  const redo = () => {
    if (futureStack.length === 0) {
      return
    }
    const currentSnapshot = normalizeGraph(state.graph)
    const nextGraph = futureStack.pop()!
    pastStack.push(currentSnapshot)

    const changedNodes = findChangedNodes(state.graph, nextGraph)
    applyGraph(nextGraph, changedNodes)
    incrementVersion()
    updateHistoryFlags()
    notify()
  }

  const markGraphClean = () => {
    state = {
      ...state,
      dirtyNodes: new Set<string>(),
    }
    notify()
  }

  return {
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    actions: {
      updateNodeParams,
      replaceGraph: (graph: GraphDocument) => replaceGraphInternal(graph, true),
      markGraphClean,
      undo,
      redo,
    },
  }
}
