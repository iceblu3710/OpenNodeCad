import { Lexer } from 'chevrotain'

import { allTokens } from './tokens'

export const OpenSCADLexer = new Lexer(allTokens, {
  positionTracking: 'full',
})

export type TokenResult = ReturnType<typeof OpenSCADLexer.tokenize>
