import type { IRProgram } from './types'

export interface TransformOptions {
  maxRecursionDepth?: number
}

export const constantFold = (program: IRProgram): IRProgram => {
  // Placeholder for future constant folding logic.
  return program
}

export const desugarComprehensions = (program: IRProgram): IRProgram => program

export const inlineModules = (program: IRProgram): IRProgram => program

export const lowerControlFlow = (program: IRProgram): IRProgram => program

export const applyTransforms = (program: IRProgram, _options: TransformOptions = {}): IRProgram => {
  let current = program
  current = constantFold(current)
  current = desugarComprehensions(current)
  current = inlineModules(current)
  current = lowerControlFlow(current)
  return current
}
