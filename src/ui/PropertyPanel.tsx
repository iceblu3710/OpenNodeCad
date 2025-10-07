import { useEffect, useMemo, useState } from 'react'

import type { GraphStore } from '../core/graph/store'
import type { GraphNode } from '../core/graph'

export interface PropertyPanelProps {
  store: GraphStore
  selectedNodeId: string | null
  onDispatchGraph: (payload: { graph: ReturnType<GraphStore['getState']>['graph']; detail: number }) => void
  debounceMs?: number
}

type CubeParams = {
  size: [number, number, number]
  center: boolean
}

const toNumber = (value: unknown, fallback: number): number => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

const toSizeTuple = (value: unknown): [number, number, number] => {
  if (Array.isArray(value) && value.length === 3) {
    return [
      toNumber(value[0], 20),
      toNumber(value[1], 20),
      toNumber(value[2], 20),
    ]
  }
  return [20, 20, 20]
}

const coerceCubeParams = (node: GraphNode | undefined): CubeParams => {
  const params = node?.params ?? {}
  const size = toSizeTuple(params.size)
  const center = typeof params.center === 'boolean' ? params.center : true
  return {
    size: size as [number, number, number],
    center,
  }
}

export const PropertyPanel = ({
  store,
  selectedNodeId,
  onDispatchGraph,
  debounceMs = 150,
}: PropertyPanelProps) => {
  const state = store.getState()
  const [internalParams, setInternalParams] = useState<CubeParams | null>(null)

  const selectedNode = useMemo(() => {
    if (!selectedNodeId) return undefined
    return state.graph.nodes[selectedNodeId]
  }, [selectedNodeId, state.graph.nodes])

  useEffect(() => {
    if (!selectedNode) {
      setInternalParams(null)
      return
    }
    setInternalParams(coerceCubeParams(selectedNode))
  }, [selectedNode])

  useEffect(() => {
    if (!internalParams || !selectedNodeId) {
      return
    }
    const handle = setTimeout(() => {
      store.actions.updateNodeParams(selectedNodeId, {
        size: internalParams.size,
        center: internalParams.center,
      })
      onDispatchGraph({
        graph: store.getState().graph,
        detail: store.getState().graph.detail,
      })
    }, debounceMs)

    return () => {
      clearTimeout(handle)
    }
  }, [internalParams, debounceMs, onDispatchGraph, selectedNodeId, store])

  if (!selectedNodeId || !selectedNode) {
    return (
      <div className="property-panel property-panel--empty">
        Select a node to edit its parameters.
      </div>
    )
  }

  if (!internalParams) {
    return null
  }

  const handleSizeChange = (index: 0 | 1 | 2, value: string) => {
    const nextSize = [...internalParams.size] as [number, number, number]
    nextSize[index] = toNumber(value, internalParams.size[index])
    setInternalParams((prev) =>
      prev
        ? {
            ...prev,
            size: nextSize,
          }
        : prev,
    )
  }

  const handleCenterChange = (checked: boolean) => {
    setInternalParams((prev) =>
      prev
        ? {
            ...prev,
            center: checked,
          }
        : prev,
    )
  }

  return (
    <form className="property-panel" role="form" aria-label="Node properties">
      <fieldset className="property-panel__section">
        <legend>{`${selectedNodeId}: ${selectedNode.type}`}</legend>
        <div className="property-panel__field">
          <label htmlFor="cube-size-x">Size X</label>
          <input
            id="cube-size-x"
            type="number"
            value={internalParams.size[0]}
            onChange={(event) => handleSizeChange(0, event.target.value)}
          />
        </div>
        <div className="property-panel__field">
          <label htmlFor="cube-size-y">Size Y</label>
          <input
            id="cube-size-y"
            type="number"
            value={internalParams.size[1]}
            onChange={(event) => handleSizeChange(1, event.target.value)}
          />
        </div>
        <div className="property-panel__field">
          <label htmlFor="cube-size-z">Size Z</label>
          <input
            id="cube-size-z"
            type="number"
            value={internalParams.size[2]}
            onChange={(event) => handleSizeChange(2, event.target.value)}
          />
        </div>
        <div className="property-panel__field property-panel__field--checkbox">
          <label htmlFor="cube-center">Center</label>
          <input
            id="cube-center"
            type="checkbox"
            checked={internalParams.center}
            onChange={(event) => handleCenterChange(event.target.checked)}
          />
        </div>
      </fieldset>
    </form>
  )
}

export default PropertyPanel
