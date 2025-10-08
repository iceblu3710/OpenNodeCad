import { describe, expect, it } from 'vitest'

import { parseOpenSCAD } from '../src'

const expectNoDiagnostics = (source: string) => {
  const result = parseOpenSCAD(source)
  if (result.diagnostics.length > 0) {
    throw new Error(`Unexpected diagnostics: ${result.diagnostics.map((d) => d.message).join(', ')}`)
  }
  return result.ast
}

describe('OpenSCAD parser', () => {
  it('parses module declarations and instantiations', () => {
    const ast = expectNoDiagnostics(`
      module demo(a, b = 10) {
        translate([a, b, 0]) cube(10);
      }

      demo(5, b = 15);
    `)
    expect(ast?.body).toHaveLength(2)
    if (!ast) throw new Error('ast missing')
    const [moduleDecl, instantiation] = ast.body
    expect(moduleDecl.kind).toBe('ModuleDeclaration')
    expect(instantiation.kind).toBe('ModuleInstantiation')
  })

  it('parses functions and expressions', () => {
    const ast = expectNoDiagnostics(`
      function circle_r(d) = d / 2;
      radius = circle_r(20);
    `)
    expect(ast?.body[0].kind).toBe('FunctionDeclaration')
    expect(ast?.body[1].kind).toBe('AssignmentStatement')
  })

  it('parses control flow blocks', () => {
    const ast = expectNoDiagnostics(`
      for (i = [0:2], j = [0:2]) {
        if (i == j)
          echo(i, j);
        else
          cube([i, j, 1]);
      }
    `)
    expect(ast?.body[0].kind).toBe('ForStatement')
  })
})
