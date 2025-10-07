import type { GraphDocument } from './types'

const DB_NAME = 'opennodecad'
const STORE_NAME = 'graphs'
const ACTIVE_GRAPH_KEY = 'activeGraph'

let forceMemoryStorage = false
let memoryGraph: GraphDocument | null = null

const cloneGraph = (graph: GraphDocument): GraphDocument =>
  typeof structuredClone === 'function'
    ? structuredClone(graph)
    : JSON.parse(JSON.stringify(graph)) as GraphDocument

const isIndexedDBAvailable = (): boolean =>
  !forceMemoryStorage && typeof indexedDB !== 'undefined'

const openDatabase = (): Promise<IDBDatabase> => {
  if (!isIndexedDBAvailable()) {
    return Promise.reject(new Error('IndexedDB is unavailable'))
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }

    request.onsuccess = () => {
      resolve(request.result)
    }

    request.onerror = () => {
      reject(request.error ?? new Error('Failed to open persistence database'))
    }
  })
}

const persistToIndexedDB = async (graph: GraphDocument): Promise<void> => {
  const db = await openDatabase()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    store.put(graph, ACTIVE_GRAPH_KEY)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to write graph document'))
  })
  db.close()
}

const loadFromIndexedDB = async (): Promise<GraphDocument | null> => {
  const db = await openDatabase()
  const result = await new Promise<GraphDocument | null>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const request = store.get(ACTIVE_GRAPH_KEY)
    request.onsuccess = () => {
      resolve(request.result ?? null)
    }
    request.onerror = () => reject(request.error ?? new Error('Failed to read graph document'))
  })
  db.close()
  return result ? cloneGraph(result) : null
}

const removeFromIndexedDB = async (): Promise<void> => {
  const db = await openDatabase()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    store.delete(ACTIVE_GRAPH_KEY)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to clear graph document'))
  })
  db.close()
}

export const saveGraphDocument = async (graph: GraphDocument): Promise<void> => {
  const next = cloneGraph(graph)
  const meta = next.meta ?? {}
  meta.updatedAt = Date.now()
  next.meta = meta

  if (isIndexedDBAvailable()) {
    await persistToIndexedDB(next)
    memoryGraph = null
    return
  }

  memoryGraph = next
}

export const loadGraphDocument = async (): Promise<GraphDocument | null> => {
  if (isIndexedDBAvailable()) {
    try {
      const persisted = await loadFromIndexedDB()
      if (persisted) {
        return persisted
      }
    } catch (error) {
      console.warn('Failed to load graph from IndexedDB, falling back to memory store', error)
    }
  }
  return memoryGraph ? cloneGraph(memoryGraph) : null
}

export const clearGraphDocument = async (): Promise<void> => {
  if (isIndexedDBAvailable()) {
    try {
      await removeFromIndexedDB()
    } catch (error) {
      console.warn('Failed to clear persisted graph from IndexedDB', error)
    }
  }
  memoryGraph = null
}

export const __forceMemoryPersistence = (enabled: boolean): void => {
  forceMemoryStorage = enabled
  if (enabled) {
    memoryGraph = null
  }
}

export const __getMemoryGraph = (): GraphDocument | null => (memoryGraph ? cloneGraph(memoryGraph) : null)
