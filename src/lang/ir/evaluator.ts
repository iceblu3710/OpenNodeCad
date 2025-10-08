import type {
  IRBooleanLiteral,
  IRCallExpression,
  IRExpression,
  IRFunctionDeclaration,
  IRIdentifier,
  IRModuleDeclaration,
  IRNumberLiteral,
  IRProgram,
  IRStatement,
  IRStringLiteral,
  IRVectorLiteral,
} from './types'

export interface EvaluationOptions {
  maxRecursionDepth?: number
}

export interface EchoEntry {
  args: unknown[]
}

export interface EvaluationDiagnostics {
  message: string
  severity: 'error' | 'warning'
  node?: IRStatement | IRExpression
}

export interface CompileTimeContext {
  modules: Map<string, IRModuleDeclaration>
  functions: Map<string, IRFunctionDeclaration>
  variables: Map<string, unknown>
  echoes: EchoEntry[]
  diagnostics: EvaluationDiagnostics[]
}

const defaultOptions: Required<EvaluationOptions> = {
  maxRecursionDepth: 64,
}

export const createContext = (): CompileTimeContext => ({
  modules: new Map(),
  functions: new Map(),
  variables: new Map(),
  echoes: [],
  diagnostics: [],
})

export const evaluateExpressions = (
  expr: IRExpression,
  ctx: CompileTimeContext,
  options: Required<EvaluationOptions>,
  depth = 0,
): unknown => {
  if (depth > options.maxRecursionDepth) {
    ctx.diagnostics.push({
      message: 'Maximum recursion depth exceeded during compile-time evaluation.',
      severity: 'error',
      node: expr,
    })
    return undefined
  }
  switch (expr.kind) {
    case 'NumberLiteral':
      return (expr as IRNumberLiteral).value
    case 'StringLiteral':
      return (expr as IRStringLiteral).value
    case 'BooleanLiteral':
      return (expr as IRBooleanLiteral).value
    case 'UndefLiteral':
      return undefined
    case 'Identifier': {
      const value = ctx.variables.get(expr.name)
      return value
    }
    case 'VectorLiteral':
      return (expr as IRVectorLiteral).elements.map((element) =>
        evaluateExpressions(element, ctx, options, depth + 1),
      )
    case 'RangeLiteral': {
      const start = Number(evaluateExpressions(expr.start, ctx, options, depth + 1) ?? 0)
      const end = Number(evaluateExpressions(expr.end, ctx, options, depth + 1) ?? 0)
      const step =
        expr.step !== undefined
          ? Number(evaluateExpressions(expr.step, ctx, options, depth + 1) ?? 1)
          : 1
      const values: number[] = []
      if (step === 0) return values
      if (start <= end) {
        for (let value = start; value <= end + 1e-9; value += step) values.push(value)
      } else {
        for (let value = start; value >= end - 1e-9; value += step) values.push(value)
      }
      return values
    }
    case 'UnaryExpression': {
      const argument = evaluateExpressions(expr.argument, ctx, options, depth + 1)
      switch (expr.operator) {
        case '+':
          return +(argument as number)
        case '-':
          return -(argument as number)
        case '!':
          return !argument
        default:
          return undefined
      }
    }
    case 'BinaryExpression': {
      const left = evaluateExpressions(expr.left, ctx, options, depth + 1) as number
      const right = evaluateExpressions(expr.right, ctx, options, depth + 1) as number
      switch (expr.operator) {
        case '+':
          return left + right
        case '-':
          return left - right
        case '*':
          return left * right
        case '/':
          return right === 0 ? Number.NaN : left / right
        case '%':
          return left % right
        case '^':
          return left ** right
        case '==':
          return left === right
        case '!=':
          return left !== right
        case '<':
          return left < right
        case '>':
          return left > right
        case '<=':
          return left <= right
        case '>=':
          return left >= right
        case '&&':
          return Boolean(left) && Boolean(right)
        case '||':
          return Boolean(left) || Boolean(right)
        default:
          return undefined
      }
    }
    case 'ConditionalExpression': {
      const test = evaluateExpressions(expr.test, ctx, options, depth + 1)
      if (test) return evaluateExpressions(expr.consequent, ctx, options, depth + 1)
      return evaluateExpressions(expr.alternate, ctx, options, depth + 1)
    }
    case 'CallExpression':
      return evaluateCallExpression(expr, ctx, options, depth + 1)
    default:
      return undefined
  }
}

const evaluateCallExpression = (
  expr: IRCallExpression,
  ctx: CompileTimeContext,
  options: Required<EvaluationOptions>,
  depth: number,
) => {
  const target = ctx.functions.get(expr.callee.name)
  if (!target) {
    ctx.diagnostics.push({
      message: `Unknown function ${expr.callee.name}`,
      severity: 'warning',
      node: expr,
    })
    return undefined
  }
  const local = new Map(ctx.variables)
  target.params.forEach((param, index) => {
    const arg = expr.args[index]
    const value = arg
      ? evaluateExpressions(arg.value, ctx, options, depth + 1)
      : param.defaultValue
        ? evaluateExpressions(param.defaultValue, ctx, options, depth + 1)
        : undefined
    local.set(param.id.name, value)
  })
  const previousVariables = ctx.variables
  ctx.variables = local
  const result = evaluateExpressions(target.body, ctx, options, depth + 1)
  ctx.variables = previousVariables
  return result
}

const recordEcho = (ctx: CompileTimeContext, args: IRExpression[], options: Required<EvaluationOptions>) => {
  const evaluated = args.map((arg) => evaluateExpressions(arg, ctx, options))
  ctx.echoes.push({ args: evaluated })
}

export const evaluateProgram = (
  program: IRProgram,
  options: EvaluationOptions = {},
): CompileTimeContext => {
  const resolvedOptions: Required<EvaluationOptions> = {
    ...defaultOptions,
    ...options,
  }
  const ctx = createContext()

  for (const statement of program.body) {
    switch (statement.kind) {
      case 'IRModuleDeclaration':
        ctx.modules.set(statement.id.name, statement)
        break
      case 'IRFunctionDeclaration':
        ctx.functions.set(statement.id.name, statement)
        break
      case 'IRAssignment': {
        const value = evaluateExpressions(statement.value, ctx, resolvedOptions)
        ctx.variables.set(statement.id.name, value)
        break
      }
      case 'IRLet':
        statement.bindings.forEach((binding) => {
          if (binding.defaultValue) {
            const value = evaluateExpressions(binding.defaultValue, ctx, resolvedOptions)
            ctx.variables.set(binding.id.name, value)
          }
        })
        statement.body.forEach((inner) => executeStatement(inner, ctx, resolvedOptions))
        break
      case 'IREcho':
        recordEcho(ctx, statement.args, resolvedOptions)
        break
      default:
        executeStatement(statement, ctx, resolvedOptions)
        break
    }
  }

  return ctx
}

const executeStatement = (
  statement: IRStatement,
  ctx: CompileTimeContext,
  options: Required<EvaluationOptions>,
) => {
  switch (statement.kind) {
    case 'IRModuleInstantiation':
      // Module instantiations are lowered later; no compile-time action required.
      break
    case 'IRAssert': {
      const [testExpr, messageExpr] = statement.args
      const value = testExpr ? evaluateExpressions(testExpr, ctx, options) : true
      if (!value) {
        const msg = messageExpr ? evaluateExpressions(messageExpr, ctx, options) : 'assert failed'
        ctx.diagnostics.push({
          message: String(msg),
          severity: 'error',
          node: statement,
        })
      }
      statement.body.forEach((inner) => executeStatement(inner, ctx, options))
      break
    }
    case 'IRIf': {
      const test = evaluateExpressions(statement.test, ctx, options)
      if (test) {
        statement.consequent.forEach((inner) => executeStatement(inner, ctx, options))
      } else if (statement.alternate) {
        statement.alternate.forEach((inner) => executeStatement(inner, ctx, options))
      }
      break
    }
    case 'IRFor':
    case 'IRIntersectionFor':
      // High-level lowering handles loops; compile-time expansion will occur during lowering phases.
      break
    case 'IRUse':
    case 'IRInclude':
      // File IO handled by higher-level loader.
      break
    default:
      break
  }
}

export const identifier = (name: string): IRIdentifier => ({
  kind: 'Identifier',
  name,
})

export const numberLiteral = (value: number): IRNumberLiteral => ({
  kind: 'NumberLiteral',
  value,
})

export const stringLiteral = (value: string): IRStringLiteral => ({
  kind: 'StringLiteral',
  value,
})
