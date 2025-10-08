import type { CompileOptions, CompileResult } from '../lang/compiler'
import { compileOpenSCAD } from '../lang/compiler'

export interface WorkerCompileResult extends CompileResult {}

export const compileScadSource = (source: string, options: CompileOptions = {}): WorkerCompileResult =>
  compileOpenSCAD(source, options)
