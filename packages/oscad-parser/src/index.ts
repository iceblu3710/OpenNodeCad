import type { Diagnostic, Program } from './ast'
import { OpenSCADLexer } from './lexer'
import { OpenSCADCstParser } from './parser'
import { createAstBuilder } from './visitor'

export interface ParseOptions {
  fileName?: string
}

export interface ParseResult {
  ast: Program | null
  diagnostics: Diagnostic[]
}

export const parseOpenSCAD = (source: string, _options: ParseOptions = {}): ParseResult => {
  const lexResult = OpenSCADLexer.tokenize(source)
  const parser = new OpenSCADCstParser()
  parser.input = lexResult.tokens

  const cst = parser.program()

  const diagnostics: Diagnostic[] = []

  if (lexResult.errors.length > 0) {
    for (const error of lexResult.errors) {
      diagnostics.push({
        severity: 'error',
        message: error.message,
        location: error as any,
      })
    }
  }

  if (parser.errors.length > 0) {
    for (const error of parser.errors) {
      diagnostics.push({
        severity: 'error',
        message: error.message,
        location: error as any,
      })
    }
  }

  if (diagnostics.some((d) => d.severity === 'error')) {
    return { ast: null, diagnostics }
  }

  const astBuilder = createAstBuilder(parser)
  const ast = astBuilder.visit(cst) as Program

  return { ast, diagnostics }
}

export * from './ast'
