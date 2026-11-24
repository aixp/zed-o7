; Syntax highlighting for Oberon-07. A later pattern has priority over an
; earlier pattern. Semantic tokens of o7-language-server (if they are on)
; give the exact kind of each name.

(identifier) @variable

; ----- declarations -----

(module
  name: (identifier) @namespace
  end_name: (identifier) @namespace)

(import
  name: (identifier) @namespace)

(import
  alias: (identifier) @namespace)

(const_declaration
  name: (identifier) @constant)

(type_declaration
  name: (identifier) @type)

(type_name
  name: (identifier) @type)

(type_name
  module: (identifier) @namespace)

(field_list
  name: (identifier) @property)

(fp_section
  name: (identifier) @variable.parameter)

(procedure_declaration
  name: (identifier) @function)

(procedure_declaration
  end_name: (identifier) @function)

; ----- expressions -----

(field_access
  field: (identifier) @property)

(call_expression
  function: (identifier) @function)

(call_expression
  function: (field_access
    field: (identifier) @function))

; A procedure call without parameters.
(procedure_call
  procedure: (identifier) @function)

(procedure_call
  procedure: (field_access
    field: (identifier) @function))

; Predeclared names are not reserved words.
((identifier) @type.builtin
  (#any-of? @type.builtin "BOOLEAN" "BYTE" "CHAR" "INTEGER" "REAL" "SET" "LONGINT" "LONGREAL"))

((identifier) @function.builtin
  (#any-of? @function.builtin
    "ABS" "ODD" "FLOOR" "FLT" "ORD" "CHR" "LEN" "LSL" "ASR" "ROR" "INC" "DEC" "INCL" "EXCL"
    "NEW" "ASSERT" "PACK" "UNPK" "CAS"))

((identifier) @namespace.builtin
  (#eq? @namespace.builtin "SYSTEM"))

(field_access
  object: (identifier) @_system
  field: (identifier) @function.builtin
  (#eq? @_system "SYSTEM"))

(type_name
  module: (identifier) @_system
  name: (identifier) @type.builtin
  (#eq? @_system "SYSTEM"))

; ----- literals -----

(integer) @number

(real) @number

(char) @string.special

(string) @string

(hex_string) @string.special

(nil) @constant.builtin

(boolean) @boolean

(comment) @comment

; ----- keywords, operators, punctuation -----

[
  "MODULE"
  "IMPORT"
  "CONST"
  "TYPE"
  "VAR"
  "BEGIN"
  "END"
  "ARRAY"
  "OF"
  "RECORD"
  "POINTER"
  "TO"
] @keyword

"PROCEDURE" @keyword.function

"RETURN" @keyword.return

[
  "IF"
  "THEN"
  "ELSIF"
  "ELSE"
  "CASE"
] @keyword.conditional

[
  "WHILE"
  "DO"
  "REPEAT"
  "UNTIL"
  "FOR"
  "BY"
] @keyword.repeat

[
  "DIV"
  "MOD"
  "OR"
  "IN"
  "IS"
] @keyword.operator

[
  "="
  "#"
  "<"
  "<="
  ">"
  ">="
  "+"
  "-"
  "*"
  "/"
  "&"
  "~"
  ":="
  "^"
  ".."
] @operator

[
  (export_mark)
  (interrupt_mark)
] @punctuation.special

[
  "."
  ","
  ";"
  ":"
  "|"
] @punctuation.delimiter

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket
