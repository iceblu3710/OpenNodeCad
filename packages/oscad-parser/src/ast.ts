export interface SourceLocation {
  start: Position
  end: Position
}

export interface Position {
  offset: number
  line: number
  column: number
}

export interface Program {
  kind: 'Program'
  body: Statement[]
}

export type Statement =
  | ModuleDeclaration
  | FunctionDeclaration
  | AssignmentStatement
  | LetStatement
  | UseStatement
  | IncludeStatement
  | IfStatement
  | ForStatement
  | IntersectionForStatement
  | EchoStatement
  | AssertStatement
  | ModuleInstantiation

export interface IdentifierNode {
  kind: 'Identifier'
  name: string
  location?: SourceLocation
}

export interface DollarIdentifierNode {
  kind: 'DollarIdentifier'
  name: string
  location?: SourceLocation
}

export type IdentifierLike = IdentifierNode | DollarIdentifierNode

export interface ModuleDeclaration {
  kind: 'ModuleDeclaration'
  id: IdentifierNode
  params: ParameterNode[]
  body: Statement[]
  location?: SourceLocation
}

export interface FunctionDeclaration {
  kind: 'FunctionDeclaration'
  id: IdentifierNode
  params: ParameterNode[]
  body: Expression
  location?: SourceLocation
}

export interface ParameterNode {
  id: IdentifierLike
  defaultValue?: Expression
  location?: SourceLocation
}

export interface AssignmentStatement {
  kind: 'AssignmentStatement'
  id: IdentifierLike
  value: Expression
  location?: SourceLocation
}

export interface LetStatement {
  kind: 'LetStatement'
  bindings: ParameterNode[]
  body: Statement[]
  syntactic: 'let' | 'assign'
  location?: SourceLocation
}

export interface UseStatement {
  kind: 'UseStatement'
  path: string
  location?: SourceLocation
}

export interface IncludeStatement {
  kind: 'IncludeStatement'
  path: string
  location?: SourceLocation
}

export interface IfStatement {
  kind: 'IfStatement'
  test: Expression
  consequent: Statement[]
  alternate?: Statement[]
  location?: SourceLocation
}

export interface ForBinding {
  id?: IdentifierNode
  iterator: Expression
  location?: SourceLocation
}

export interface ForStatement {
  kind: 'ForStatement'
  bindings: ForBinding[]
  body: Statement[]
  location?: SourceLocation
}

export interface IntersectionForStatement {
  kind: 'IntersectionForStatement'
  bindings: ForBinding[]
  body: Statement[]
  location?: SourceLocation
}

export interface EchoStatement {
  kind: 'EchoStatement'
  args: ArgumentNode[]
  location?: SourceLocation
}

export interface AssertStatement {
  kind: 'AssertStatement'
  args: ArgumentNode[]
  body: Statement[]
  location?: SourceLocation
}

export interface ModuleInstantiation {
  kind: 'ModuleInstantiation'
  callee: IdentifierLike
  args: ArgumentNode[]
  body?: Statement[]
  location?: SourceLocation
}

export interface ArgumentNode {
  name?: IdentifierLike
  value: Expression
  location?: SourceLocation
}

// Expressions

export type Expression =
  | NumberLiteralNode
  | StringLiteralNode
  | BooleanLiteralNode
  | UndefLiteralNode
  | IdentifierNode
  | DollarIdentifierNode
  | VectorLiteralNode
  | RangeLiteralNode
  | BinaryExpressionNode
  | UnaryExpressionNode
  | ConditionalExpressionNode
  | CallExpressionNode

export interface NumberLiteralNode {
  kind: 'NumberLiteral'
  value: number
  raw: string
  location?: SourceLocation
}

export interface StringLiteralNode {
  kind: 'StringLiteral'
  value: string
  raw: string
  location?: SourceLocation
}

export interface BooleanLiteralNode {
  kind: 'BooleanLiteral'
  value: boolean
  location?: SourceLocation
}

export interface UndefLiteralNode {
  kind: 'UndefLiteral'
  location?: SourceLocation
}

export interface VectorLiteralNode {
  kind: 'VectorLiteral'
  elements: Expression[]
  location?: SourceLocation
}

export interface RangeLiteralNode {
  kind: 'RangeLiteral'
  start: Expression
  end: Expression
  step?: Expression
  location?: SourceLocation
}

export interface BinaryExpressionNode {
  kind: 'BinaryExpression'
  operator: string
  left: Expression
  right: Expression
  location?: SourceLocation
}

export interface UnaryExpressionNode {
  kind: 'UnaryExpression'
  operator: string
  argument: Expression
  location?: SourceLocation
}

export interface ConditionalExpressionNode {
  kind: 'ConditionalExpression'
  test: Expression
  consequent: Expression
  alternate: Expression
  location?: SourceLocation
}

export interface CallExpressionNode {
  kind: 'CallExpression'
  callee: IdentifierLike
  args: ArgumentNode[]
  location?: SourceLocation
}

export interface Diagnostic {
  message: string
  location?: SourceLocation
  severity: 'error' | 'warning'
}
