import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'

import type { GraphStore } from '../core/graph/store'

export interface NodeEditorProps {
  store: GraphStore
  onSelectNode?: (nodeId: string | null) => void
}

interface NodeViewModel {
  id: string
  label: string
  dirty: boolean
}

const useGraphState = (store: GraphStore) =>
  useSyncExternalStore(store.subscribe, store.getState, store.getState)

export const NodeEditor = ({ store, onSelectNode }: NodeEditorProps) => {
  const state = useGraphState(store)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  useEffect(() => {
    setSelectedId(null)
  }, [store])

  const nodes = useMemo<NodeViewModel[]>(() => {
    return Object.entries(state.graph.nodes)
      .map(([nodeId, node]) => {
        const resolvedId = node.id ?? nodeId
        const label = `${resolvedId}: ${node.type}`
        const dirty = state.dirtyNodes.has(nodeId)
        return {
          id: nodeId,
          label,
          dirty,
        }
      })
      .sort((a, b) => a.id.localeCompare(b.id))
  }, [state.graph.nodes, state.dirtyNodes])

  const handleSelect = useCallback(
    (nodeId: string) => {
      setSelectedId(nodeId)
      onSelectNode?.(nodeId)
    },
    [onSelectNode],
  )

  if (nodes.length === 0) {
    return <div className="node-editor__empty">No nodes in graph.</div>
  }

  return (
    <div className="node-editor" role="group" aria-label="Node Editor">
      {nodes.map((node) => {
        const isSelected = node.id === selectedId
        return (
          <button
            key={node.id}
            type="button"
            className="node-editor__node"
            data-node-id={node.id}
            data-dirty={node.dirty ? 'true' : 'false'}
            data-selected={isSelected ? 'true' : 'false'}
            aria-pressed={isSelected}
            onClick={() => handleSelect(node.id)}
          >
            {node.label}
          </button>
        )
      })}
    </div>
  )
}

export default NodeEditor
