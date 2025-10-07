import type { GraphDocument } from './types'

export const SAMPLE_CUBE_GRAPH: GraphDocument = {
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
  meta: {
    name: 'Sample Cube',
  },
}
