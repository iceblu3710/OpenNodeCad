import { describe, expect, it } from 'vitest'

import { compileOpenSCAD } from '../compiler'

describe('OpenSCAD compiler pipeline', () => {
  it('compiles module definitions into IR', () => {
    const source = `
      module demo(size = 10) {
        cube(size);
      }

      demo(5);
    `
    const result = compileOpenSCAD(source)
    expect(result.diagnostics).toHaveLength(0)
    expect(result.ir?.body[0].kind).toBe('IRModuleDeclaration')
    expect(result.ir?.body[1].kind).toBe('IRModuleInstantiation')
  })

  it('evaluates compile-time assignments', () => {
    const source = `
      value = 4 + 2;
      echo(value);
    `
    const { diagnostics, context } = compileOpenSCAD(source)
    expect(diagnostics).toHaveLength(0)
    expect(context?.variables.get('value')).toBe(6)
    expect(context?.echoes[0].args[0]).toBe(6)
  })
})
