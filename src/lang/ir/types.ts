export type IRIdentifier = {
  kind: 'Identifier'
  name: string
  isSpecial?: boolean
}

export type IRNumberLiteral = {
  kind: 'NumberLiteral'
  value: number
}

export type IRStringLiteral = {
  kind: 'StringLiteral'
  value: string
}

export type IRBooleanLiteral = {
  kind: 'BooleanLiteral'
  value: boolean
}

export type IRUndefLiteral = {
  kind: 'UndefLiteral'
}

export type IRVectorLiteral = {
  kind: 'VectorLiteral'
  elements: IRExpression[]
}

export type IRRangeLiteral = {
  kind: 'RangeLiteral'
  start: IRExpression
  end: IRExpression
  step?: IRExpression
}

export type IRUnaryExpression = {
  kind: 'UnaryExpression'
  operator: string
  argument: IRExpression
}

export type IRBinaryExpression = {
  kind: 'BinaryExpression'
  operator: string
  left: IRExpression
  right: IRExpression
}

export type IRConditionalExpression = {
  kind: 'ConditionalExpression'
  test: IRExpression
  consequent: IRExpression
  alternate: IRExpression
}

export type IRCallExpression = {
  kind: 'CallExpression'
  callee: IRIdentifier
  args: IRArgument[]
}

export type IRExpression =
  | IRNumberLiteral
  | IRStringLiteral
  | IRBooleanLiteral
  | IRUndefLiteral
  | IRVectorLiteral
  | IRRangeLiteral
  | IRUnaryExpression
  | IRBinaryExpression
  | IRConditionalExpression
  | IRCallExpression
  | IRIdentifier

export type IRParameter = {
  id: IRIdentifier
  defaultValue?: IRExpression
}

export type IRArgument = {
  name?: IRIdentifier
  value: IRExpression
}

export type IRModuleDeclaration = {
  kind: 'IRModuleDeclaration'
  id: IRIdentifier
  params: IRParameter[]
  body: IRStatement[]
}

export type IRFunctionDeclaration = {
  kind: 'IRFunctionDeclaration'
  id: IRIdentifier
  params: IRParameter[]
  body: IRExpression
}

export type IRAssignment = {
  kind: 'IRAssignment'
  id: IRIdentifier
  value: IRExpression
}

export type IRLetStatement = {
  kind: 'IRLet'
  bindings: IRParameter[]
  body: IRStatement[]
  syntactic: 'let' | 'assign'
}

export type IRUseStatement = {
  kind: 'IRUse'
  path: string
}

export type IRIncludeStatement = {
  kind: 'IRInclude'
  path: string
}

export type IRIfStatement = {
  kind: 'IRIf'
  test: IRExpression
  consequent: IRStatement[]
  alternate?: IRStatement[]
}

export type IRForBinding = {
  id?: IRIdentifier
  iterator: IRExpression
}

export type IRForStatement = {
  kind: 'IRFor'
  bindings: IRForBinding[]
  body: IRStatement[]
}

export type IRIntersectionForStatement = {
  kind: 'IRIntersectionFor'
  bindings: IRForBinding[]
  body: IRStatement[]
}

export type IREchoStatement = {
  kind: 'IREcho'
  args: IRExpression[]
}

export type IRAssertStatement = {
  kind: 'IRAssert'
  args: IRExpression[]
  body: IRStatement[]
}

export type IRModuleInstantiation = {
  kind: 'IRModuleInstantiation'
  callee: IRIdentifier
  args: IRArgument[]
  body?: IRStatement[]
}

export type IRStatement =
  | IRModuleDeclaration
  | IRFunctionDeclaration
  | IRAssignment
  | IRLetStatement
  | IRUseStatement
  | IRIncludeStatement
  | IRIfStatement
  | IRForStatement
  | IRIntersectionForStatement
  | IREchoStatement
  | IRAssertStatement
  | IRModuleInstantiation

export type IRProgram = {
  kind: 'IRProgram'
  body: IRStatement[]
  source?: string
}

export type IRDiagnostic = {
  message: string
  severity: 'error' | 'warning'
  node?: IRStatement | IRExpression
}
