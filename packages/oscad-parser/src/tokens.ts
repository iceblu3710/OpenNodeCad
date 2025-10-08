import { createToken, Lexer } from 'chevrotain'
import type { TokenType } from 'chevrotain'

const baseIdentifier = createToken({
  name: 'Identifier',
  pattern: /[A-Za-z_][A-Za-z0-9_]*/,
})

const baseDollarIdentifier = createToken({
  name: 'DollarIdentifier',
  pattern: /\$[A-Za-z_][A-Za-z0-9_]*/,
})

const createKeyword = (name: string, pattern: RegExp) =>
  createToken({
    name,
    pattern,
    longer_alt: baseIdentifier,
    categories: [],
  })

export const WhiteSpace = createToken({
  name: 'WhiteSpace',
  pattern: /[ \t\r\n]+/,
  group: Lexer.SKIPPED,
})

export const BlockComment = createToken({
  name: 'BlockComment',
  pattern: /\/\*[^]*?\*\//,
  group: Lexer.SKIPPED,
})

export const LineComment = createToken({
  name: 'LineComment',
  pattern: /\/\/[^\n]*/,
  group: Lexer.SKIPPED,
})

export const Module = createKeyword('Module', /module\b/)
export const Function = createKeyword('Function', /function\b/)
export const Use = createKeyword('Use', /use\b/)
export const Include = createKeyword('Include', /include\b/)
export const LetKeyword = createKeyword('LetKeyword', /let\b/)
export const AssignKeyword = createKeyword('AssignKeyword', /assign\b/)
export const If = createKeyword('If', /if\b/)
export const Else = createKeyword('Else', /else\b/)
export const For = createKeyword('For', /for\b/)
export const IntersectionFor = createKeyword('IntersectionFor', /intersection_for\b/)
export const AssertKeyword = createKeyword('AssertKeyword', /assert\b/)
export const EchoKeyword = createKeyword('EchoKeyword', /echo\b/)
export const True = createKeyword('True', /true\b/)
export const False = createKeyword('False', /false\b/)
export const Undef = createKeyword('Undef', /undef\b/)

export const NumberLiteral = createToken({
  name: 'NumberLiteral',
  pattern: /([0-9]+(\.[0-9]*)?|\.[0-9]+)([eE][+-]?[0-9]+)?/,
})

export const StringLiteral = createToken({
  name: 'StringLiteral',
  pattern: /"([^"\\]|\\.)*"|'([^'\\]|\\.)*'/,
})

export const Identifier = baseIdentifier
export const DollarIdentifier = baseDollarIdentifier

export const LParen = createToken({ name: 'LParen', pattern: /\(/ })
export const RParen = createToken({ name: 'RParen', pattern: /\)/ })
export const LBracket = createToken({ name: 'LBracket', pattern: /\[/ })
export const RBracket = createToken({ name: 'RBracket', pattern: /]/ })
export const LBrace = createToken({ name: 'LBrace', pattern: /\{/ })
export const RBrace = createToken({ name: 'RBrace', pattern: /}/ })
export const Semicolon = createToken({ name: 'Semicolon', pattern: /;/ })
export const Comma = createToken({ name: 'Comma', pattern: /,/ })
export const Colon = createToken({ name: 'Colon', pattern: /:/ })
export const Question = createToken({ name: 'Question', pattern: /\?/ })
export const Assign = createToken({ name: 'Assign', pattern: /=/ })
export const Plus = createToken({ name: 'Plus', pattern: /\+/ })
export const Minus = createToken({ name: 'Minus', pattern: /-/ })
export const Star = createToken({ name: 'Star', pattern: /\*/ })
export const Slash = createToken({ name: 'Slash', pattern: /\// })
export const Percent = createToken({ name: 'Percent', pattern: /%/ })
export const Caret = createToken({ name: 'Caret', pattern: /\^/ })
export const AndAnd = createToken({ name: 'AndAnd', pattern: /&&/ })
export const OrOr = createToken({ name: 'OrOr', pattern: /\|\|/ })
export const Not = createToken({ name: 'Not', pattern: /!/ })
export const EqualEqual = createToken({ name: 'EqualEqual', pattern: /==/ })
export const NotEqual = createToken({ name: 'NotEqual', pattern: /!=/ })
export const LessEqual = createToken({ name: 'LessEqual', pattern: /<=/ })
export const GreaterEqual = createToken({ name: 'GreaterEqual', pattern: />=/ })
export const Less = createToken({ name: 'Less', pattern: /</ })
export const Greater = createToken({ name: 'Greater', pattern: />/ })

export const allTokens: TokenType[] = [
  WhiteSpace,
  BlockComment,
  LineComment,
  Module,
  Function,
  Use,
  Include,
  LetKeyword,
  AssignKeyword,
  IntersectionFor,
  For,
  If,
  Else,
  AssertKeyword,
  EchoKeyword,
  True,
  False,
  Undef,
  NumberLiteral,
  StringLiteral,
  DollarIdentifier,
  Identifier,
  LParen,
  RParen,
  LBracket,
  RBracket,
  LBrace,
  RBrace,
  Semicolon,
  Comma,
  Question,
  Colon,
  EqualEqual,
  NotEqual,
  LessEqual,
  GreaterEqual,
  Assign,
  Not,
  Plus,
  Minus,
  Star,
  Slash,
  Percent,
  Caret,
  AndAnd,
  OrOr,
  Less,
  Greater,
]
