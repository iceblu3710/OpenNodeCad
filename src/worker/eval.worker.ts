/// <reference lib="webworker" />

import type { WorkerRequest } from '../core/graph/types'
import { evaluateRequest, extractTransferables } from './runtime'

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  evaluateRequest(event.data)
    .then((response) => {
      if (response.ok && response.kind === 'preview') {
        const transfers = extractTransferables(response.mesh)
        self.postMessage(response, transfers)
      } else {
        self.postMessage(response)
      }
    })
    .catch((error) => {
      const fallback = {
        ok: false,
        kind: 'error' as const,
        requestId: event.data.requestId,
        error: error instanceof Error ? error.message : String(error),
      }
      self.postMessage(fallback)
    })
}

export {}
