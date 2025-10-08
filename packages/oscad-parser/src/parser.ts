import { CstParser } from 'chevrotain'

import {
  allTokens,
  AndAnd,
  AssertKeyword,
  Assign,
  AssignKeyword,
  Caret,
  Colon,
  Comma,
  DollarIdentifier,
  EchoKeyword,
  Else,
  EqualEqual,
  False,
  For,
  Function,
  Greater,
  GreaterEqual,
  Identifier,
  If,
  Include,
  IntersectionFor,
  LBrace,
  LBracket,
  LetKeyword,
  LParen,
  Less,
  LessEqual,
  Minus,
  Module,
  Not,
  NotEqual,
  NumberLiteral,
  OrOr,
  Percent,
  Plus,
  Question,
  RBrace,
  RBracket,
  RParen,
  Semicolon,
  Slash,
  Star,
  StringLiteral,
  True,
  Undef,
  Use,
} from './tokens'

export class OpenSCADCstParser extends CstParser {
  constructor() {
    super(allTokens, { recoveryEnabled: true })
    this.performSelfAnalysis()
  }

  public readonly program = this.RULE('program', () => {
    this.MANY(() => {
      this.SUBRULE(this.statement)
    })
  })

  private readonly statement = this.RULE('statement', () => {
    this.OR([
      { ALT: () => this.SUBRULE(this.moduleDeclaration) },
      { ALT: () => this.SUBRULE(this.functionDeclaration) },
      { ALT: () => this.SUBRULE(this.useStatement) },
      { ALT: () => this.SUBRULE(this.includeStatement) },
      { ALT: () => this.SUBRULE(this.assignmentStatement) },
      { ALT: () => this.SUBRULE(this.letStatement) },
      { ALT: () => this.SUBRULE(this.controlStatement) },
      { ALT: () => this.SUBRULE(this.echoStatement) },
      { ALT: () => this.SUBRULE(this.assertStatement) },
      { ALT: () => this.SUBRULE(this.moduleInstantiation) },
      { ALT: () => this.CONSUME(Semicolon) },
    ])
  })

  private readonly block = this.RULE('block', () => {
    this.CONSUME(LBrace)
    this.MANY(() => this.SUBRULE(this.statement))
    this.CONSUME(RBrace)
  })

  private readonly parameterList = this.RULE('parameterList', () => {
    this.CONSUME(LParen)
    this.OPTION(() => {
      this.SUBRULE(this.parameter)
      this.MANY(() => {
        this.CONSUME(Comma)
        this.SUBRULE2(this.parameter)
      })
    })
    this.CONSUME(RParen)
  })

  private readonly parameter = this.RULE('parameter', () => {
    this.OR([
      {
        ALT: () => {
          this.CONSUME(Identifier)
          this.OPTION(() => {
            this.CONSUME(Assign)
            this.SUBRULE(this.expression)
          })
        },
      },
      {
        ALT: () => {
          this.CONSUME(DollarIdentifier)
          this.OPTION2(() => {
            this.CONSUME2(Assign)
            this.SUBRULE2(this.expression)
          })
        },
      },
    ])
  })

  private readonly argumentList = this.RULE('argumentList', () => {
    this.CONSUME(LParen)
    this.OPTION(() => {
      this.SUBRULE(this.argument)
      this.MANY(() => {
        this.CONSUME(Comma)
        this.SUBRULE2(this.argument)
      })
    })
    this.CONSUME(RParen)
  })

  private readonly argument = this.RULE('argument', () => {
    this.OPTION(() => {
      this.OR([
        { ALT: () => this.CONSUME(Identifier) },
        { ALT: () => this.CONSUME(DollarIdentifier) },
      ])
      this.CONSUME(Assign)
    })
    this.SUBRULE(this.expression)
  })

  private readonly moduleDeclaration = this.RULE('moduleDeclaration', () => {
    this.CONSUME(Module)
    this.CONSUME(Identifier)
    this.OPTION(() => this.SUBRULE(this.parameterList))
    this.SUBRULE(this.block)
  })

  private readonly functionDeclaration = this.RULE('functionDeclaration', () => {
    this.CONSUME(Function)
    this.CONSUME(Identifier)
    this.SUBRULE(this.parameterList)
    this.CONSUME(Assign)
    this.SUBRULE(this.expression)
    this.OPTION(() => this.CONSUME(Semicolon))
  })

  private readonly assignmentStatement = this.RULE('assignmentStatement', () => {
    this.OR([
      { ALT: () => this.CONSUME(Identifier) },
      { ALT: () => this.CONSUME(DollarIdentifier) },
    ])
    this.CONSUME(Assign)
    this.SUBRULE(this.expression)
    this.OPTION(() => this.CONSUME(Semicolon))
  })

  private readonly letStatement = this.RULE('letStatement', () => {
    this.OR([
      {
        ALT: () => {
          this.CONSUME(LetKeyword)
          this.SUBRULE(this.parameterList)
          this.SUBRULE(this.block)
        },
      },
      {
        ALT: () => {
          this.CONSUME(AssignKeyword)
          this.SUBRULE2(this.parameterList)
          this.SUBRULE2(this.block)
        },
      },
    ])
  })

  private readonly useStatement = this.RULE('useStatement', () => {
    this.CONSUME(Use)
    this.CONSUME(StringLiteral)
    this.OPTION(() => this.CONSUME(Semicolon))
  })

  private readonly includeStatement = this.RULE('includeStatement', () => {
    this.CONSUME(Include)
    this.CONSUME(StringLiteral)
    this.OPTION(() => this.CONSUME(Semicolon))
  })

  private readonly echoStatement = this.RULE('echoStatement', () => {
    this.CONSUME(EchoKeyword)
    this.SUBRULE(this.argumentList)
    this.OPTION(() => this.CONSUME(Semicolon))
  })

  private readonly assertStatement = this.RULE('assertStatement', () => {
    this.CONSUME(AssertKeyword)
    this.SUBRULE(this.argumentList)
    this.SUBRULE(this.block)
  })

  private readonly controlStatement = this.RULE('controlStatement', () => {
    this.OR([
      { ALT: () => this.SUBRULE(this.ifStatement) },
      { ALT: () => this.SUBRULE(this.loopStatement) },
    ])
  })

  private readonly ifStatement = this.RULE('ifStatement', () => {
    this.CONSUME(If)
    this.CONSUME(LParen)
    this.SUBRULE(this.expression)
    this.CONSUME(RParen)
    this.SUBRULE(this.blockOrStatement)
    this.OPTION(() => {
      this.CONSUME(Else)
      this.SUBRULE2(this.blockOrStatement)
    })
  })

  private readonly loopStatement = this.RULE('loopStatement', () => {
    this.OR1([
      { ALT: () => this.CONSUME(For) },
      { ALT: () => this.CONSUME(IntersectionFor) },
    ])
    this.CONSUME(LParen)
    this.SUBRULE(this.generatorList)
    this.CONSUME(RParen)
    this.SUBRULE(this.blockOrStatement)
  })

  private readonly generatorList = this.RULE('generatorList', () => {
    this.SUBRULE(this.generator)
    this.MANY(() => {
      this.CONSUME(Comma)
      this.SUBRULE2(this.generator)
    })
  })

  private readonly generator = this.RULE('generator', () => {
    this.OPTION(() => {
      this.OR1([
        { ALT: () => this.CONSUME(Identifier) },
        { ALT: () => this.CONSUME(DollarIdentifier) },
      ])
      this.CONSUME(Assign)
    })
    this.SUBRULE(this.expression)
  })

  private readonly blockOrStatement = this.RULE('blockOrStatement', () => {
    this.OR([
      { ALT: () => this.SUBRULE(this.block) },
      { ALT: () => this.SUBRULE(this.statement) },
    ])
  })

  private readonly moduleInstantiation = this.RULE('moduleInstantiation', () => {
    this.SUBRULE(this.moduleReference)
    this.OPTION(() => this.SUBRULE(this.argumentList))
    this.OPTION1(() => this.SUBRULE(this.block))
    this.OPTION2(() => this.CONSUME(Semicolon))
  })

  private readonly moduleReference = this.RULE('moduleReference', () => {
    this.OR([
      { ALT: () => this.CONSUME(Identifier) },
      { ALT: () => this.CONSUME(DollarIdentifier) },
    ])
  })

  // ---- Expressions -----------------------------------------------------

  private readonly expression = this.RULE('expression', () => {
    this.SUBRULE(this.conditionalExpression)
  })

  private readonly conditionalExpression = this.RULE('conditionalExpression', () => {
    this.SUBRULE(this.logicalOrExpression)
    this.OPTION(() => {
      this.CONSUME(Question)
      this.SUBRULE(this.expression)
      this.CONSUME(Colon)
      this.SUBRULE2(this.expression)
    })
  })

  private readonly logicalOrExpression = this.RULE('logicalOrExpression', () => {
    this.SUBRULE(this.logicalAndExpression)
    this.MANY(() => {
      this.CONSUME(OrOr)
      this.SUBRULE2(this.logicalAndExpression)
    })
  })

  private readonly logicalAndExpression = this.RULE('logicalAndExpression', () => {
    this.SUBRULE(this.equalityExpression)
    this.MANY(() => {
      this.CONSUME(AndAnd)
      this.SUBRULE2(this.equalityExpression)
    })
  })

  private readonly equalityExpression = this.RULE('equalityExpression', () => {
    this.SUBRULE(this.relationalExpression)
    this.MANY(() => {
      this.OR([
        { ALT: () => this.CONSUME(EqualEqual) },
        { ALT: () => this.CONSUME(NotEqual) },
      ])
      this.SUBRULE2(this.relationalExpression)
    })
  })

  private readonly relationalExpression = this.RULE('relationalExpression', () => {
    this.SUBRULE(this.additiveExpression)
    this.MANY(() => {
      this.OR([
        { ALT: () => this.CONSUME(Less) },
        { ALT: () => this.CONSUME(Greater) },
        { ALT: () => this.CONSUME(LessEqual) },
        { ALT: () => this.CONSUME(GreaterEqual) },
      ])
      this.SUBRULE2(this.additiveExpression)
    })
  })

  private readonly additiveExpression = this.RULE('additiveExpression', () => {
    this.SUBRULE(this.multiplicativeExpression)
    this.MANY(() => {
      this.OR([
        { ALT: () => this.CONSUME(Plus) },
        { ALT: () => this.CONSUME(Minus) },
      ])
      this.SUBRULE2(this.multiplicativeExpression)
    })
  })

  private readonly multiplicativeExpression = this.RULE('multiplicativeExpression', () => {
    this.SUBRULE(this.exponentExpression)
    this.MANY(() => {
      this.OR([
        { ALT: () => this.CONSUME(Star) },
        { ALT: () => this.CONSUME(Slash) },
        { ALT: () => this.CONSUME(Percent) },
      ])
      this.SUBRULE2(this.exponentExpression)
    })
  })

  private readonly exponentExpression = this.RULE('exponentExpression', () => {
    this.SUBRULE(this.unaryExpression)
    this.OPTION(() => {
      this.CONSUME(Caret)
      this.SUBRULE(this.exponentExpression)
    })
  })

  private readonly unaryExpression = this.RULE('unaryExpression', () => {
    this.OR([
      {
        ALT: () => {
          this.OR2([
            { ALT: () => this.CONSUME(Plus) },
            { ALT: () => this.CONSUME(Minus) },
            { ALT: () => this.CONSUME(Not) },
          ])
          this.SUBRULE(this.unaryExpression)
        },
      },
      { ALT: () => this.SUBRULE(this.primaryExpression) },
    ])
  })

  private readonly primaryExpression = this.RULE('primaryExpression', () => {
    this.OR([
      { ALT: () => this.CONSUME(NumberLiteral) },
      { ALT: () => this.CONSUME(StringLiteral) },
      { ALT: () => this.CONSUME(True) },
      { ALT: () => this.CONSUME(False) },
      { ALT: () => this.CONSUME(Undef) },
      {
        ALT: () => {
          this.OR1([
            { ALT: () => this.CONSUME(Identifier) },
            { ALT: () => this.CONSUME(DollarIdentifier) },
          ])
          this.OPTION(() => this.SUBRULE(this.argumentList))
        },
      },
      {
        ALT: () => {
          this.CONSUME(LParen)
          this.SUBRULE(this.expression)
          this.CONSUME(RParen)
        },
      },
      {
        ALT: () => this.SUBRULE(this.vectorLiteral),
      },
    ])
  })

  private readonly vectorLiteral = this.RULE('vectorLiteral', () => {
    this.CONSUME(LBracket)
    this.OPTION(() => {
      this.SUBRULE(this.expression)
      this.MANY(() => {
        this.CONSUME(Comma)
        this.SUBRULE2(this.expression)
      })
      this.OPTION2(() => {
        this.CONSUME(Colon)
        this.SUBRULE3(this.expression)
        this.OPTION3(() => {
          this.CONSUME2(Colon)
          this.SUBRULE4(this.expression)
        })
      })
    })
    this.CONSUME(RBracket)
  })
}
