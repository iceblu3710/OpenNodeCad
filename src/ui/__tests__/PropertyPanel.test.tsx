import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import type { GraphDocument } from '../../core/graph'
import { createGraphStore } from '../../core/graph'
import PropertyPanel from '../PropertyPanel'

const GRAPH: GraphDocument = {
  version: '1',
  units: 'mm',
  detail: 16,
  nodes: {
    cube: {
      id: 'cube',
      type: 'cube',
      params: {
        size: [20, 20, 20],
        center: true,
      },
    },
    translate: {
      id: 'translate',
      type: 'translate',
      params: {
        v: [0, 0, 0],
      },
      inputs: {
        a: 'cube',
      },
    },
  },
  output: 'cube',
  meta: {
    name: 'panel graph',
  },
}

const renderPanel = (selectedNodeId: string | null) => {
  const store = createGraphStore(GRAPH)
  const sendUpdate = vi.fn()
  const view = render(
    <PropertyPanel
      store={store}
      selectedNodeId={selectedNodeId}
      onDispatchGraph={sendUpdate}
    />,
  )
  return { store, sendUpdate, view }
}

describe('PropertyPanel', () => {
  it('renders a placeholder when no node is selected', () => {
    renderPanel(null)
    expect(screen.getByText(/select a node to edit/i)).toBeInTheDocument()
  })

  it('shows parameters for the selected node with labeled inputs', () => {
    renderPanel('cube')
    const panel = screen.getByRole('form', { name: /node properties/i })
    expect(within(panel).getByLabelText(/size x/i)).toHaveValue(20)
    expect(within(panel).getByLabelText(/size y/i)).toHaveValue(20)
    expect(within(panel).getByLabelText(/size z/i)).toHaveValue(20)
    expect(within(panel).getByLabelText(/center/i)).toBeChecked()
  })

  it('dispatches debounced graph updates when inputs change', async () => {
    const { store, sendUpdate } = renderPanel('cube')
    const panel = screen.getByRole('form', { name: /node properties/i })
    const sizeX = within(panel).getByLabelText(/size x/i)

    const user = userEvent.setup()
    await user.clear(sizeX)
    await user.type(sizeX, '30')

    await waitFor(() => {
      expect(store.getState().graph.nodes.cube?.params?.size).toEqual([30, 20, 20])
      expect(sendUpdate).toHaveBeenCalledWith({
        graph: store.getState().graph,
        detail: store.getState().graph.detail,
      })
    })
  })
})
