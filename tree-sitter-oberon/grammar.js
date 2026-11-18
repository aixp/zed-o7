/**
 * @file Tree-sitter grammar for Oberon-07, as the compiler o7c accepts it.
 * @license MIT
 *
 * The grammar is for highlighting, outline, brackets and indentation. It
 * does not check semantics. Where o7c rejects a construct with a semantic
 * message (for example the order of the declaration sections, or ELSE in a
 * CASE statement), the grammar accepts it.
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

const PREC = {
  relation: 1,
  add: 2,
  sign: 3,
  mul: 4,
  not: 5,
  selector: 6,
};

function commaSep1(rule) {
  return seq(rule, repeat(seq(',', rule)));
}

module.exports = grammar({
  name: 'oberon',

  // Numbers and comments come from the external scanner (src/scanner.c):
  // comments can be nested, and a number before `..` is an integer
  // (`1..5`).
  externals: $ => [
    $.comment,
    $.integer,
    $.real,
    $.char,
  ],

  extras: $ => [
    /[\s\x00-\x1F]/,
    $.comment,
  ],

  word: $ => $.identifier,

  supertypes: $ => [
    $._statement,
    $._expression,
    $._type,
  ],

  conflicts: $ => [],

  rules: {
    source_file: $ => optional($.module),

    module: $ => seq(
      'MODULE',
      field('name', $.identifier),
      ';',
      optional($.import_list),
      repeat($._declaration),
      optional(field('body', $.body)),
      'END',
      field('end_name', $.identifier),
      '.',
    ),

    // `BEGIN` and the statements of a module or a procedure.
    body: $ => seq('BEGIN', optional($.statement_sequence)),

    import_list: $ => seq('IMPORT', commaSep1($.import), ';'),

    import: $ => seq(
      optional(seq(field('alias', $.identifier), ':=')),
      field('name', $.identifier),
    ),

    // ----- declarations -----

    // o7c requires the order CONST, TYPE, VAR, PROCEDURE; the grammar
    // accepts any order.
    _declaration: $ => choice(
      $.const_section,
      $.type_section,
      $.var_section,
      seq($.procedure_declaration, ';'),
    ),

    const_section: $ => seq('CONST', repeat($.const_declaration)),

    type_section: $ => seq('TYPE', repeat($.type_declaration)),

    var_section: $ => seq('VAR', repeat($.var_declaration)),

    export_mark: _ => '*',

    interrupt_mark: _ => '*',

    const_declaration: $ => seq(
      field('name', $.identifier),
      optional($.export_mark),
      '=',
      field('value', $._expression),
      ';',
    ),

    type_declaration: $ => seq(
      field('name', $.identifier),
      optional($.export_mark),
      '=',
      field('type', $._type),
      ';',
    ),

    var_declaration: $ => seq(
      commaSep1(seq(field('name', $.identifier), optional($.export_mark))),
      ':',
      field('type', $._type),
      ';',
    ),

    procedure_declaration: $ => seq(
      'PROCEDURE',
      optional($.interrupt_mark),
      field('name', $.identifier),
      optional($.export_mark),
      optional($._signature),
      ';',
      repeat($._declaration),
      optional(field('body', $.body)),
      optional($.return_statement),
      'END',
      field('end_name', $.identifier),
    ),

    _signature: $ => seq(
      field('parameters', $.formal_parameters),
      optional(seq(':', field('result', $.type_name))),
    ),

    formal_parameters: $ => seq(
      '(',
      optional(seq($.fp_section, repeat(seq(';', $.fp_section)))),
      ')',
    ),

    // FormalType is `{ARRAY OF} qualident`. The grammar accepts each type
    // (o7c rejects a procedure type here with a message).
    fp_section: $ => seq(
      optional('VAR'),
      commaSep1(field('name', $.identifier)),
      ':',
      field('type', $._type),
    ),

    return_statement: $ => seq('RETURN', field('value', $._expression)),

    // ----- types -----

    _type: $ => choice(
      $.type_name,
      $.array_type,
      $.record_type,
      $.pointer_type,
      $.procedure_type,
    ),

    type_name: $ => seq(
      optional(seq(field('module', $.identifier), '.')),
      field('name', $.identifier),
    ),

    // Without a length, this is the open array of a formal parameter.
    array_type: $ => seq(
      'ARRAY',
      optional(commaSep1(field('length', $._expression))),
      'OF',
      field('element', $._type),
    ),

    record_type: $ => seq(
      'RECORD',
      optional(seq('(', field('base', $.type_name), ')')),
      optional(seq(
        optional($.field_list),
        repeat(seq(';', optional($.field_list))),
      )),
      'END',
    ),

    field_list: $ => seq(
      commaSep1(seq(field('name', $.identifier), optional($.export_mark))),
      ':',
      field('type', $._type),
    ),

    pointer_type: $ => seq('POINTER', 'TO', field('base', $._type)),

    procedure_type: $ => prec.right(seq('PROCEDURE', optional($._signature))),

    // ----- statements -----

    // Statements are separated by `;`; a statement can be empty.
    statement_sequence: $ => choice(
      seq($._statement, repeat(seq(';', optional($._statement)))),
      repeat1(seq(';', optional($._statement))),
    ),

    _statement: $ => choice(
      $.assignment,
      $.procedure_call,
      $.if_statement,
      $.case_statement,
      $.while_statement,
      $.repeat_statement,
      $.for_statement,
    ),

    assignment: $ => seq(
      field('left', $._designator),
      ':=',
      field('right', $._expression),
    ),

    procedure_call: $ => field('procedure', $._designator),

    // Each part of IF, WHILE and CASE contains the next part (field
    // `alternative`) or the closing END. Thus each part is a node that
    // ends where the next part starts; indents.scm needs this.
    if_statement: $ => seq(
      'IF',
      field('condition', $._expression),
      'THEN',
      optional(field('consequence', $.statement_sequence)),
      $._alternative_or_end,
    ),

    _alternative_or_end: $ => choice(
      'END',
      field('alternative', $.elsif_clause),
      field('alternative', $.else_clause),
    ),

    // `ELSIF c THEN` in IF, `ELSIF c DO` in WHILE.
    elsif_clause: $ => seq(
      'ELSIF',
      field('condition', $._expression),
      choice('THEN', 'DO'),
      optional(field('body', $.statement_sequence)),
      $._alternative_or_end,
    ),

    else_clause: $ => seq(
      'ELSE',
      optional(field('body', $.statement_sequence)),
      'END',
    ),

    // o7c rejects ELSE in CASE with a message; the grammar accepts it.
    case_statement: $ => seq(
      'CASE',
      field('value', $._expression),
      'OF',
      optional($.case),
      repeat(seq('|', optional($.case))),
      choice('END', field('alternative', $.else_clause)),
    ),

    case: $ => seq(
      commaSep1(field('label', choice($._expression, $.range))),
      ':',
      optional(field('body', $.statement_sequence)),
    ),

    range: $ => seq(
      field('low', $._expression),
      '..',
      field('high', $._expression),
    ),

    while_statement: $ => seq(
      'WHILE',
      field('condition', $._expression),
      'DO',
      optional(field('body', $.statement_sequence)),
      choice('END', field('alternative', $.elsif_clause)),
    ),

    repeat_statement: $ => seq(
      'REPEAT',
      optional(field('body', $.statement_sequence)),
      'UNTIL',
      field('condition', $._expression),
    ),

    for_statement: $ => seq(
      'FOR',
      field('variable', $.identifier),
      ':=',
      field('start', $._expression),
      'TO',
      field('end', $._expression),
      optional(seq('BY', field('step', $._expression))),
      'DO',
      optional(field('body', $.statement_sequence)),
      'END',
    ),

    // ----- expressions -----

    _expression: $ => choice(
      $.binary_expression,
      $.unary_expression,
      $._designator,
      $.integer,
      $.real,
      $.char,
      $.string,
      $.hex_string,
      $.nil,
      $.boolean,
      $.set,
      $.parenthesized_expression,
    ),

    // A qualified name `M.x` and a field `r.x` are the same node
    // (field_access); a type guard `x(T)` and a call `f(a)` also
    // (call_expression). Semantic tokens of the language server give the
    // exact kind.
    _designator: $ => choice(
      $.identifier,
      $.field_access,
      $.index_expression,
      $.dereference,
      $.call_expression,
    ),

    field_access: $ => prec(PREC.selector, seq(
      field('object', $._designator),
      '.',
      field('field', $.identifier),
    )),

    index_expression: $ => prec(PREC.selector, seq(
      field('object', $._designator),
      '[',
      commaSep1(field('index', $._expression)),
      ']',
    )),

    dereference: $ => prec(PREC.selector, seq(field('object', $._designator), '^')),

    call_expression: $ => prec(PREC.selector, seq(
      field('function', $._designator),
      field('arguments', $.argument_list),
    )),

    argument_list: $ => seq('(', optional(commaSep1($._expression)), ')'),

    binary_expression: $ => choice(
      ...[
        [PREC.relation, choice('=', '#', '<', '<=', '>', '>=', 'IN', 'IS')],
        [PREC.add, choice('+', '-', 'OR')],
        [PREC.mul, choice('*', '/', 'DIV', 'MOD', '&')],
      ].map(([p, op]) => prec.left(/** @type {number} */ (p), seq(
        field('left', $._expression),
        // @ts-ignore
        field('operator', op),
        field('right', $._expression),
      ))),
    ),

    // A sign applies to a term (`-a * b` is `-(a * b)`); `~` applies to a
    // factor.
    unary_expression: $ => choice(
      prec(PREC.sign, seq(field('operator', choice('+', '-')), field('operand', $._expression))),
      prec(PREC.not, seq(field('operator', '~'), field('operand', $._expression))),
    ),

    parenthesized_expression: $ => seq('(', $._expression, ')'),

    set: $ => seq(
      '{',
      optional(commaSep1(choice($._expression, $.range))),
      '}',
    ),

    nil: _ => 'NIL',

    boolean: _ => choice('TRUE', 'FALSE'),

    // No escape sequences; a string ends on the same line.
    string: _ => token(seq('"', /[^"\n\r]*/, '"')),

    // `$ 48 49 00 $`: pairs of hexadecimal digits; white space and line
    // breaks are permitted inside.
    hex_string: _ => token(seq('$', /[0-9A-F\s]*/, '$')),

    identifier: _ => /[A-Za-z][A-Za-z0-9]*/,
  },
});
