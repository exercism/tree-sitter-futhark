/**
 * @file Tree-sitter grammar for Futhark, used by Exercism's representer
 * @author Exercism
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// Futhark's operator table, from loosest to tightest. Application binds
// tighter than every infix operator, and indexing and field access tighter
// still.
const PREC = {
  lambda: -1,
  ascription: 1,
  range: 2,
  backtick: 3,
  with: 4,
  pipe_right: 5,
  pipe_left: 6,
  or: 7,
  and: 8,
  compare: 9,
  bitwise: 10,
  shift: 11,
  add: 12,
  multiply: 13,
  power: 14,
  unary: 15,
  application: 16,
  postfix: 17,
};

const BINARY_OPERATORS = [
  ['|>', PREC.pipe_right, 'left'],
  ['<|', PREC.pipe_left, 'right'],
  ['||', PREC.or, 'left'],
  ['&&', PREC.and, 'left'],
  ['==', PREC.compare, 'left'],
  ['!=', PREC.compare, 'left'],
  ['<', PREC.compare, 'left'],
  ['<=', PREC.compare, 'left'],
  ['>', PREC.compare, 'left'],
  ['>=', PREC.compare, 'left'],
  ['&', PREC.bitwise, 'left'],
  ['^', PREC.bitwise, 'left'],
  ['|', PREC.bitwise, 'left'],
  ['<<', PREC.shift, 'left'],
  ['>>', PREC.shift, 'left'],
  ['>>>', PREC.shift, 'left'],
  ['+', PREC.add, 'left'],
  ['-', PREC.add, 'left'],
  ['++', PREC.add, 'left'],
  ['*', PREC.multiply, 'left'],
  ['/', PREC.multiply, 'left'],
  ['%', PREC.multiply, 'left'],
  ['//', PREC.multiply, 'left'],
  ['%%', PREC.multiply, 'left'],
  ['**', PREC.power, 'left'],
];

const OPERATORS = BINARY_OPERATORS.map(([op]) => op);

// User-defined operators such as `+++` take the precedence of their first
// character. A built-in operator of the same length wins over these.
const C = '[+\\-*/%=!><|&^.]';
const CUSTOM_OPERATORS = [
  [new RegExp(`\\+${C}+|-[+*/%=!<|&^.]${C}*`), PREC.add],
  [new RegExp(`[*/%]${C}+`), PREC.multiply],
  [new RegExp(`[=!<>]${C}+`), PREC.compare],
  [new RegExp(`[&^|]${C}+`), PREC.bitwise],
].map(([re, p]) => [token(re), p]);

const commaSep1 = (rule) => seq(rule, repeat(seq(',', rule)));
const commaSep = (rule) => optional(commaSep1(rule));
const trailingCommaSep = (rule) => optional(seq(commaSep1(rule), optional(',')));

const NAME = /[a-zA-Z_][a-zA-Z0-9_']*/;

module.exports = grammar({
  name: 'futhark',

  extras: ($) => [/\s/, $.comment],

  word: ($) => $.identifier,

  conflicts: ($) => [
    [$.range],
  ],

  rules: {
    source_file: ($) => repeat($._declaration),

    comment: (_) => token(seq('--', /.*/)),

    // Declarations

    _declaration: ($) =>
      choice(
        $.value_declaration,
        $.type_declaration,
        $.import_declaration,
        $.open_declaration,
        $.include_declaration,
        $.module_declaration,
        $.module_type_declaration,
        $.local_declaration,
      ),

    local_declaration: ($) => seq('local', $._declaration),

    value_declaration: ($) =>
      seq(
        choice('def', 'let', 'entry'),
        field('name', choice($.identifier, $.operator_name)),
        repeat(choice($.type_parameter, $.size_parameter)),
        repeat(field('parameter', $._atomic_pattern)),
        optional(seq(':', field('return_type', $._type))),
        '=',
        field('body', $._expression),
      ),

    operator_name: ($) => seq('(', $.operator, ')'),

    type_declaration: ($) =>
      seq(
        choice('type', 'type^', 'type~'),
        field('name', $.identifier),
        repeat(choice($.type_parameter, $.size_parameter)),
        optional(seq('=', field('type', $._type))),
      ),

    type_parameter: ($) => seq(choice("'", "'^", "'~"), $.identifier),

    size_parameter: ($) => seq('[', $.identifier, ']'),

    import_declaration: ($) => seq('import', $.string),

    open_declaration: ($) => seq('open', $._module_expression),

    include_declaration: ($) => seq('include', $._signature_expression),

    module_declaration: ($) =>
      seq(
        'module',
        field('name', $.identifier),
        repeat($.module_parameter),
        optional(seq(':', $._signature_expression)),
        '=',
        field('body', $._module_expression),
      ),

    module_parameter: ($) =>
      seq('(', $.identifier, ':', $._signature_expression, ')'),

    _module_expression: ($) =>
      choice(
        $._name,
        $.module_body,
        $.module_application,
        seq('(', $._module_expression, optional(seq(':', $._signature_expression)), ')'),
      ),

    module_body: ($) => seq('{', repeat($._declaration), '}'),

    module_application: ($) =>
      prec.left(seq(
        $._module_expression,
        choice($._name, $.module_body, seq('(', $._module_expression, ')')),
      )),

    module_type_declaration: ($) =>
      seq('module', 'type', field('name', $.identifier), '=', $._signature_expression),

    _signature_expression: ($) =>
      choice(
        $._name,
        $.signature_body,
        prec.left(seq($._signature_expression, 'with', $._name, repeat($.type_parameter), '=', $._type)),
      ),

    signature_body: ($) => seq('{', repeat($._specification), '}'),

    _specification: ($) =>
      choice(
        $.value_specification,
        $.type_declaration,
        $.include_declaration,
        seq('module', $.identifier, ':', $._signature_expression),
      ),

    value_specification: ($) =>
      seq(
        'val',
        field('name', choice($.identifier, $.operator_name)),
        repeat(choice($.type_parameter, $.size_parameter)),
        ':',
        $._type,
      ),

    // Expressions

    _expression: ($) =>
      choice(
        $._expression_atom,
        $.application,
        $.unary_expression,
        $.binary_expression,
        $.coercion,
        $.range,
        $.with_expression,
        $.let_expression,
        $.if_expression,
        $.loop_expression,
        $.match_expression,
        $.lambda,
        $.assert_expression,
      ),

    _expression_atom: ($) =>
      choice(
        $._literal,
        $._name,
        $.constructor,
        $.parenthesized_expression,
        $.tuple,
        $.unit,
        $.record,
        $.array,
        $.index_expression,
        $.field_access,
        $.operator_section,
        $.left_section,
        $.right_section,
        $.projection_section,
        $.hole,
      ),

    _name: ($) => choice($.identifier, $.qualified_name),

    // `i32.sum` and `f32.i64`. A record field access such as `queen.row` has
    // the same spelling, so only the meaning tells them apart.
    qualified_name: ($) =>
      prec(PREC.postfix + 1, seq(
        field('module', $._name),
        token.immediate('.'),
        field('name', alias(token.immediate(NAME), $.identifier)),
      )),

    field_access: ($) =>
      prec(PREC.postfix, seq(
        field('record', choice(
          $.index_expression,
          $.field_access,
          $.parenthesized_expression,
          $.tuple,
          $.record,
          $._name,
        )),
        token.immediate('.'),
        field('field', choice(
          alias(token.immediate(NAME), $.identifier),
          alias(token.immediate(/[0-9]+/), $.number),
        )),
      )),

    hole: (_) => '???',

    parenthesized_expression: ($) =>
      seq('(', $._expression, optional(seq(':', field('type', $._type))), ')'),

    tuple: ($) => seq('(', $._expression, repeat1(seq(',', $._expression)), optional(','), ')'),

    unit: (_) => seq('(', ')'),

    record: ($) => seq('{', trailingCommaSep($.record_field), '}'),

    record_field: ($) =>
      choice(
        seq(field('name', $.identifier), '=', field('value', $._expression)),
        field('name', $.identifier),
      ),

    array: ($) => seq('[', trailingCommaSep($._expression), ']'),

    index_expression: ($) =>
      prec(PREC.postfix, seq(
        field('array', choice(
          $._name,
          $.index_expression,
          $.field_access,
          $.parenthesized_expression,
          $.array,
          $.string,
        )),
        token.immediate('['),
        commaSep1(choice($._expression, $.slice)),
        ']',
      )),

    slice: ($) =>
      seq(
        optional(field('start', $._expression)),
        ':',
        optional(field('end', $._expression)),
        optional(seq(':', optional(field('stride', $._expression)))),
      ),

    // `(+)` and `(i32.<=)`
    operator_section: ($) =>
      seq('(', choice($.operator, $.qualified_operator), ')'),

    qualified_operator: ($) =>
      seq(field('module', $._name), token.immediate('.'), field('name', $.operator)),

    // `(x +)`
    left_section: ($) =>
      seq('(', field('left', $._expression), field('operator', $.operator), ')'),

    // `(!= ' ')`. There is no right section for `-`, because `(-x)` is
    // negation.
    right_section: ($) =>
      seq(
        '(',
        field('operator', alias(choice(
          ...OPERATORS.filter((op) => op !== '-'),
          ...CUSTOM_OPERATORS.map(([op]) => op),
        ), $.operator)),
        field('right', $._expression),
        ')',
      ),

    // `(.field)` and `(.[i])`
    projection_section: ($) =>
      seq(
        '(',
        repeat1(choice(
          seq('.', choice($.identifier, $.number)),
          seq('.', '[', commaSep1(choice($._expression, $.slice)), ']'),
        )),
        ')',
      ),

    operator: (_) => choice(...OPERATORS, ...CUSTOM_OPERATORS.map(([op]) => op), '!'),

    application: ($) =>
      prec.left(PREC.application, seq(
        field('function', choice($._expression_atom, $.application)),
        field('argument', $._expression_atom),
      )),

    // `assert c e`. The checked expression may be a `let`, `if`, `loop`,
    // `match` or lambda without brackets.
    assert_expression: ($) =>
      prec.right(PREC.application, seq(
        'assert',
        field('condition', $._expression_atom),
        field('body', choice(
          $._expression_atom,
          $.let_expression,
          $.if_expression,
          $.loop_expression,
          $.match_expression,
          $.lambda,
        )),
      )),

    unary_expression: ($) =>
      prec(PREC.unary, seq(field('operator', alias(choice('-', '!'), $.operator)), field('operand', $._expression))),

    binary_expression: ($) =>
      choice(
        ...[...BINARY_OPERATORS, ...CUSTOM_OPERATORS.map(([op, p]) => [op, p, 'left'])].map(([op, p, assoc]) =>
          (assoc === 'left' ? prec.left : prec.right)(p, seq(
            field('left', $._expression),
            field('operator', alias(op, $.operator)),
            field('right', $._expression),
          )),
        ),
        prec.left(PREC.backtick, seq(
          field('left', $._expression),
          '`',
          field('operator', $._name),
          '`',
          field('right', $._expression),
        )),
      ),

    coercion: ($) =>
      prec.left(PREC.ascription, seq(field('expression', $._expression), ':>', field('type', $._type))),

    // `1..<n`, `1...n` and `a..b...c`
    range: ($) =>
      prec.left(PREC.range, seq(
        field('start', $._expression),
        optional(seq('..', field('step', $._expression))),
        choice('...', '..<', '..>'),
        field('end', $._expression),
      )),

    with_expression: ($) =>
      prec.left(PREC.with, seq(
        field('target', $._expression),
        'with',
        choice(
          seq('[', commaSep1(choice($._expression, $.slice)), ']'),
          seq($.identifier, repeat(seq('.', $.identifier))),
        ),
        '=',
        field('value', $._expression),
      )),

    let_expression: ($) =>
      prec.right(PREC.lambda, seq(
        'let',
        field('binding', $.binding),
        '=',
        field('value', $._expression),
        choice(
          seq('in', field('body', $._expression)),
          field('body', $.let_expression),
        ),
      )),

    binding: ($) =>
      choice(
        // A local function: `let f (x: i32): i32 = ...`
        seq(
          field('name', choice($.identifier, $.operator_name)),
          repeat(choice($.type_parameter, $.size_parameter)),
          repeat1(field('parameter', $._atomic_pattern)),
          optional(seq(':', field('return_type', $._type))),
        ),
        // An in-place update: `let a[i] = v`
        seq(
          field('name', $.identifier),
          token.immediate('['),
          commaSep1(choice($._expression, $.slice)),
          ']',
        ),
        field('pattern', $._pattern),
      ),

    if_expression: ($) =>
      prec.right(PREC.lambda, seq(
        'if',
        field('condition', $._expression),
        'then',
        field('consequence', $._expression),
        'else',
        field('alternative', $._expression),
      )),

    loop_expression: ($) =>
      prec.right(PREC.lambda, seq(
        'loop',
        field('pattern', $._pattern),
        optional(seq('=', field('initial', $._expression))),
        choice($.for_in, $.for_upto, $.while),
        'do',
        field('body', $._expression),
      )),

    for_upto: ($) => seq('for', field('name', $.identifier), '<', field('bound', $._expression)),

    for_in: ($) => seq('for', field('pattern', $._pattern), 'in', field('array', $._expression)),

    while: ($) => seq('while', field('condition', $._expression)),

    match_expression: ($) =>
      prec.right(PREC.lambda, seq('match', field('value', $._expression), repeat1($.case))),

    case: ($) =>
      prec.right(PREC.lambda, seq('case', field('pattern', choice($._atomic_pattern, $.constructor_pattern, $._literal_pattern)), '->', field('body', $._expression))),

    lambda: ($) =>
      prec.right(PREC.lambda, seq(
        '\\',
        repeat1(field('parameter', $._atomic_pattern)),
        optional(seq(':', field('return_type', $._type_no_function))),
        '->',
        field('body', $._expression),
      )),

    // Patterns

    _pattern: ($) =>
      choice(
        $._atomic_pattern,
        $.constructor_pattern,
        $.typed_pattern,
        $._literal_pattern,
      ),

    _atomic_pattern: ($) =>
      choice(
        $.identifier,
        $.wildcard,
        $.unit,
        $.parenthesized_pattern,
        $.tuple_pattern,
        $.record_pattern,
        $.constructor,
      ),

    wildcard: (_) => '_',

    _literal_pattern: ($) =>
      choice($._literal, $.negative_literal),

    negative_literal: ($) => seq('-', choice($.number, $.float)),

    parenthesized_pattern: ($) => seq('(', $._pattern, ')'),

    tuple_pattern: ($) => seq('(', $._pattern, repeat1(seq(',', $._pattern)), ')'),

    record_pattern: ($) =>
      seq('{', commaSep(choice(
        seq(field('name', $.identifier), '=', field('pattern', $._pattern)),
        seq(field('name', $.identifier), ':', field('type', $._type)),
        field('name', $.identifier),
      )), '}'),

    constructor_pattern: ($) =>
      prec.left(seq($.constructor, repeat1(choice($._atomic_pattern, $._literal)))),

    typed_pattern: ($) =>
      prec.right(seq(field('pattern', $._pattern), ':', field('type', $._type))),

    // Types

    _type: ($) => choice($._type_no_function, $.function_type, $.sum_type),

    _type_no_function: ($) =>
      choice(
        $._type_atom,
        $.type_application,
        $.array_type,
        $.unique_type,
        $.existential_type,
      ),

    _type_atom: ($) =>
      choice(
        alias($._name, $.type_name),
        $.tuple_type,
        $.unit,
        $.record_type,
        $.parenthesized_type,
      ),

    parenthesized_type: ($) => seq('(', $._type, ')'),

    tuple_type: ($) => seq('(', $._type, repeat1(seq(',', $._type)), ')'),

    record_type: ($) =>
      seq('{', trailingCommaSep(seq(field('name', $.identifier), ':', field('type', $._type))), '}'),

    type_application: ($) =>
      prec.left(seq(
        alias($._name, $.type_name),
        repeat1(choice($._type_atom, seq('[', optional($._dimension), ']'))),
      )),

    array_type: ($) =>
      prec.right(seq('[', optional(field('size', $._dimension)), ']', field('element', $._type_no_function))),

    _dimension: ($) => choice($._name, $.number),

    unique_type: ($) => seq('*', $._type_no_function),

    existential_type: ($) =>
      seq('?', repeat1(seq('[', $.identifier, ']')), '.', $._type_no_function),

    function_type: ($) =>
      prec.right(seq(
        field('parameter', choice(
          $._type_no_function,
          $.sum_type,
          seq('(', $.identifier, ':', $._type, ')'),
        )),
        '->',
        field('result', $._type),
      )),

    sum_type: ($) =>
      prec.left(seq($.variant, repeat(seq('|', $.variant)))),

    variant: ($) => prec.left(seq($.constructor, repeat($._type_atom))),

    // Literals

    _literal: ($) => choice($.number, $.float, $.char, $.string, $.boolean),

    boolean: (_) => choice('true', 'false'),

    constructor: (_) => token(seq('#', NAME)),

    number: (_) =>
      token(seq(
        choice(
          /0[xX][0-9a-fA-F_]+/,
          /0[bB][01_]+/,
          /[0-9][0-9_]*/,
        ),
        optional(/[iu](8|16|32|64)/),
      )),

    float: (_) =>
      token(choice(
        seq(
          /[0-9][0-9_]*/,
          choice(
            seq(/\.[0-9][0-9_]*/, optional(/[eE][+-]?[0-9]+/)),
            /[eE][+-]?[0-9]+/,
          ),
          optional(/f(16|32|64)/),
        ),
        seq(/[0-9][0-9_]*/, /f(16|32|64)/),
        /0[xX][0-9a-fA-F_]*\.?[0-9a-fA-F_]*[pP][+-]?[0-9]+(f(16|32|64))?/,
      )),

    char: (_) =>
      token(seq("'", choice(/[^'\\\n]/, /\\./, /\\u\{[0-9a-fA-F]+\}/, /\\x[0-9a-fA-F]{2}/), "'")),

    string: ($) =>
      seq(
        '"',
        repeat(choice(alias(token.immediate(prec(1, /[^"\\\n]+/)), $.string_content), $.escape_sequence)),
        token.immediate('"'),
      ),

    escape_sequence: (_) =>
      token.immediate(seq('\\', choice(/u\{[0-9a-fA-F]+\}/, /x[0-9a-fA-F]{2}/, /./))),

    identifier: (_) => NAME,
  },
});
