import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import type { GraphDocument } from '../../core/graph'
import { createGraphStore } from '../../core/graph'
import NodeEditor from '../NodeEditor'

const GRAPH_WITH_BRANCHES: GraphDocument = {
  version: '1',
  units: 'mm',
  detail: 16,
  nodes: {
    cube: {
      id: 'cube',
      type: 'cube',
      params: { size: [20, 20, 20], center: true },
    },
    translate: {
      id: 'translate',
      type: 'translate',
      params: { v: [10, 0, 0] },
      inputs: { a: 'cube' },
    },
    union: {
      id: 'union',
      type: 'union',
      params: {},
      inputs: { a: 'cube', b: 'translate' },
    },
  },
  output: 'union',
  meta: {
    name: 'Graph With Branches',
  },
}

const renderEditor = () => {
  const store = createGraphStore(GRAPH_WITH_BRANCHES)
  const onSelectNode = vi.fn()
  const view = render(<NodeEditor store={store} onSelectNode={onSelectNode} />)
  return { store, onSelectNode, view }
}

describe('NodeEditor', () => {
  it('renders all nodes from the graph store with accessible labels', () => {
    renderEditor()

    expect(screen.getByRole('button', { name: /cube/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /translate/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /union/i })).toBeInTheDocument()
  })

  it('marks dirty nodes and updates the indicator after store mutations', async () => {
    const { store } = renderEditor()
    store.actions.markGraphClean()

    const cubeNode = screen.getByRole('button', { name: /cube/i })
    expect(cubeNode).toHaveAttribute('data-dirty', 'false')

    store.actions.updateNodeParams('cube', { size: [40, 40, 40] })

    await waitFor(() => {
      expect(cubeNode).toHaveAttribute('data-dirty', 'true')
      const unionNode = screen.getByRole('button', { name: /union/i })
      expect(unionNode).toHaveAttribute('data-dirty', 'true')
    })
  })

  it('invokes onSelectNode callback when a node is selected', async () => {
    const user = userEvent.setup()
    const { onSelectNode } = renderEditor()

    const translateNode = screen.getByRole('button', { name: /translate/i })
    await user.click(translateNode)

    expect(onSelectNode).toHaveBeenCalledTimes(1)
    expect(onSelectNode).toHaveBeenCalledWith('translate')
  })
})
