import type {
  ArgumentNode,
  AssignmentStatement,
  AssertStatement,
  BooleanLiteralNode,
  CallExpressionNode,
  ConditionalExpressionNode,
  EchoStatement,
  Expression,
  ForBinding,
  ForStatement,
  FunctionDeclaration,
  IdentifierLike,
  IdentifierNode,
  IfStatement,
  IntersectionForStatement,
  LetStatement,
  ModuleDeclaration,
  ModuleInstantiation,
  NumberLiteralNode,
  ParameterNode,
  Program,
  RangeLiteralNode,
  Statement,
  StringLiteralNode,
  UnaryExpressionNode,
  VectorLiteralNode,
} from './ast'
import type { OpenSCADCstParser } from './parser'
import { DollarIdentifier } from './tokens'

const asIdentifier = (token: any): IdentifierNode => ({
  kind: 'Identifier',
  name: token.image,
  location: {
    start: { offset: token.startOffset, line: token.startLine ?? 0, column: token.startColumn ?? 0 },
    end: { offset: token.endOffset ?? token.startOffset, line: token.endLine ?? token.startLine ?? 0, column: token.endColumn ?? token.startColumn ?? 0 },
  },
})

const asDollarIdentifier = (token: any): IdentifierNode => ({
  kind: 'Identifier',
  name: token.image,
  location: {
    start: { offset: token.startOffset, line: token.startLine ?? 0, column: token.startColumn ?? 0 },
    end: { offset: token.endOffset ?? token.startOffset, line: token.endLine ?? token.startLine ?? 0, column: token.endColumn ?? token.startColumn ?? 0 },
  },
})

const makeRange = (start: any, end: any) => ({
  start: { offset: start.startOffset, line: start.startLine ?? 0, column: start.startColumn ?? 0 },
  end: { offset: end.endOffset ?? end.startOffset, line: end.endLine ?? end.startLine ?? 0, column: end.endColumn ?? end.startColumn ?? 0 },
})

const asNumber = (token: any): NumberLiteralNode => ({
  kind: 'NumberLiteral',
  value: Number(token.image),
  raw: token.image,
  location: makeRange(token, token),
})

const asString = (token: any): StringLiteralNode => ({
  kind: 'StringLiteral',
  value: token.image.slice(1, -1),
  raw: token.image,
  location: makeRange(token, token),
})

// The visitor relies on Chevrotain's CST shape: each rule returns a dictionary of arrays.

type BaseVisitor = InstanceType<ReturnType<OpenSCADCstParser['getBaseCstVisitorConstructor']>>

export const createAstBuilder = (parser: OpenSCADCstParser) => {
  class AstBuilder extends parser.getBaseCstVisitorConstructor() implements BaseVisitor {
    constructor() {
      super()
      this.validateVisitor()
    }

    program(ctx: any): Program {
      const body: Statement[] = (ctx.statement ?? []).map((stmt: any) => this.visit(stmt))
      return { kind: 'Program', body }
    }

    statement(ctx: any): Statement {
      const keys = Object.keys(ctx)
      for (const key of keys) {
        const entry = ctx[key]
        if (Array.isArray(entry) && entry.length > 0) {
          return this.visit(entry[0])
        }
      }
      throw new Error('Unsupported statement CST node')
    }

    moduleDeclaration(ctx: any): ModuleDeclaration {
      const idToken = ctx.Identifier[0]
      const params = ctx.parameterList ? this.visit(ctx.parameterList[0]) : []
      const body = ctx.block ? this.visit(ctx.block[0]) : []
      return {
        kind: 'ModuleDeclaration',
        id: asIdentifier(idToken),
        params,
        body,
        location: makeRange(ctx.Module[0], idToken),
      }
    }

    functionDeclaration(ctx: any): FunctionDeclaration {
      const idToken = ctx.Identifier[0]
      const params = this.visit(ctx.parameterList[0]) as ParameterNode[]
      const body = this.visit(ctx.expression[0]) as Expression
      return {
        kind: 'FunctionDeclaration',
        id: asIdentifier(idToken),
        params,
        body,
      }
    }

    useStatement(ctx: any) {
      return {
        kind: 'UseStatement',
        path: ctx.StringLiteral[0].image.slice(1, -1),
      }
    }

    includeStatement(ctx: any) {
      return {
        kind: 'IncludeStatement',
        path: ctx.StringLiteral[0].image.slice(1, -1),
      }
    }

    parameterList(ctx: any): ParameterNode[] {
      if (!ctx.parameter) return []
      return ctx.parameter.map((param: any) => this.visit(param))
    }

    parameter(ctx: any): ParameterNode {
      let idToken
      if (ctx.Identifier) {
        idToken = ctx.Identifier[0]
      } else if (ctx.DollarIdentifier) {
        idToken = ctx.DollarIdentifier[0]
      } else {
        throw new Error('Parameter missing identifier')
      }
      const name: IdentifierLike =
        idToken.tokenType === DollarIdentifier ? asDollarIdentifier(idToken) : asIdentifier(idToken)
      const value = ctx.expression ? this.visit(ctx.expression[0]) : undefined
      return {
        id: name,
        defaultValue: value,
      }
    }

    argumentList(ctx: any): ArgumentNode[] {
      if (!ctx.argument) return []
      return ctx.argument.map((arg: any) => this.visit(arg))
    }

    argument(ctx: any): ArgumentNode {
      let name: IdentifierLike | undefined
      if (ctx.Identifier) {
        name = asIdentifier(ctx.Identifier[0])
      } else if (ctx.DollarIdentifier) {
        name = asDollarIdentifier(ctx.DollarIdentifier[0])
      }
      const value = this.visit(ctx.expression[0]) as Expression
      return { name, value }
    }

    assignmentStatement(ctx: any): AssignmentStatement {
      const token = ctx.Identifier ? ctx.Identifier[0] : ctx.DollarIdentifier[0]
      const id =
        token.tokenType === DollarIdentifier ? asDollarIdentifier(token) : asIdentifier(token)
      return {
        kind: 'AssignmentStatement',
        id,
        value: this.visit(ctx.expression[0]),
      }
    }

    letStatement(ctx: any): LetStatement {
      const syntactic = ctx.LetKeyword ? 'let' : 'assign'
      const params = this.visit(ctx.parameterList[0]) as ParameterNode[]
      const body = this.visit(ctx.block[0]) as Statement[]
      return {
        kind: 'LetStatement',
        bindings: params,
        body,
        syntactic,
      }
    }

    block(ctx: any): Statement[] {
      const statements = ctx.statement ?? []
      return statements.map((stmt: any) => this.visit(stmt))
    }

    echoStatement(ctx: any): EchoStatement {
      const args = ctx.argumentList ? this.visit(ctx.argumentList[0]) : []
      return { kind: 'EchoStatement', args }
    }

    assertStatement(ctx: any): AssertStatement {
      const args = ctx.argumentList ? this.visit(ctx.argumentList[0]) : []
      const body = ctx.block ? this.visit(ctx.block[0]) : []
      return {
        kind: 'AssertStatement',
        args,
        body,
      }
    }

    controlStatement(ctx: any): Statement {
      if (ctx.ifStatement) {
        return this.visit(ctx.ifStatement[0])
      }
      return this.visit(ctx.loopStatement[0])
    }

    ifStatement(ctx: any): Statement {
      const test = this.visit(ctx.expression[0]) as Expression
      const consequent = Array.isArray(ctx.blockOrStatement)
        ? this.visit(ctx.blockOrStatement[0])
        : this.visit(ctx.blockOrStatement)
      const normalizedConsequent = Array.isArray(consequent) ? consequent : [consequent]
      const alternate =
        ctx.blockOrStatement?.[1] !== undefined
          ? this.visit(ctx.blockOrStatement[1])
          : undefined
      const normalizedAlternate = alternate
        ? Array.isArray(alternate)
          ? alternate
          : [alternate]
        : undefined
      return {
        kind: 'IfStatement',
        test,
        consequent: normalizedConsequent,
        alternate: normalizedAlternate,
      } as IfStatement
    }

    loopStatement(ctx: any): Statement {
      const bindings = this.visit(ctx.generatorList[0]) as ForBinding[]
      const body = this.visit(ctx.blockOrStatement[0])
      const normalizedBody = Array.isArray(body) ? body : [body]
      const isIntersection = Boolean(ctx.IntersectionFor)
      if (isIntersection) {
        return {
          kind: 'IntersectionForStatement',
          bindings,
          body: normalizedBody,
        } as IntersectionForStatement
      }
      return {
        kind: 'ForStatement',
        bindings,
        body: normalizedBody,
      } as ForStatement
    }

    blockOrStatement(ctx: any): Statement[] | Statement {
      if (ctx.block) {
        return this.visit(ctx.block[0]) as Statement[]
      }
      if (ctx.statement) {
        return this.visit(ctx.statement[0]) as Statement
      }
      return []
    }

    generatorList(ctx: any): ForBinding[] {
      return ctx.generator.map((g: any) => this.visit(g))
    }

    generator(ctx: any): ForBinding {
      let id: IdentifierNode | undefined
      if (ctx.Identifier) id = asIdentifier(ctx.Identifier[0])
      if (ctx.DollarIdentifier) id = asDollarIdentifier(ctx.DollarIdentifier[0])
      const iterator = this.visit(ctx.expression[0]) as Expression
      return { id, iterator }
    }

    moduleInstantiation(ctx: any): ModuleInstantiation {
      const callee = this.visit(ctx.moduleReference[0]) as IdentifierLike
      const args = ctx.argumentList ? this.visit(ctx.argumentList[0]) : []
      const body = ctx.block ? this.visit(ctx.block[0]) : undefined
      const normalizedBody = body ? (Array.isArray(body) ? body : [body]) : undefined
      return {
        kind: 'ModuleInstantiation',
        callee,
        args,
        body: normalizedBody,
      }
    }

    moduleReference(ctx: any): IdentifierLike {
      if (ctx.Identifier) return asIdentifier(ctx.Identifier[0])
      return asDollarIdentifier(ctx.DollarIdentifier[0])
    }

    expression(ctx: any): Expression {
      return this.visit(ctx.conditionalExpression[0])
    }

    conditionalExpression(ctx: any): Expression {
      const test = this.visit(ctx.logicalOrExpression[0]) as Expression
      if (!ctx.Question) return test
      const consequent = this.visit(ctx.expression[0]) as Expression
      const alternate = this.visit(ctx.expression[1]) as Expression
      return {
        kind: 'ConditionalExpression',
        test,
        consequent,
        alternate,
      } as ConditionalExpressionNode
    }

    logicalOrExpression(ctx: any): Expression {
      let left = this.visit(ctx.logicalAndExpression[0]) as Expression
      const rights = ctx.logicalAndExpression.slice(1)
      ctx.OrOr?.forEach((token: any, index: number) => {
        const right = this.visit(rights[index]) as Expression
        left = {
          kind: 'BinaryExpression',
          operator: token.image,
          left,
          right,
        }
      })
      return left
    }

    logicalAndExpression(ctx: any): Expression {
      let left = this.visit(ctx.equalityExpression[0]) as Expression
      const rights = ctx.equalityExpression.slice(1)
      ctx.AndAnd?.forEach((token: any, index: number) => {
        const right = this.visit(rights[index]) as Expression
        left = {
          kind: 'BinaryExpression',
          operator: token.image,
          left,
          right,
        }
      })
      return left
    }

    equalityExpression(ctx: any): Expression {
      let left = this.visit(ctx.relationalExpression[0]) as Expression
      const rights = ctx.relationalExpression.slice(1)
      const operators = (ctx.EqualEqual ?? []).concat(ctx.NotEqual ?? [])
      operators.forEach((token: any, index: number) => {
        const right = this.visit(rights[index]) as Expression
        left = {
          kind: 'BinaryExpression',
          operator: token.image,
          left,
          right,
        }
      })
      return left
    }

    relationalExpression(ctx: any): Expression {
      let left = this.visit(ctx.additiveExpression[0]) as Expression
      const rights = ctx.additiveExpression.slice(1)
      const operators = [
        ...(ctx.Less ?? []),
        ...(ctx.Greater ?? []),
        ...(ctx.LessEqual ?? []),
        ...(ctx.GreaterEqual ?? []),
      ].sort((a: any, b: any) => a.startOffset - b.startOffset)
      operators.forEach((token: any, index: number) => {
        const right = this.visit(rights[index]) as Expression
        left = {
          kind: 'BinaryExpression',
          operator: token.image,
          left,
          right,
        }
      })
      return left
    }

    additiveExpression(ctx: any): Expression {
      let left = this.visit(ctx.multiplicativeExpression[0]) as Expression
      const rights = ctx.multiplicativeExpression.slice(1)
      const operators = (ctx.Plus ?? []).concat(ctx.Minus ?? [])
      operators.forEach((token: any, index: number) => {
        const right = this.visit(rights[index]) as Expression
        left = {
          kind: 'BinaryExpression',
          operator: token.image,
          left,
          right,
        }
      })
      return left
    }

    multiplicativeExpression(ctx: any): Expression {
      let left = this.visit(ctx.exponentExpression[0]) as Expression
      const rights = ctx.exponentExpression.slice(1)
      const operators = (ctx.Star ?? [])
        .concat(ctx.Slash ?? [])
        .concat(ctx.Percent ?? [])
      operators.forEach((token: any, index: number) => {
        const right = this.visit(rights[index]) as Expression
        left = {
          kind: 'BinaryExpression',
          operator: token.image,
          left,
          right,
        }
      })
      return left
    }

    exponentExpression(ctx: any): Expression {
      let left = this.visit(ctx.unaryExpression[0]) as Expression
      if (ctx.Caret) {
        const right = this.visit(ctx.exponentExpression[0]) as Expression
        left = {
          kind: 'BinaryExpression',
          operator: '^',
          left,
          right,
        }
      }
      return left
    }

    unaryExpression(ctx: any): Expression {
      if (ctx.Plus || ctx.Minus || ctx.Not) {
        const operator = (ctx.Plus ?? ctx.Minus ?? ctx.Not)[0].image
        const argument = this.visit(ctx.unaryExpression[0]) as Expression
        return {
          kind: 'UnaryExpression',
          operator,
          argument,
        } as UnaryExpressionNode
      }
      return this.visit(ctx.primaryExpression[0]) as Expression
    }

    primaryExpression(ctx: any): Expression {
      if (ctx.NumberLiteral) return asNumber(ctx.NumberLiteral[0])
      if (ctx.StringLiteral) return asString(ctx.StringLiteral[0])
      if (ctx.True) return { kind: 'BooleanLiteral', value: true } as BooleanLiteralNode
      if (ctx.False) return { kind: 'BooleanLiteral', value: false } as BooleanLiteralNode
      if (ctx.Undef) return { kind: 'UndefLiteral' }
      if (ctx.Identifier || ctx.DollarIdentifier) {
        const token = ctx.Identifier ? ctx.Identifier[0] : ctx.DollarIdentifier[0]
        const identifier =
          token.tokenType === DollarIdentifier ? asDollarIdentifier(token) : asIdentifier(token)
        if (ctx.argumentList) {
          return {
            kind: 'CallExpression',
            callee: identifier,
            args: this.visit(ctx.argumentList[0]),
          } as CallExpressionNode
        }
        return identifier
      }
      if (ctx.expression && ctx.LParen) {
        return this.visit(ctx.expression[0]) as Expression
      }
      if (ctx.vectorLiteral) return this.visit(ctx.vectorLiteral[0])
      throw new Error('Unsupported primary expression')
    }

    vectorLiteral(ctx: any): Expression {
      if (!ctx.expression) {
        return {
          kind: 'VectorLiteral',
          elements: [],
        } as VectorLiteralNode
      }
      if (ctx.Colon?.length) {
        const start = this.visit(ctx.expression[0]) as Expression
        const end = this.visit(ctx.expression[1]) as Expression
        const step = ctx.expression[2] ? (this.visit(ctx.expression[2]) as Expression) : undefined
        return {
          kind: 'RangeLiteral',
          start,
          end,
          step,
        } as RangeLiteralNode
      }
      const elements = ctx.expression.map((expr: any) => this.visit(expr) as Expression)
      return {
        kind: 'VectorLiteral',
        elements,
      } as VectorLiteralNode
    }
  }

  return new AstBuilder()
}
