/// <reference types="vite/client" />

declare module '*.worker.ts' {
  const WorkerConstructor: {
    new (): Worker
  }
  export default WorkerConstructor
}
