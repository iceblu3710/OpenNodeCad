import type {
  ArgumentNode as AstArgument,
  Expression as AstExpression,
  ForBinding as AstForBinding,
  Program as AstProgram,
  Statement as AstStatement,
} from '../../packages/oscad-parser/src/ast'
import { parseOpenSCAD } from '../../packages/oscad-parser/src/index'
import { applyTransforms, evaluateProgram, identifier, numberLiteral, stringLiteral } from './ir'
import type {
  IRArgument,
  IRCallExpression,
  IRExpression,
  IRForBinding,
  IRProgram,
  IRStatement,
} from './ir'

export interface CompileOptions {
  fileName?: string
  maxRecursionDepth?: number
}

export interface CompileResult {
  ast: AstProgram | null
  ir: IRProgram | null
  diagnostics: import('../../packages/oscad-parser/src/ast').Diagnostic[]
  context: ReturnType<typeof evaluateProgram> | null
}

export const compileOpenSCAD = (source: string, options: CompileOptions = {}): CompileResult => {
  const parseResult = parseOpenSCAD(source, { fileName: options.fileName })
  if (!parseResult.ast) {
    return { ast: null, ir: null, diagnostics: parseResult.diagnostics, context: null }
  }

  const ir = lowerProgram(parseResult.ast, options.fileName ?? '<anonymous>')
  const transformed = applyTransforms(ir)
  const context = evaluateProgram(transformed, {
    maxRecursionDepth: options.maxRecursionDepth,
  })

  const diagnostics = [...parseResult.diagnostics, ...context.diagnostics]
  return {
    ast: parseResult.ast,
    ir: transformed,
    diagnostics,
    context,
  }
}

export const lowerProgram = (program: AstProgram, source = '<anonymous>'): IRProgram => ({
  kind: 'IRProgram',
  body: program.body.map(lowerStatement),
  source,
})

const lowerStatement = (stmt: AstStatement): IRStatement => {
  switch (stmt.kind) {
    case 'ModuleDeclaration':
      return {
        kind: 'IRModuleDeclaration',
        id: lowerIdentifier(stmt.id.name),
        params: stmt.params.map(lowerParameter),
        body: stmt.body.map(lowerStatement),
      }
    case 'FunctionDeclaration':
      return {
        kind: 'IRFunctionDeclaration',
        id: lowerIdentifier(stmt.id.name),
        params: stmt.params.map(lowerParameter),
        body: lowerExpression(stmt.body),
      }
    case 'AssignmentStatement':
      return {
        kind: 'IRAssignment',
        id: lowerIdentifier(stmt.id.name),
        value: lowerExpression(stmt.value),
      }
    case 'LetStatement':
      return {
        kind: 'IRLet',
        bindings: stmt.bindings.map(lowerParameter),
        body: stmt.body.map(lowerStatement),
        syntactic: stmt.syntactic,
      }
    case 'UseStatement':
      return {
        kind: 'IRUse',
        path: stmt.path,
      }
    case 'IncludeStatement':
      return {
        kind: 'IRInclude',
        path: stmt.path,
      }
    case 'IfStatement':
      return {
        kind: 'IRIf',
        test: lowerExpression(stmt.test),
        consequent: stmt.consequent.map(lowerStatement),
        alternate: stmt.alternate?.map(lowerStatement),
      }
    case 'ForStatement':
      return {
        kind: 'IRFor',
        bindings: stmt.bindings.map(lowerForBinding),
        body: stmt.body.map(lowerStatement),
      }
    case 'IntersectionForStatement':
      return {
        kind: 'IRIntersectionFor',
        bindings: stmt.bindings.map(lowerForBinding),
        body: stmt.body.map(lowerStatement),
      }
    case 'EchoStatement':
      return {
        kind: 'IREcho',
        args: stmt.args.map((arg) => lowerExpression(arg.value)),
      }
    case 'AssertStatement':
      return {
        kind: 'IRAssert',
        args: stmt.args.map((arg) => lowerExpression(arg.value)),
        body: stmt.body.map(lowerStatement),
      }
    case 'ModuleInstantiation':
      return {
        kind: 'IRModuleInstantiation',
        callee: lowerIdentifier(stmt.callee.name),
        args: stmt.args.map(lowerArgument),
        body: stmt.body?.map(lowerStatement),
      }
    default:
      throw new Error(`Unsupported AST statement kind ${(stmt as any).kind}`)
  }
}

const lowerForBinding = (binding: AstForBinding): IRForBinding => ({
  id: binding.id ? lowerIdentifier(binding.id.name) : undefined,
  iterator: lowerExpression(binding.iterator),
})

const lowerParameter = (param: any) => ({
  id: lowerIdentifier(param.id.name),
  defaultValue: param.defaultValue ? lowerExpression(param.defaultValue) : undefined,
})

const lowerArgument = (arg: AstArgument): IRArgument => ({
  name: arg.name ? lowerIdentifier(arg.name.name) : undefined,
  value: lowerExpression(arg.value),
})

const lowerIdentifier = (name: string) => identifier(name)

const lowerExpression = (expr: AstExpression): IRExpression => {
  switch (expr.kind) {
    case 'NumberLiteral':
      return numberLiteral(expr.value)
    case 'StringLiteral':
      return stringLiteral(expr.value)
    case 'BooleanLiteral':
      return {
        kind: 'BooleanLiteral',
        value: expr.value,
      } as IRBooleanLiteral
    case 'UndefLiteral':
      return { kind: 'UndefLiteral' }
    case 'Identifier':
      return lowerIdentifier(expr.name)
    case 'VectorLiteral':
      return {
        kind: 'VectorLiteral',
        elements: expr.elements.map(lowerExpression),
      } as IRVectorLiteral
    case 'RangeLiteral':
      return {
        kind: 'RangeLiteral',
        start: lowerExpression(expr.start),
        end: lowerExpression(expr.end),
        step: expr.step ? lowerExpression(expr.step) : undefined,
      }
    case 'UnaryExpression':
      return {
        kind: 'UnaryExpression',
        operator: expr.operator,
        argument: lowerExpression(expr.argument),
      }
    case 'BinaryExpression':
      return {
        kind: 'BinaryExpression',
        operator: expr.operator,
        left: lowerExpression(expr.left),
        right: lowerExpression(expr.right),
      }
    case 'ConditionalExpression':
      return {
        kind: 'ConditionalExpression',
        test: lowerExpression(expr.test),
        consequent: lowerExpression(expr.consequent),
        alternate: lowerExpression(expr.alternate),
      }
    case 'CallExpression':
      return {
        kind: 'CallExpression',
        callee: lowerIdentifier(expr.callee.name),
        args: expr.args.map(lowerArgument),
      } as IRCallExpression
    default:
      throw new Error(`Unsupported AST expression kind ${(expr as any).kind}`)
  }
}
